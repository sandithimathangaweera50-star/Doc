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

// Cache for subordinate IDs to prevent repeated database queries
const subordinateCache = new Map<string, { data: string[], timestamp: number }>();
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

/**
 * Activity Service
 */
export const activityService = {
  /**
   * Create a new activity log
   */
  async createActivity(activity: CreateActivityLog, userId: string): Promise<ActivityApiResponse<ActivityLog>> {
    try {
      // Get user profile with roles
      const userProfile = await executeQuerySingle(`
        SELECT up.*, r.name as role_name, r.level_id
        FROM user_profiles up
        LEFT JOIN user_roles ur ON up.id = ur.user_id
        LEFT JOIN roles r ON ur.role_id = r.id
        WHERE up.id = ?
      `, [userId]);

      if (!userProfile) {
        throw createRBACError(ERROR_CODES.NOT_FOUND, 'User not found');
      }

      // Validate activity workflow for user role
      const userRole = userProfile.role_name as UserRole;
      const allowedSubTasks = ACTIVITY_WORKFLOWS[userRole]?.[activity.category];

      if (!allowedSubTasks?.includes(activity.sub_task)) {
        throw createRBACError(ERROR_CODES.BUSINESS_RULE_VIOLATION,
          `Invalid activity sub-task for role ${userRole}`);
      }

      // Check system settings for auto-approval
      const settings = await executeQuerySingle(`
        SELECT setting_value
        FROM system_settings
        WHERE setting_key = 'auto_approval_enabled'
      `);

      const status = settings?.setting_value === 'true' ? ActivityStatus.APPROVED : ActivityStatus.PENDING;

      // Insert activity log
      const activityId = await executeInsert(`
        INSERT INTO activity_logs
        (id, user_id, action, resource_type, details, created_at)
        VALUES (UUID(), ?, ?, ?, ?, NOW())
      `, [
        userId,
        activity.category + '.' + activity.sub_task,
        activity.category,
        JSON.stringify({
          title: activity.title,
          description: activity.description,
          notes: activity.notes,
          sub_task: activity.sub_task,
          status: status,
          submitted_at: new Date().toISOString()
        })
      ]);

      // Get the created activity with user info
      const data = await executeQuerySingle(`
        SELECT al.*, up.full_name as user_name, up.email as user_email
        FROM activity_logs al
        LEFT JOIN user_profiles up ON al.user_id = up.id
        WHERE al.id = ?
      `, [activityId]);

      if (!data) {
        throw createRBACError(ERROR_CODES.DATABASE_ERROR, 'Failed to create activity');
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
      const currentUser = await executeQuerySingle(`
        SELECT up.*, r.name as role_name
        FROM user_profiles up
        LEFT JOIN user_roles ur ON up.id = ur.user_id
        LEFT JOIN roles r ON ur.role_id = r.id
        WHERE up.id = ?
      `, [currentUserId]);

      if (!currentUser) {
        throw createRBACError(ERROR_CODES.AUTH_REQUIRED, 'User not authenticated');
      }

      // Apply hierarchical visibility rules
      const subordinateIds = await this.getSubordinateIds(currentUserId);
      const visibleUserIds = [currentUserId, ...subordinateIds];

      // Build WHERE conditions
      const conditions: string[] = [];
      const params: any[] = [];

      conditions.push('al.user_id IN (?)');
      params.push(visibleUserIds);

      // Apply filters
      if (filter.user_id) {
        conditions.push('al.user_id = ?');
        params.push(filter.user_id);
      }
      if (filter.category) {
        conditions.push('al.resource_type = ?');
        params.push(filter.category);
      }
      if (filter.status) {
        conditions.push('JSON_EXTRACT(al.details, "$.status") = ?');
        params.push(filter.status);
      }
      if (filter.date_from) {
        conditions.push('al.created_at >= ?');
        params.push(filter.date_from);
      }
      if (filter.date_to) {
        conditions.push('al.created_at <= ?');
        params.push(filter.date_to);
      }

      const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

      // Get total count
      const countResult = await executeQuerySingle(`
        SELECT COUNT(*) as total
        FROM activity_logs al
        ${whereClause}
      `, params);

      const total = countResult?.total || 0;

      // Get paginated results
      const offset = (page - 1) * perPage;
      const activities = await executeQuery(`
        SELECT al.*,
               up.full_name as user_name, up.email as user_email,
               ap.full_name as approver_name, ap.email as approver_email,
               JSON_EXTRACT(al.details, '$.title') as title,
               JSON_EXTRACT(al.details, '$.description') as description,
               JSON_EXTRACT(al.details, '$.notes') as notes,
               JSON_EXTRACT(al.details, '$.sub_task') as sub_task,
               JSON_EXTRACT(al.details, '$.status') as status,
               JSON_EXTRACT(al.details, '$.submitted_at') as submitted_at
        FROM activity_logs al
        LEFT JOIN user_profiles up ON al.user_id = up.id
        LEFT JOIN user_profiles ap ON JSON_EXTRACT(al.details, '$.approved_by') = ap.id
        ${whereClause}
        ORDER BY al.created_at DESC
        LIMIT ? OFFSET ?
      `, [...params, perPage, offset]);

      const totalPages = Math.ceil(total / perPage);

      return {
        success: true,
        data: {
          activities: activities || [],
          total,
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
      const activity = await executeQuerySingle(`
        SELECT user_id, JSON_EXTRACT(details, '$.status') as status
        FROM activity_logs
        WHERE id = ?
      `, [activityId]);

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

      // Update the details JSON field
      const currentDetails = await executeQuerySingle(`
        SELECT details FROM activity_logs WHERE id = ?
      `, [activityId]);

      const details = currentDetails?.details ? JSON.parse(currentDetails.details) : {};
      const updatedDetails = { ...details, ...updates };

      await executeUpdate(`
        UPDATE activity_logs
        SET details = ?, updated_at = NOW()
        WHERE id = ?
      `, [JSON.stringify(updatedDetails), activityId]);

      // Get updated activity
      const data = await executeQuerySingle(`
        SELECT al.*,
               up.full_name as user_name, up.email as user_email,
               JSON_EXTRACT(al.details, '$.title') as title,
               JSON_EXTRACT(al.details, '$.description') as description,
               JSON_EXTRACT(al.details, '$.notes') as notes,
               JSON_EXTRACT(al.details, '$.sub_task') as sub_task,
               JSON_EXTRACT(al.details, '$.status') as status
        FROM activity_logs al
        LEFT JOIN user_profiles up ON al.user_id = up.id
        WHERE al.id = ?
      `, [activityId]);

      if (!data) {
        throw createRBACError(ERROR_CODES.DATABASE_ERROR, 'Failed to update activity');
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
      const activity = await executeQuerySingle(`
        SELECT al.*, up.manager_id, up.full_name as user_name, up.email as user_email
        FROM activity_logs al
        LEFT JOIN user_profiles up ON al.user_id = up.id
        WHERE al.id = ?
      `, [approval.activity_id]);

      if (!activity) {
        throw createRBACError(ERROR_CODES.NOT_FOUND, 'Activity not found');
      }

      // Check if user is the direct manager
      if (activity.manager_id !== managerId) {
        throw createRBACError(ERROR_CODES.PERMISSION_DENIED, 'Only direct manager can approve activities');
      }

      const currentStatus = JSON.parse(activity.details || '{}').status;
      if (currentStatus !== ActivityStatus.PENDING) {
        throw createRBACError(ERROR_CODES.BUSINESS_RULE_VIOLATION, 'Activity is not pending approval');
      }

      const newStatus = approval.action === 'approve' ? ActivityStatus.APPROVED : ActivityStatus.REJECTED;
      const timestamp = new Date().toISOString();

      // Update activity details
      const details = JSON.parse(activity.details || '{}');
      const updatedDetails = {
        ...details,
        status: newStatus,
        approved_by: managerId,
        approved_at: approval.action === 'approve' ? timestamp : null,
        rejected_at: approval.action === 'reject' ? timestamp : null,
        rejection_reason: approval.reason || null,
        updated_at: timestamp
      };

      await executeUpdate(`
        UPDATE activity_logs
        SET details = ?, updated_at = NOW()
        WHERE id = ?
      `, [JSON.stringify(updatedDetails), approval.activity_id]);

      // Get updated activity
      const data = await executeQuerySingle(`
        SELECT al.*,
               up.full_name as user_name, up.email as user_email,
               ap.full_name as approver_name, ap.email as approver_email,
               JSON_EXTRACT(al.details, '$.title') as title,
               JSON_EXTRACT(al.details, '$.description') as description,
               JSON_EXTRACT(al.details, '$.status') as status
        FROM activity_logs al
        LEFT JOIN user_profiles up ON al.user_id = up.id
        LEFT JOIN user_profiles ap ON JSON_EXTRACT(al.details, '$.approved_by') = ap.id
        WHERE al.id = ?
      `, [approval.activity_id]);

      if (!data) {
        throw createRBACError(ERROR_CODES.DATABASE_ERROR, 'Failed to process approval');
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

      const activities = await executeQuery(`
        SELECT al.*,
               up.full_name as user_name, up.email as user_email,
               JSON_EXTRACT(al.details, '$.title') as title,
               JSON_EXTRACT(al.details, '$.description') as description,
               JSON_EXTRACT(al.details, '$.submitted_at') as submitted_at
        FROM activity_logs al
        LEFT JOIN user_profiles up ON al.user_id = up.id
        WHERE al.user_id IN (?) AND JSON_EXTRACT(al.details, '$.status') = ?
        ORDER BY JSON_EXTRACT(al.details, '$.submitted_at') ASC
      `, [subordinateIds, ActivityStatus.PENDING]);

      return { success: true, data: activities || [] };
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

      // Build WHERE conditions
      const conditions: string[] = [];
      const params: any[] = [];

      conditions.push('al.user_id IN (?)');
      params.push(userIds);

      if (dateRange) {
        conditions.push('al.created_at >= ?');
        params.push(dateRange.from);
        conditions.push('al.created_at <= ?');
        params.push(dateRange.to);
      }

      const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

      const activities = await executeQuery(`
        SELECT al.*,
               up.full_name as user_name,
               JSON_EXTRACT(al.details, '$.status') as status,
               al.resource_type as category
        FROM activity_logs al
        LEFT JOIN user_profiles up ON al.user_id = up.id
        ${whereClause}
        ORDER BY al.created_at DESC
      `, params);

      // Calculate statistics
      const stats: ActivityStats = {
        total_activities: activities?.length || 0,
        pending_activities: activities?.filter((a: any) => a.status === ActivityStatus.PENDING).length || 0,
        approved_activities: activities?.filter((a: any) => a.status === ActivityStatus.APPROVED).length || 0,
        rejected_activities: activities?.filter((a: any) => a.status === ActivityStatus.REJECTED).length || 0,
        activities_by_category: {
          [ActivityCategory.NEW_BUSINESS]: activities?.filter((a: any) => a.category === ActivityCategory.NEW_BUSINESS).length || 0,
          [ActivityCategory.RECRUITMENT]: activities?.filter((a: any) => a.category === ActivityCategory.RECRUITMENT).length || 0,
          [ActivityCategory.MANAGEMENT]: activities?.filter((a: any) => a.category === ActivityCategory.MANAGEMENT).length || 0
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
   * Get subordinate user IDs for hierarchical access with caching and cycle detection
   */
  async getSubordinateIds(managerId: string, visited: Set<string> = new Set(), depth: number = 0): Promise<string[]> {
    try {
      // Prevent infinite recursion with cycle detection and depth limit
      if (visited.has(managerId) || depth > 10) {
        return [];
      }

      // Check cache first (only for top-level calls)
      if (depth === 0) {
        const cached = subordinateCache.get(managerId);
        if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
          return cached.data;
        }
      }

      visited.add(managerId);

      const subordinates = await executeQuery(`
        SELECT id FROM user_profiles WHERE manager_id = ?
      `, [managerId]);

      const directSubordinates = subordinates?.map((u: any) => u.id) || [];
      const allSubordinates = [...directSubordinates];

      // Recursively get subordinates of subordinates with cycle protection
      for (const subordinateId of directSubordinates) {
        if (!visited.has(subordinateId)) {
          const nestedSubordinates = await this.getSubordinateIds(subordinateId, visited, depth + 1);
          allSubordinates.push(...nestedSubordinates);
        }
      }

      // Cache the result for top-level calls
      if (depth === 0) {
        subordinateCache.set(managerId, {
          data: allSubordinates,
          timestamp: Date.now()
        });
      }

      return allSubordinates;
    } catch (error) {
      console.error('Error getting subordinate IDs:', error);
      return [];
    }
  },

  /**
   * Create approval notification
   */
  async createApprovalNotification(activityId: string, managerId?: string): Promise<void> {
    if (!managerId) return;

    try {
      await executeInsert(`
        INSERT INTO notifications
        (id, user_id, title, message, type, read, created_at)
        VALUES (UUID(), ?, ?, ?, 'info', false, NOW())
      `, [
        managerId,
        'New Activity Pending Approval',
        'A team member has submitted an activity that requires your approval.',
      ]);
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

      await executeInsert(`
        INSERT INTO notifications
        (id, user_id, title, message, type, read, created_at)
        VALUES (UUID(), ?, ?, ?, 'info', false, NOW())
      `, [
        userId,
        `Activity ${status}`,
        message
      ]);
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
      const settings = await executeQuery('SELECT * FROM system_settings');

      if (!settings || settings.length === 0) {
        // Return default settings if none exist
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

      // Convert setting_value strings back to appropriate types
      const data = settings[0];
      const processedSettings: SystemSettings = {
        id: data.id,
        created_at: data.created_at,
        updated_at: data.updated_at,
        auto_approval_enabled: data.setting_value === 'true',
        approval_required_roles: [UserRole.ADVISOR, UserRole.LEADER], // Default
        notification_settings: {
          email_notifications: true,
          push_notifications: true,
          approval_notifications: true
        },
        activity_deadline_hours: 24
      };

      return { success: true, data: processedSettings };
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
      // For simplicity, update the auto_approval_enabled setting
      if (settings.auto_approval_enabled !== undefined) {
        await executeInsert(`
          INSERT INTO system_settings (id, setting_key, setting_value, description)
          VALUES (UUID(), 'auto_approval_enabled', ?, 'Auto approval setting')
          ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)
        `, [settings.auto_approval_enabled.toString()]);
      }

      return await this.getSettings();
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
      // Build WHERE conditions
      const conditions: string[] = [];
      const params: any[] = [];

      conditions.push('al.user_id = ?');
      params.push(userId);

      if (status) {
        conditions.push('JSON_EXTRACT(al.details, "$.status") = ?');
        params.push(status);
      }

      const whereClause = conditions.join(' AND ');

      const activities = await executeQuery(`
        SELECT al.*,
               up.full_name as user_name, up.email as user_email,
               ap.full_name as approver_name, ap.email as approver_email,
               JSON_EXTRACT(al.details, '$.title') as title,
               JSON_EXTRACT(al.details, '$.description') as description,
               JSON_EXTRACT(al.details, '$.status') as status
        FROM activity_logs al
        LEFT JOIN user_profiles up ON al.user_id = up.id
        LEFT JOIN user_profiles ap ON JSON_EXTRACT(al.details, '$.approved_by') = ap.id
        WHERE ${whereClause}
        ORDER BY al.created_at DESC
        LIMIT ?
      `, [...params, limit]);

      return {
        success: true,
        data: activities || []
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
      const notifications = await executeQuery(`
        SELECT n.*,
               al.action as activity_title,
               al.resource_type as activity_category
        FROM notifications n
        LEFT JOIN activity_logs al ON n.activity_id = al.id
        WHERE n.user_id = ?
        ORDER BY n.created_at DESC
        LIMIT 50
      `, [userId]);

      // Transform the data to match NotificationData interface
      const transformedNotifications: NotificationData[] = (notifications || []).map((notification: any) => ({
        id: notification.id,
        user_id: notification.user_id,
        type: notification.type,
        title: notification.title,
        message: notification.message,
        activity_id: notification.activity_id,
        activity_title: notification.activity_title,
        activity_category: notification.activity_category,
        activity_status: undefined, // Not available in current schema
        sender_id: undefined, // Not available in current schema
        sender_name: undefined, // Not available in current schema
        read: notification.read,
        created_at: notification.created_at
      }));

      return {
        success: true,
        data: transformedNotifications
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
      await executeUpdate(`
        UPDATE notifications SET read = true WHERE id = ?
      `, [notificationId]);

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
      await executeInsert(`
        INSERT INTO notifications
        (id, user_id, activity_id, type, title, message, read, created_at)
        VALUES (UUID(), ?, ?, ?, ?, ?, false, NOW())
      `, [
        userId,
        activityId,
        status === 'approved' ? 'activity_approved' : 'activity_rejected',
        `Activity ${status}`,
        `Your activity has been ${status}`
      ]);

      return { success: true };
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Failed to create notification';
      errorHandler.handleError(error as Error, { activityId, userId, status }, ErrorSeverity.MEDIUM);
      return { success: false, error: errorMsg };
    }
  }
};