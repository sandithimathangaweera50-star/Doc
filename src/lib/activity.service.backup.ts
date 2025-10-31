/**
 * Activity Management Service for LOLC Group Platform
 */

import { executeQuery, executeQuerySingle, executeInsert, executeUpdate } from './mysql';
import {
  ActivityLog,
  CreateActivityLog,
  UpdateActivityLog,
  ActivityFilter,
  ApprovalAction,
  ActivityStats,
  SystemSettings,
  UserProfile,
  ActivityStatus,
  UserRole,
  ActivityCategory,
  ACTIVITY_WORKFLOWS,
  ROLE_HIERARCHY,
  ActivityApiResponse,
  PaginatedActivities,
  ManagerDashboardData,
  BulkApprovalRequest,
  BulkApprovalResponse,
  MobileActivitySummary,
  ActivityNotification,
  NotificationData
} from './activity.types';
import { ErrorHandler, createRBACError, ERROR_CODES, ErrorSeverity } from './errors';

const errorHandler = ErrorHandler.getInstance();

/**
 * Activity Service
 */
export const activityService = {
  /**
   * Create a new activity log
   */
  async createActivity(activity: CreateActivityLog, userId: string): Promise<ActivityApiResponse<ActivityLog>> {
    try {
      // Get user profile to validate role and permissions
      const { data: userProfile, error: userError } = await supabase
        .from('user_profiles')
        .select('*, roles(*)')
        .eq('id', userId)
        .single();

      if (userError || !userProfile) {
        throw createRBACError(ERROR_CODES.NOT_FOUND, 'User not found');
      }

      // Validate activity workflow for user role
      const userRole = userProfile.roles?.name as UserRole;
      const allowedSubTasks = ACTIVITY_WORKFLOWS[userRole]?.[activity.category];
      
      if (!allowedSubTasks?.includes(activity.sub_task)) {
        throw createRBACError(ERROR_CODES.BUSINESS_RULE_VIOLATION, 
          `Invalid activity sub-task for role ${userRole}`);
      }

      // Check system settings for auto-approval
      const { data: settings } = await supabase
        .from('system_settings')
        .select('*')
        .single();

      const status = settings?.auto_approval_enabled ? ActivityStatus.APPROVED : ActivityStatus.PENDING;

      const { data, error } = await supabase
        .from('activity_logs')
        .insert({
          ...activity,
          user_id: userId,
          status,
          submitted_at: new Date().toISOString()
        })
        .select(`
          *,
          user:user_profiles(id, full_name, email, role),
          approver:user_profiles!approved_by(id, full_name, email)
        `)
        .single();

      if (error) {
        throw createRBACError(ERROR_CODES.DATABASE_ERROR, 'Failed to create activity', error);
      }

      // Create notification for manager if approval required
      if (status === ActivityStatus.PENDING) {
        await this.createApprovalNotification(data.id, userProfile.manager_id);
      }

      return { success: true, data };
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Failed to create activity';
      errorHandler.handleError(error as Error, { activity, userId }, ErrorSeverity.MEDIUM);
      return { success: false, error: errorMsg };
    }
  },

  /**
   * Get activities with filtering and pagination
   */
  async getActivities(
    filter: ActivityFilter = {},
    page: number = 1,
    perPage: number = 10,
    currentUserId: string
  ): Promise<ActivityApiResponse<PaginatedActivities>> {
    try {
      // Get current user to check permissions
      const { data: currentUser } = await supabase
        .from('user_profiles')
        .select('*, roles(*)')
        .eq('id', currentUserId)
        .single();

      if (!currentUser) {
        throw createRBACError(ERROR_CODES.AUTH_REQUIRED, 'User not authenticated');
      }

      let query = supabase
        .from('activity_logs')
        .select(`
          *,
          user:user_profiles(id, full_name, email, role, branch, zone),
          approver:user_profiles!approved_by(id, full_name, email)
        `, { count: 'exact' });

      // Apply hierarchical visibility rules
      const subordinateIds = await this.getSubordinateIds(currentUserId);
      
      // Users can see their own activities + subordinates' activities
      if (subordinateIds.length > 0) {
        query = query.in('user_id', [currentUserId, ...subordinateIds]);
      } else {
        query = query.eq('user_id', currentUserId);
      }

      // Apply filters
      if (filter.user_id) {
        query = query.eq('user_id', filter.user_id);
      }
      if (filter.category) {
        query = query.eq('category', filter.category);
      }
      if (filter.status) {
        query = query.eq('status', filter.status);
      }
      if (filter.date_from) {
        query = query.gte('created_at', filter.date_from);
      }
      if (filter.date_to) {
        query = query.lte('created_at', filter.date_to);
      }
      if (filter.branch) {
        query = query.eq('user.branch', filter.branch);
      }

      // Apply pagination
      const offset = (page - 1) * perPage;
      query = query.range(offset, offset + perPage - 1);
      query = query.order('created_at', { ascending: false });

      const { data, error, count } = await query;

      if (error) {
        throw createRBACError(ERROR_CODES.DATABASE_ERROR, 'Failed to fetch activities', error);
      }

      const totalPages = Math.ceil((count || 0) / perPage);

      return {
        success: true,
        data: {
          activities: data || [],
          total: count || 0,
          page,
          per_page: perPage,
          total_pages: totalPages
        }
      };
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Failed to fetch activities';
      errorHandler.handleError(error as Error, { filter, page, perPage }, ErrorSeverity.MEDIUM);
      return { success: false, error: errorMsg };
    }
  },

  /**
   * Update activity
   */
  async updateActivity(
    activityId: string,
    updates: UpdateActivityLog,
    userId: string
  ): Promise<ActivityApiResponse<ActivityLog>> {
    try {
      // Check if user can update this activity
      const { data: activity } = await supabase
        .from('activity_logs')
        .select('user_id, status')
        .eq('id', activityId)
        .single();

      if (!activity) {
        throw createRBACError(ERROR_CODES.NOT_FOUND, 'Activity not found');
      }

      // Only allow updates by activity owner and only if pending/draft
      if (activity.user_id !== userId) {
        throw createRBACError(ERROR_CODES.PERMISSION_DENIED, 'Cannot update other users activities');
      }

      if (activity.status === ActivityStatus.APPROVED) {
        throw createRBACError(ERROR_CODES.BUSINESS_RULE_VIOLATION, 'Cannot update approved activities');
      }

      const { data, error } = await supabase
        .from('activity_logs')
        .update({
          ...updates,
          updated_at: new Date().toISOString()
        })
        .eq('id', activityId)
        .select(`
          *,
          user:user_profiles(id, full_name, email, role),
          approver:user_profiles!approved_by(id, full_name, email)
        `)
        .single();

      if (error) {
        throw createRBACError(ERROR_CODES.DATABASE_ERROR, 'Failed to update activity', error);
      }

      return { success: true, data };
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Failed to update activity';
      errorHandler.handleError(error as Error, { activityId, updates }, ErrorSeverity.MEDIUM);
      return { success: false, error: errorMsg };
    }
  },

  /**
   * Approve or reject activity
   */
  async processApproval(
    approval: ApprovalAction,
    managerId: string
  ): Promise<ActivityApiResponse<ActivityLog>> {
    try {
      // Get activity and check if manager can approve
      const { data: activity } = await supabase
        .from('activity_logs')
        .select(`
          *,
          user:user_profiles(id, manager_id, full_name)
        `)
        .eq('id', approval.activity_id)
        .single();

      if (!activity) {
        throw createRBACError(ERROR_CODES.NOT_FOUND, 'Activity not found');
      }

      // Check if user is the direct manager
      if (activity.user.manager_id !== managerId) {
        throw createRBACError(ERROR_CODES.PERMISSION_DENIED, 'Only direct manager can approve activities');
      }

      if (activity.status !== ActivityStatus.PENDING) {
        throw createRBACError(ERROR_CODES.BUSINESS_RULE_VIOLATION, 'Activity is not pending approval');
      }

      const newStatus = approval.action === 'approve' ? ActivityStatus.APPROVED : ActivityStatus.REJECTED;
      const timestamp = new Date().toISOString();

      const { data, error } = await supabase
        .from('activity_logs')
        .update({
          status: newStatus,
          approved_by: managerId,
          approved_at: approval.action === 'approve' ? timestamp : null,
          rejected_at: approval.action === 'reject' ? timestamp : null,
          rejection_reason: approval.reason || null,
          updated_at: timestamp
        })
        .eq('id', approval.activity_id)
        .select(`
          *,
          user:user_profiles(id, full_name, email),
          approver:user_profiles!approved_by(id, full_name, email)
        `)
        .single();

      if (error) {
        throw createRBACError(ERROR_CODES.DATABASE_ERROR, 'Failed to process approval', error);
      }

      // Create notification for user
      await this.createStatusNotification(approval.activity_id, activity.user_id, newStatus);

      return { success: true, data };
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Failed to process approval';
      errorHandler.handleError(error as Error, { approval, managerId }, ErrorSeverity.MEDIUM);
      return { success: false, error: errorMsg };
    }
  },

  /**
   * Get activities pending approval for manager
   */
  async getPendingApprovals(managerId: string): Promise<ActivityApiResponse<ActivityLog[]>> {
    try {
      // Get subordinate user IDs
      const subordinateIds = await this.getSubordinateIds(managerId);

      if (subordinateIds.length === 0) {
        return { success: true, data: [] };
      }

      const { data, error } = await supabase
        .from('activity_logs')
        .select(`
          *,
          user:user_profiles(id, full_name, email, role, branch)
        `)
        .in('user_id', subordinateIds)
        .eq('status', ActivityStatus.PENDING)
        .order('submitted_at', { ascending: true });

      if (error) {
        throw createRBACError(ERROR_CODES.DATABASE_ERROR, 'Failed to fetch pending approvals', error);
      }

      return { success: true, data: data || [] };
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Failed to fetch pending approvals';
      errorHandler.handleError(error as Error, { managerId }, ErrorSeverity.MEDIUM);
      return { success: false, error: errorMsg };
    }
  },

  /**
   * Get activity statistics for dashboard
   */
  async getActivityStats(userId: string, dateRange?: { from: string; to: string }): Promise<ActivityApiResponse<ActivityStats>> {
    try {
      const subordinateIds = await this.getSubordinateIds(userId);
      const userIds = [userId, ...subordinateIds];

      // Build base query
      let query = supabase
        .from('activity_logs')
        .select(`
          *,
          user:user_profiles(id, full_name)
        `)
        .in('user_id', userIds);

      if (dateRange) {
        query = query.gte('created_at', dateRange.from).lte('created_at', dateRange.to);
      }

      const { data: activities, error } = await query;

      if (error) {
        throw createRBACError(ERROR_CODES.DATABASE_ERROR, 'Failed to fetch activity stats', error);
      }

      // Calculate statistics
      const stats: ActivityStats = {
        total_activities: activities?.length || 0,
        pending_activities: activities?.filter(a => a.status === ActivityStatus.PENDING).length || 0,
        approved_activities: activities?.filter(a => a.status === ActivityStatus.APPROVED).length || 0,
        rejected_activities: activities?.filter(a => a.status === ActivityStatus.REJECTED).length || 0,
        activities_by_category: {
          [ActivityCategory.NEW_BUSINESS]: activities?.filter(a => a.category === ActivityCategory.NEW_BUSINESS).length || 0,
          [ActivityCategory.RECRUITMENT]: activities?.filter(a => a.category === ActivityCategory.RECRUITMENT).length || 0,
          [ActivityCategory.MANAGEMENT]: activities?.filter(a => a.category === ActivityCategory.MANAGEMENT).length || 0
        },
        activities_by_user: [],
        recent_activities: activities?.slice(0, 10) || []
      };

      return { success: true, data: stats };
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Failed to get activity stats';
      errorHandler.handleError(error as Error, { userId, dateRange }, ErrorSeverity.MEDIUM);
      return { success: false, error: errorMsg };
    }
  },

  /**
   * Bulk approve/reject activities
   */
  async bulkProcessApproval(
    request: BulkApprovalRequest,
    managerId: string
  ): Promise<ActivityApiResponse<BulkApprovalResponse>> {
    try {
      const results: BulkApprovalResponse = {
        success_count: 0,
        failed_count: 0,
        failed_activities: []
      };

      for (const activityId of request.activity_ids) {
        try {
          await this.processApproval({
            activity_id: activityId,
            action: request.action,
            reason: request.reason
          }, managerId);
          results.success_count++;
        } catch (error) {
          results.failed_count++;
          results.failed_activities.push({
            activity_id: activityId,
            error: error instanceof Error ? error.message : 'Unknown error'
          });
        }
      }

      return { success: true, data: results };
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Failed to process bulk approval';
      errorHandler.handleError(error as Error, { request, managerId }, ErrorSeverity.MEDIUM);
      return { success: false, error: errorMsg };
    }
  },

  /**
   * Get subordinate user IDs for hierarchical access
   */
  async getSubordinateIds(managerId: string): Promise<string[]> {
    try {
      const { data, error } = await supabase
        .from('user_profiles')
        .select('id')
        .eq('manager_id', managerId);

      if (error) return [];

      const directSubordinates = data?.map(u => u.id) || [];
      const allSubordinates = [...directSubordinates];

      // Recursively get subordinates of subordinates
      for (const subordinateId of directSubordinates) {
        const nestedSubordinates = await this.getSubordinateIds(subordinateId);
        allSubordinates.push(...nestedSubordinates);
      }

      return allSubordinates;
    } catch (error) {
      return [];
    }
  },

  /**
   * Create approval notification
   */
  async createApprovalNotification(activityId: string, managerId?: string): Promise<void> {
    if (!managerId) return;

    try {
      await supabase
        .from('activity_notifications')
        .insert({
          user_id: managerId,
          activity_id: activityId,
          type: 'approval_required',
          title: 'New Activity Pending Approval',
          message: 'A team member has submitted an activity that requires your approval.',
          read: false
        });
    } catch (error) {
      console.warn('Failed to create approval notification:', error);
    }
  },

  /**
   * Create status notification
   */
  async createStatusNotification(activityId: string, userId: string, status: ActivityStatus): Promise<void> {
    try {
      const message = status === ActivityStatus.APPROVED 
        ? 'Your activity has been approved.'
        : 'Your activity has been rejected.';

      await supabase
        .from('activity_notifications')
        .insert({
          user_id: userId,
          activity_id: activityId,
          type: status === ActivityStatus.APPROVED ? 'approved' : 'rejected',
          title: `Activity ${status}`,
          message,
          read: false
        });
    } catch (error) {
      console.warn('Failed to create status notification:', error);
    }
  }
};

/**
 * System Settings Service
 */
export const systemSettingsService = {
  /**
   * Get system settings
   */
  async getSettings(): Promise<ActivityApiResponse<SystemSettings>> {
    try {
      const { data, error } = await supabase
        .from('system_settings')
        .select('*')
        .single();

      if (error && error.code !== 'PGRST116') { // Not found error
        throw createRBACError(ERROR_CODES.DATABASE_ERROR, 'Failed to fetch settings', error);
      }

      // Return default settings if none exist
      if (!data) {
        const defaultSettings: Omit<SystemSettings, 'id' | 'created_at' | 'updated_at'> = {
          auto_approval_enabled: false,
          approval_required_roles: [UserRole.ADVISOR, UserRole.LEADER],
          notification_settings: {
            email_notifications: true,
            push_notifications: true,
            approval_notifications: true
          },
          activity_deadline_hours: 24
        };

        return { success: true, data: defaultSettings as SystemSettings };
      }

      return { success: true, data };
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Failed to get settings';
      return { success: false, error: errorMsg };
    }
  },

  /**
   * Update system settings
   */
  async updateSettings(settings: Partial<SystemSettings>): Promise<ActivityApiResponse<SystemSettings>> {
    try {
      const { data, error } = await supabase
        .from('system_settings')
        .upsert({
          ...settings,
          updated_at: new Date().toISOString()
        })
        .select()
        .single();

      if (error) {
        throw createRBACError(ERROR_CODES.DATABASE_ERROR, 'Failed to update settings', error);
      }

      return { success: true, data };
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Failed to update settings';
      errorHandler.handleError(error as Error, { settings }, ErrorSeverity.MEDIUM);
      return { success: false, error: errorMsg };
    }
  },

  /**
   * Get user's activities with optional filtering
   */
  async getUserActivities(
    userId: string,
    status?: ActivityStatus,
    limit: number = 50
  ): Promise<ActivityApiResponse<ActivityLog[]>> {
    try {
      let query = supabase
        .from('activity_logs')
        .select(`
          *,
          user:user_profiles(id, full_name, email, role),
          approver:user_profiles!approved_by(id, full_name, email, role)
        `)
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(limit);

      if (status) {
        query = query.eq('status', status);
      }

      const { data, error } = await query;

      if (error) throw error;

      return {
        success: true,
        data: data || []
      };
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Failed to get user activities';
      errorHandler.handleError(error as Error, { userId, status }, ErrorSeverity.MEDIUM);
      return { success: false, error: errorMsg };
    }
  },

  /**
   * Get notifications for a user
   */
  async getNotifications(userId: string): Promise<ActivityApiResponse<NotificationData[]>> {
    try {
      const { data, error } = await supabase
        .from('notifications')
        .select(`
          *,
          activity:activity_logs(id, title, category),
          sender:user_profiles!sender_id(id, full_name)
        `)
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) throw error;

      // Transform the data to match NotificationData interface
      const notifications: NotificationData[] = (data || []).map((notification: any) => ({
        id: notification.id,
        user_id: notification.user_id,
        type: notification.type,
        title: notification.title,
        message: notification.message,
        activity_id: notification.activity_id,
        activity_title: notification.activity?.title,
        activity_category: notification.activity?.category,
        activity_status: notification.activity_status,
        sender_id: notification.sender_id,
        sender_name: notification.sender?.full_name,
        read: notification.read,
        created_at: notification.created_at
      }));

      return {
        success: true,
        data: notifications
      };
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Failed to get notifications';
      errorHandler.handleError(error as Error, { userId }, ErrorSeverity.MEDIUM);
      return { success: false, error: errorMsg };
    }
  },

  /**
   * Mark notification as read
   */
  async markNotificationRead(notificationId: string): Promise<ActivityApiResponse<void>> {
    try {
      const { error } = await supabase
        .from('notifications')
        .update({ read: true })
        .eq('id', notificationId);

      if (error) throw error;

      return { success: true };
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Failed to mark notification as read';
      errorHandler.handleError(error as Error, { notificationId }, ErrorSeverity.MEDIUM);
      return { success: false, error: errorMsg };
    }
  },

  /**
   * Create a status notification for activity updates
   */
  async createStatusNotification(
    activityId: string,
    userId: string,
    status: ActivityStatus
  ): Promise<ActivityApiResponse<void>> {
    try {
      const { error } = await supabase
        .from('notifications')
        .insert({
          user_id: userId,
          activity_id: activityId,
          type: status === 'approved' ? 'activity_approved' : 'activity_rejected',
          title: `Activity ${status}`,
          message: `Your activity has been ${status}`,
          read: false
        });

      if (error) throw error;

      return { success: true };
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Failed to create notification';
      errorHandler.handleError(error as Error, { activityId, userId, status }, ErrorSeverity.MEDIUM);
      return { success: false, error: errorMsg };
    }
  }
};