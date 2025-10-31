/**
 * Enhanced Activity Management Service with Hierarchical Approval System
 * 
 * Features:
 * - Two types of activities: approval-required and non-approval
 * - Hierarchical approval flow (approve/escalate/edit/reject)
 * - Comment system for all activities
 * - Visibility rules: low-level users see only their own, high-level see subordinates'
 */

import { executeQuery, executeQuerySingle, executeInsert, executeUpdate } from './mysql';
import {
  ActivityLog,
  CreateActivityLog,
  UpdateActivityLog,
  ActivityFilter,
  ApprovalAction,
  ActivityStats,
  ActivityStatus,
  UserRole,
  ActivityCategory,
  ACTIVITY_WORKFLOWS,
  ROLE_HIERARCHY,
  ActivityApiResponse,
  PaginatedActivities,
  ApprovalHistoryEntry,
  ActivityComment,
  UserProfile
} from './activity.types';
import { ErrorHandler, createRBACError, ERROR_CODES, ErrorSeverity } from './errors';

const errorHandler = ErrorHandler.getInstance();

// Cache for subordinate IDs to prevent repeated database queries
const subordinateCache = new Map<string, { data: string[], timestamp: number }>();
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

/**
 * Enhanced Activity Service
 */
export const activityService = {
  /**
   * Get user hierarchy level
   */
  async getUserLevel(userId: string): Promise<number> {
    try {
      const user = await executeQuerySingle(`
        SELECT up.*, r.name as role_name
        FROM user_profiles up
        LEFT JOIN user_roles ur ON up.id = ur.user_id
        LEFT JOIN roles r ON ur.role_id = r.id
        WHERE up.id = ?
      `, [userId]);

      if (!user || !user.role_name) {
        return 0;
      }

      const userRole = user.role_name as UserRole;
      return ROLE_HIERARCHY[userRole] || 0;
    } catch (error) {
      console.error('Error getting user level:', error);
      return 0;
    }
  },

  /**
   * Get next level approver (direct manager)
   */
  async getNextLevelApprover(userId: string): Promise<UserProfile | null> {
    try {
      const user = await executeQuerySingle(`
        SELECT manager_id FROM user_profiles WHERE id = ?
      `, [userId]);

      if (!user?.manager_id) {
        return null;
      }

      const manager = await executeQuerySingle(`
        SELECT up.*, r.name as role_name
        FROM user_profiles up
        LEFT JOIN user_roles ur ON up.id = ur.user_id
        LEFT JOIN roles r ON ur.role_id = r.id
        WHERE up.id = ?
      `, [user.manager_id]);

      return manager;
    } catch (error) {
      console.error('Error getting next level approver:', error);
      return null;
    }
  },

  /**
   * Get all upper level users (for escalation options)
   */
  async getUpperLevelUsers(userId: string): Promise<UserProfile[]> {
    try {
      const currentLevel = await this.getUserLevel(userId);
      
      const upperUsers = await executeQuery(`
        SELECT DISTINCT up.*, r.name as role_name
        FROM user_profiles up
        INNER JOIN user_roles ur ON up.id = ur.user_id
        INNER JOIN roles r ON ur.role_id = r.id
        WHERE up.id != ?
      `, [userId]);

      if (!upperUsers) return [];

      // Filter users with higher level
      return upperUsers.filter((user: any) => {
        const userRole = user.role_name as UserRole;
        const userLevel = ROLE_HIERARCHY[userRole] || 0;
        return userLevel > currentLevel;
      });
    } catch (error) {
      console.error('Error getting upper level users:', error);
      return [];
    }
  },

  /**
   * Create a new activity log
   */
  async createActivity(activity: CreateActivityLog, userId: string): Promise<ActivityApiResponse<ActivityLog>> {
    try {
      // Get user profile with roles
      const userProfile = await executeQuerySingle(`
        SELECT up.*, r.name as role_name, r.level_id, rl.level_number
        FROM user_profiles up
        LEFT JOIN user_roles ur ON up.id = ur.user_id
        LEFT JOIN roles r ON ur.role_id = r.id
        LEFT JOIN role_levels rl ON r.level_id = rl.id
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

      // Determine initial status based on approval requirement
      const status = activity.requires_approval 
        ? ActivityStatus.PENDING_APPROVAL 
        : ActivityStatus.SUBMITTED;

      // Get next level approver if approval is required
      let currentApproverId = null;
      if (activity.requires_approval) {
        const nextApprover = await this.getNextLevelApprover(userId);
        currentApproverId = nextApprover?.id || null;
      }

      const currentLevel = ROLE_HIERARCHY[userRole] || 0;

      // Create initial approval history entry
      const historyEntry: ApprovalHistoryEntry = {
        id: this.generateId(),
        approver_id: userId,
        approver_name: userProfile.full_name,
        approver_level: currentLevel,
        action: 'submitted',
        comment: 'Activity created and submitted',
        timestamp: new Date().toISOString()
      };

      // Insert activity log
      const activityId = await executeInsert(`
        INSERT INTO activity_logs
        (id, user_id, action, resource_type, details, category, sub_task, title, description, notes, 
         status, requires_approval, current_approver_id, approval_level, escalation_history, zone_id, created_at, updated_at)
        VALUES (UUID(), ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())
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
          requires_approval: activity.requires_approval,
          submitted_at: new Date().toISOString(),
          current_approver_id: currentApproverId,
          approval_level: currentLevel,
          escalation_history: [historyEntry]
        }),
        activity.category,
        activity.sub_task,
        activity.title,
        activity.description || null,
        activity.notes || null,
        status,
        activity.requires_approval ? 1 : 0,
        currentApproverId,
        currentLevel,
        JSON.stringify([historyEntry]),
        activity.zone_id || null
      ]);

      // Handle multiple zones if provided
      if (activity.zone_ids && activity.zone_ids.length > 0) {
        for (const zoneId of activity.zone_ids) {
          await executeInsert(`
            INSERT INTO activity_zones (id, activity_id, zone_id, created_at)
            VALUES (UUID(), ?, ?, NOW())
          `, [activityId, zoneId]);
        }
      }

      // Get the created activity with user info
      const data = await this.getActivityById(activityId);

      if (!data) {
        throw createRBACError(ERROR_CODES.DATABASE_ERROR, 'Failed to create activity');
      }

      // Create notification for manager if approval required
      if (activity.requires_approval && currentApproverId) {
        await this.createApprovalNotification(activityId, currentApproverId, userId);
      }

      return { success: true, data };
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Failed to create activity';
      errorHandler.handleError(error as Error, { activity, userId }, ErrorSeverity.MEDIUM);
      return { success: false, error: errorMsg };
    }
  },

  /**
   * Get activity by ID with full details
   */
  async getActivityById(activityId: string): Promise<ActivityLog | null> {
    try {
      const activity = await executeQuerySingle(`
        SELECT al.*, 
               up.full_name as user_name, up.email as user_email,
               ca.full_name as current_approver_name, ca.email as current_approver_email,
               JSON_EXTRACT(al.details, '$.title') as title,
               JSON_EXTRACT(al.details, '$.description') as description,
               JSON_EXTRACT(al.details, '$.notes') as notes,
               JSON_EXTRACT(al.details, '$.sub_task') as sub_task,
               JSON_EXTRACT(al.details, '$.status') as status,
               JSON_EXTRACT(al.details, '$.requires_approval') as requires_approval,
               JSON_EXTRACT(al.details, '$.current_approver_id') as current_approver_id,
               JSON_EXTRACT(al.details, '$.approval_level') as approval_level,
               JSON_EXTRACT(al.details, '$.escalation_history') as escalation_history,
               JSON_EXTRACT(al.details, '$.submitted_at') as submitted_at,
               JSON_EXTRACT(al.details, '$.approved_at') as approved_at,
               JSON_EXTRACT(al.details, '$.rejected_at') as rejected_at,
               JSON_EXTRACT(al.details, '$.approved_by') as approved_by,
               JSON_EXTRACT(al.details, '$.rejection_reason') as rejection_reason
        FROM activity_logs al
        LEFT JOIN user_profiles up ON al.user_id = up.id
        LEFT JOIN user_profiles ca ON JSON_UNQUOTE(JSON_EXTRACT(al.details, '$.current_approver_id')) = ca.id
        WHERE al.id = ?
      `, [activityId]);

      if (!activity) return null;

      // Parse JSON fields
      return {
        ...activity,
        escalation_history: activity.escalation_history 
          ? JSON.parse(activity.escalation_history) 
          : [],
        requires_approval: activity.requires_approval === 1 || activity.requires_approval === true,
        user: {
          id: activity.user_id,
          full_name: activity.user_name,
          email: activity.user_email,
          role: activity.role_name,
          level: activity.level_number
        },
        current_approver: activity.current_approver_id ? {
          id: activity.current_approver_id,
          full_name: activity.current_approver_name,
          email: activity.current_approver_email
        } : undefined
      };
    } catch (error) {
      console.error('Error getting activity by ID:', error);
      return null;
    }
  },

  /**
   * Get pending activities for a manager (simplified method)
   */
  async getPendingActivities(managerId: string): Promise<ActivityApiResponse<ActivityLog[]>> {
    try {
      const activities = await executeQuery(`
        SELECT al.*, up.full_name, up.email, up.role as user_role,
               rl.level_number as user_level
        FROM activity_logs al
        LEFT JOIN user_profiles up ON al.user_id = up.id
        LEFT JOIN roles r ON up.role = r.name
        LEFT JOIN role_levels rl ON r.level_id = rl.id
        WHERE al.status = 'pending'
        ORDER BY al.created_at DESC
        LIMIT 50
      `);
      // Debug log
      return {
        success: true,
        data: activities.map(activity => ({
          ...activity,
          user: {
            full_name: activity.full_name,
            email: activity.email,
            role: activity.user_role,
            level: activity.user_level
          }
        }))
      };
    } catch (error) {
      console.error('Error loading pending activities:', error);
      return {
        success: false,
        error: error.message,
        data: []
      };
    }
  },

  /**
   * Get activities with filtering and visibility rules
   * LOW-LEVEL USERS: See only their own activities
   * HIGH-LEVEL USERS: See their own + subordinates' activities
   */
  async getActivities(
    filter: ActivityFilter = {},
    page: number = 1,
    perPage: number = 10,
    currentUserId: string
  ): Promise<ActivityApiResponse<PaginatedActivities>> {
    try {
      // Get current user level
      const currentUser = await executeQuerySingle(`
        SELECT up.*, r.name as role_name, rl.level_number
        FROM user_profiles up
        LEFT JOIN user_roles ur ON up.id = ur.user_id
        LEFT JOIN roles r ON ur.role_id = r.id
        LEFT JOIN role_levels rl ON r.level_id = rl.id
        WHERE up.id = ?
      `, [currentUserId]);

      if (!currentUser) {
        throw createRBACError(ERROR_CODES.AUTH_REQUIRED, 'User not authenticated');
      }

      const currentUserRole = currentUser.role_name as UserRole;
      const currentUserLevel = ROLE_HIERARCHY[currentUserRole] || 0;

      // Build visibility rules
      let visibleUserIds: string[] = [currentUserId]; // Always see own activities

      // High-level users can see subordinates' activities
      if (currentUserLevel > ROLE_HIERARCHY[UserRole.ADVISOR]) {
        const subordinateIds = await this.getSubordinateIds(currentUserId);
        visibleUserIds = [currentUserId, ...subordinateIds];
      }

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
        conditions.push('al.category = ?');
        params.push(filter.category);
      }
      if (filter.status) {
        conditions.push('al.status = ?');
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
               up.full_name as user_name, up.email as user_email, up.role as user_role,
               rl.level_number as user_level,
               ca.full_name as current_approver_name
        FROM activity_logs al
        LEFT JOIN user_profiles up ON al.user_id = up.id
        LEFT JOIN roles r ON up.role = r.name
        LEFT JOIN role_levels rl ON r.level_id = rl.id
        LEFT JOIN user_profiles ca ON al.approved_by = ca.id
        ${whereClause}
        ORDER BY al.created_at DESC
        LIMIT ? OFFSET ?
      `, [...params, perPage, offset]);

      const totalPages = Math.ceil(total / perPage);

      // Parse activities and add user info
      const parsedActivities = (activities || []).map((act: any) => ({
        ...act,
        user: {
          id: act.user_id,
          full_name: act.user_name,
          email: act.user_email,
          role: act.user_role,
          level: act.user_level,
        },
        requires_approval: false // Default to false for now, can be enhanced later
      }));

      return {
        success: true,
        data: {
          activities: parsedActivities,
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
   * Process approval action (approve, reject, escalate, edit, comment)
   */
  async processApproval(
    approval: ApprovalAction,
    approverId: string
  ): Promise<ActivityApiResponse<ActivityLog>> {
    try {
      // Get activity details
      const activity = await this.getActivityById(approval.activity_id);

      if (!activity) {
        throw createRBACError(ERROR_CODES.NOT_FOUND, 'Activity not found');
      }

      // Get approver details
      const approver = await executeQuerySingle(`
        SELECT up.*, r.name as role_name, rl.level_number
        FROM user_profiles up
        LEFT JOIN user_roles ur ON up.id = ur.user_id
        LEFT JOIN roles r ON ur.role_id = r.id
        LEFT JOIN role_levels rl ON r.level_id = rl.id
        WHERE up.id = ?
      `, [approverId]);

      if (!approver) {
        throw createRBACError(ERROR_CODES.NOT_FOUND, 'Approver not found');
      }

      const approverRole = approver.role_name as UserRole;
      const approverLevel = ROLE_HIERARCHY[approverRole] || 0;

      // Get activity creator level
      const creatorLevel = await this.getUserLevel(activity.user_id);

      // Validation based on action type
      if (activity.requires_approval) {
        // Different level requirements for different actions
        if (approval.action === 'approve' || approval.action === 'reject') {
          // Only strictly higher-level users can approve/reject
          if (approverLevel <= creatorLevel) {
            throw createRBACError(ERROR_CODES.PERMISSION_DENIED, 
              'Only higher-level users can approve or reject this activity');
          }
        } else if (approval.action === 'escalate') {
          // Same-level or higher users can escalate
          if (approverLevel < creatorLevel) {
            throw createRBACError(ERROR_CODES.PERMISSION_DENIED, 
              'You cannot escalate activities from higher-level users');
          }
        } else if (approval.action === 'edit') {
          // Higher-level users or creator can edit
          if (approverLevel <= creatorLevel && approverId !== activity.user_id) {
            throw createRBACError(ERROR_CODES.PERMISSION_DENIED, 
              'Only the creator or higher-level users can edit this activity');
          }
        }
        // 'comment' action doesn't need level validation

        // Check if activity is in correct state
        // Allow PENDING, PENDING_APPROVAL, and ESCALATED statuses
        if (![ActivityStatus.PENDING, ActivityStatus.PENDING_APPROVAL, ActivityStatus.ESCALATED].includes(activity.status as ActivityStatus)) {
          throw createRBACError(ERROR_CODES.BUSINESS_RULE_VIOLATION, 
            'Activity is not pending approval');
        }
      } else {
        // For non-approval activities, only allow comments from higher-level users
        if (approval.action !== 'comment') {
          throw createRBACError(ERROR_CODES.BUSINESS_RULE_VIOLATION, 
            'Non-approval activities can only receive comments');
        }
        if (approverLevel <= creatorLevel) {
          throw createRBACError(ERROR_CODES.PERMISSION_DENIED, 
            'Only higher-level users can comment on activities');
        }
      }

      // Process action
      let newStatus = activity.status;
      let currentApproverId = activity.current_approver_id;
      const timestamp = new Date().toISOString();

      // Create history entry
      const historyEntry: ApprovalHistoryEntry = {
        id: this.generateId(),
        approver_id: approverId,
        approver_name: approver.full_name,
        approver_level: approverLevel,
        action: approval.action,
        comment: approval.comment,
        reason: approval.reason,
        timestamp
      };

      const existingHistory = activity.escalation_history || [];
      const updatedHistory = [...existingHistory, historyEntry];

      // Parse existing details
      const existingDetails = await executeQuerySingle(`
        SELECT details FROM activity_logs WHERE id = ?
      `, [approval.activity_id]);

      const details = existingDetails?.details ? JSON.parse(existingDetails.details) : {};

      switch (approval.action) {
        case 'approve':
          newStatus = ActivityStatus.APPROVED;
          details.approved_by = approverId;
          details.approved_at = timestamp;
          details.status = newStatus;
          details.escalation_history = updatedHistory;
          
          // Notify activity creator
          await this.createStatusNotification(approval.activity_id, activity.user_id, newStatus, approverId);
          break;

        case 'reject':
          if (!approval.reason) {
            throw createRBACError(ERROR_CODES.VALIDATION_FAILED, 'Rejection reason is required');
          }
          newStatus = ActivityStatus.REJECTED;
          details.approved_by = approverId;
          details.rejected_at = timestamp;
          details.rejection_reason = approval.reason;
          details.status = newStatus;
          details.escalation_history = updatedHistory;
          
          // Notify activity creator
          await this.createStatusNotification(approval.activity_id, activity.user_id, newStatus, approverId);
          break;

        case 'escalate':
          newStatus = ActivityStatus.ESCALATED;
          // If specific escalate_to_id provided, use it; otherwise find next upper level
          if (approval.escalate_to_id) {
            currentApproverId = approval.escalate_to_id;
          } else {
            const upperUsers = await this.getUpperLevelUsers(approverId);
            if (upperUsers.length === 0) {
              throw createRBACError(ERROR_CODES.BUSINESS_RULE_VIOLATION, 
                'No upper level user available for escalation');
            }
            // Escalate to the next higher level
            const nextUpper = upperUsers.sort((a: any, b: any) => {
              const aLevel = ROLE_HIERARCHY[a.role_name as UserRole] || 0;
              const bLevel = ROLE_HIERARCHY[b.role_name as UserRole] || 0;
              return aLevel - bLevel;
            })[0];
            currentApproverId = nextUpper.id;
          }
          details.current_approver_id = currentApproverId;
          details.approval_level = approverLevel;
          details.status = newStatus;
          details.escalation_history = updatedHistory;
          
          // Notify new approver
          await this.createApprovalNotification(approval.activity_id, currentApproverId, approverId);
          break;

        case 'edit':
          // Upper level user can edit activity before rejection
          if (approval.edited_data) {
            details.title = approval.edited_data.title || details.title;
            details.description = approval.edited_data.description || details.description;
            details.notes = approval.edited_data.notes || details.notes;
            details.escalation_history = updatedHistory;
          }
          // Keep status as pending after edit
          break;

        case 'comment':
          // Add comment - handled separately in addComment method
          details.escalation_history = updatedHistory;
          break;

        default:
          throw createRBACError(ERROR_CODES.VALIDATION_FAILED, 'Invalid approval action');
      }

      // Update activity
      await executeUpdate(`
        UPDATE activity_logs
        SET details = ?, updated_at = NOW()
        WHERE id = ?
      `, [JSON.stringify(details), approval.activity_id]);

      // If this is a comment, also add to comments table
      if (approval.action === 'comment' && approval.comment) {
        await this.addComment(approval.activity_id, approverId, approval.comment, false);
      }

      // Get updated activity
      const updatedActivity = await this.getActivityById(approval.activity_id);

      if (!updatedActivity) {
        throw createRBACError(ERROR_CODES.DATABASE_ERROR, 'Failed to process approval');
      }

      return { success: true, data: updatedActivity };
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Failed to process approval';
      errorHandler.handleError(error as Error, { approval, approverId }, ErrorSeverity.MEDIUM);
      return { success: false, error: errorMsg };
    }
  },

  /**
   * Add comment to activity
   */
  async addComment(
    activityId: string,
    userId: string,
    comment: string,
    isInternal: boolean = false
  ): Promise<ActivityApiResponse<ActivityComment>> {
    try {
      const user = await executeQuerySingle(`
        SELECT up.*, r.name as role_name
        FROM user_profiles up
        LEFT JOIN user_roles ur ON up.id = ur.user_id
        LEFT JOIN roles r ON ur.role_id = r.id
        WHERE up.id = ?
      `, [userId]);

      if (!user) {
        throw createRBACError(ERROR_CODES.NOT_FOUND, 'User not found');
      }

      const userRole = user.role_name as UserRole;
      const userLevel = ROLE_HIERARCHY[userRole] || 0;

      const commentId = await executeInsert(`
        INSERT INTO activity_comments
        (id, activity_id, user_id, comment, is_internal, created_at)
        VALUES (UUID(), ?, ?, ?, ?, NOW())
      `, [activityId, userId, comment, isInternal ? 1 : 0]);

      const newComment: ActivityComment = {
        id: commentId,
        activity_id: activityId,
        user_id: userId,
        user_name: user.full_name,
        user_level: userLevel,
        comment,
        is_internal: isInternal,
        created_at: new Date().toISOString(),
        user
      };

      return { success: true, data: newComment };
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Failed to add comment';
      errorHandler.handleError(error as Error, { activityId, userId, comment }, ErrorSeverity.MEDIUM);
      return { success: false, error: errorMsg };
    }
  },

  /**
   * Get comments for an activity
   */
  async getComments(activityId: string, requesterId: string): Promise<ActivityApiResponse<ActivityComment[]>> {
    try {
      // Get activity to check if requester is creator
      const activity = await this.getActivityById(activityId);
      if (!activity) {
        throw createRBACError(ERROR_CODES.NOT_FOUND, 'Activity not found');
      }

      const isCreator = activity.user_id === requesterId;
      const requesterLevel = await this.getUserLevel(requesterId);
      const creatorLevel = await this.getUserLevel(activity.user_id);
      const isHigherLevel = requesterLevel > creatorLevel;

      // Build query based on visibility
      let query = `
        SELECT ac.*, up.full_name as user_name
        FROM activity_comments ac
        LEFT JOIN user_profiles up ON ac.user_id = up.id
        WHERE ac.activity_id = ?
      `;

      // Low-level users (creators) cannot see internal comments
      if (isCreator && !isHigherLevel) {
        query += ' AND ac.is_internal = 0';
      }

      query += ' ORDER BY ac.created_at ASC';

      const comments = await executeQuery(query, [activityId]);

      const commentsWithDetails = (comments || []).map((c: any) => ({
        ...c,
        is_internal: c.is_internal === 1 || c.is_internal === true
      }));

      return { success: true, data: commentsWithDetails };
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Failed to get comments';
      errorHandler.handleError(error as Error, { activityId, requesterId }, ErrorSeverity.MEDIUM);
      return { success: false, error: errorMsg };
    }
  },

  /**
   * Get activities pending approval for a user
   */
  async getPendingApprovals(approverId: string): Promise<ActivityApiResponse<ActivityLog[]>> {
    try {
      const activities = await executeQuery(`
        SELECT al.*,
               up.full_name as user_name, up.email as user_email, up.role as user_role,
               rl.level_number as user_level,
               JSON_UNQUOTE(JSON_EXTRACT(al.details, '$.title')) as title,
               JSON_UNQUOTE(JSON_EXTRACT(al.details, '$.description')) as description,
               JSON_UNQUOTE(JSON_EXTRACT(al.details, '$.status')) as status,
               JSON_UNQUOTE(JSON_EXTRACT(al.details, '$.submitted_at')) as submitted_at,
               JSON_UNQUOTE(JSON_EXTRACT(al.details, '$.current_approver_id')) as current_approver_id
        FROM activity_logs al
        LEFT JOIN user_profiles up ON al.user_id = up.id
        LEFT JOIN roles r ON up.role = r.name
        LEFT JOIN role_levels rl ON r.level_id = rl.id
        WHERE JSON_UNQUOTE(JSON_EXTRACT(al.details, '$.current_approver_id')) = ?
          AND (JSON_UNQUOTE(JSON_EXTRACT(al.details, '$.status')) = ? 
               OR JSON_UNQUOTE(JSON_EXTRACT(al.details, '$.status')) = ?
               OR JSON_UNQUOTE(JSON_EXTRACT(al.details, '$.status')) = ?)
        ORDER BY JSON_UNQUOTE(JSON_EXTRACT(al.details, '$.submitted_at')) ASC
      `, [approverId, ActivityStatus.PENDING, ActivityStatus.PENDING_APPROVAL, ActivityStatus.ESCALATED]);

      // Parse activities and add user info
      const parsedActivities = (activities || []).map((act: any) => ({
        ...act,
        user: {
          id: act.user_id,
          full_name: act.user_name,
          email: act.user_email,
          role: act.user_role,
          level: act.user_level,
        },
      }));
      return { success: true, data: parsedActivities };
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Failed to fetch pending approvals';
      errorHandler.handleError(error as Error, { approverId }, ErrorSeverity.MEDIUM);
      return { success: false, error: errorMsg };
    }
  },

  /**
   * Get activity statistics
   */
  async getActivityStats(userId: string, dateRange?: { from: string; to: string }): Promise<ActivityApiResponse<ActivityStats>> {
    try {
      const userLevel = await this.getUserLevel(userId);
      
      // Determine which users' activities to include
      let visibleUserIds: string[] = [userId];
      
      // Higher level users see subordinates' stats
      if (userLevel > ROLE_HIERARCHY[UserRole.ADVISOR]) {
        const subordinateIds = await this.getSubordinateIds(userId);
        visibleUserIds = [userId, ...subordinateIds];
      }

      // Build WHERE conditions
      const conditions: string[] = [];
      const params: any[] = [];

      conditions.push('al.user_id IN (?)');
      params.push(visibleUserIds);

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
               JSON_UNQUOTE(JSON_EXTRACT(al.details, '$.status')) as status,
               al.resource_type as category
        FROM activity_logs al
        LEFT JOIN user_profiles up ON al.user_id = up.id
        ${whereClause}
        ORDER BY al.created_at DESC
      `, params);

      // Calculate statistics
      const stats: ActivityStats = {
        total_activities: activities?.length || 0,
        pending_activities: activities?.filter((a: any) => a.status === ActivityStatus.PENDING_APPROVAL).length || 0,
        approved_activities: activities?.filter((a: any) => a.status === ActivityStatus.APPROVED).length || 0,
        rejected_activities: activities?.filter((a: any) => a.status === ActivityStatus.REJECTED).length || 0,
        submitted_activities: activities?.filter((a: any) => a.status === ActivityStatus.SUBMITTED).length || 0,
        escalated_activities: activities?.filter((a: any) => a.status === ActivityStatus.ESCALATED).length || 0,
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
   * Get subordinate user IDs for hierarchical access with caching
   */
  async getSubordinateIds(managerId: string, visited: Set<string> = new Set(), depth: number = 0): Promise<string[]> {
    try {
      // Prevent infinite recursion
      if (visited.has(managerId) || depth > 10) {
        return [];
      }

      // Check cache first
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

      // Recursively get subordinates of subordinates
      for (const subordinateId of directSubordinates) {
        if (!visited.has(subordinateId)) {
          const nestedSubordinates = await this.getSubordinateIds(subordinateId, visited, depth + 1);
          allSubordinates.push(...nestedSubordinates);
        }
      }

      // Cache the result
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
  async createApprovalNotification(activityId: string, approverId: string, senderId: string): Promise<void> {
    try {
      const sender = await executeQuerySingle(`
        SELECT full_name FROM user_profiles WHERE id = ?
      `, [senderId]);

      await executeInsert(`
        INSERT INTO notifications
        (id, user_id, title, message, type, activity_id, read, created_at)
        VALUES (UUID(), ?, ?, ?, 'info', ?, false, NOW())
      `, [
        approverId,
        'Activity Pending Your Approval',
        `${sender?.full_name || 'A team member'} has submitted an activity that requires your approval.`,
        activityId
      ]);
    } catch (error) {
      console.warn('Failed to create approval notification:', error);
    }
  },

  /**
   * Create status notification
   */
  async createStatusNotification(
    activityId: string, 
    userId: string, 
    status: ActivityStatus,
    approverId: string
  ): Promise<void> {
    try {
      const approver = await executeQuerySingle(`
        SELECT full_name FROM user_profiles WHERE id = ?
      `, [approverId]);

      const message = status === ActivityStatus.APPROVED
        ? `Your activity has been approved by ${approver?.full_name || 'a manager'}.`
        : `Your activity has been rejected by ${approver?.full_name || 'a manager'}.`;

      await executeInsert(`
        INSERT INTO notifications
        (id, user_id, title, message, type, activity_id, read, created_at)
        VALUES (UUID(), ?, ?, ?, 'info', ?, false, NOW())
      `, [
        userId,
        `Activity ${status}`,
        message,
        activityId
      ]);
    } catch (error) {
      console.warn('Failed to create status notification:', error);
    }
  },

  /**
   * Generate a unique ID
   */
  generateId(): string {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  },

  /**
   * Approve an activity (new API endpoint)
   */
  async approveActivity(
    activityId: string,
    comment?: string
  ): Promise<ActivityApiResponse<void>> {
    try {
      const token = localStorage.getItem('auth_token');
      const API_BASE =
        (typeof import.meta !== 'undefined' && (import.meta as any)?.env?.VITE_API_URL) ||
        (typeof window !== 'undefined' && window.location?.hostname?.includes('deltadevelops.com')
          ? 'https://lolc-api.deltadevelops.com/api'
          : 'http://localhost:3001/api');
      const response = await fetch(`${API_BASE}/activities/${activityId}/approve`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ comment })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to approve activity');
      }

      return { success: true, data: undefined };
    } catch (error: any) {
      const errorMsg = error.message || 'Failed to approve activity';
      errorHandler.logError(
        new Error(errorMsg),
        'ActivityService.approveActivity',
        { activityId },
        ErrorSeverity.HIGH
      );
      return { success: false, error: errorMsg };
    }
  },

  /**
   * Reject an activity (new API endpoint)
   */
  async rejectActivity(
    activityId: string,
    reason: string,
    comment?: string
  ): Promise<ActivityApiResponse<void>> {
    try {
      const token = localStorage.getItem('auth_token');
      const API_BASE =
        (typeof import.meta !== 'undefined' && (import.meta as any)?.env?.VITE_API_URL) ||
        (typeof window !== 'undefined' && window.location?.hostname?.includes('deltadevelops.com')
          ? 'https://lolc-api.deltadevelops.com/api'
          : 'http://localhost:3001/api');
      const response = await fetch(`${API_BASE}/activities/${activityId}/reject`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ reason, comment })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to reject activity');
      }

      return { success: true, data: undefined };
    } catch (error: any) {
      const errorMsg = error.message || 'Failed to reject activity';
      errorHandler.logError(
        new Error(errorMsg),
        'ActivityService.rejectActivity',
        { activityId },
        ErrorSeverity.HIGH
      );
      return { success: false, error: errorMsg };
    }
  },

  /**
   * Escalate an activity to a higher-level user (new API endpoint)
   */
  async escalateActivity(
    activityId: string,
    escalate_to_id: string,
    comment?: string
  ): Promise<ActivityApiResponse<void>> {
    try {
      const token = localStorage.getItem('auth_token');
      const API_BASE =
        (typeof import.meta !== 'undefined' && (import.meta as any)?.env?.VITE_API_URL) ||
        (typeof window !== 'undefined' && window.location?.hostname?.includes('deltadevelops.com')
          ? 'https://lolc-api.deltadevelops.com/api'
          : 'http://localhost:3001/api');
      const response = await fetch(`${API_BASE}/activities/${activityId}/escalate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ escalate_to_id, comment })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to escalate activity');
      }

      return { success: true, data: undefined };
    } catch (error: any) {
      const errorMsg = error.message || 'Failed to escalate activity';
      errorHandler.logError(
        new Error(errorMsg),
        'ActivityService.escalateActivity',
        { activityId, escalate_to_id },
        ErrorSeverity.HIGH
      );
      return { success: false, error: errorMsg };
    }
  },

  /**
   * Update an activity (new API endpoint for higher-level users)
   */
  async updateActivityFields(
    activityId: string,
    updates: {
      title?: string;
      description?: string;
      notes?: string;
      category?: string;
      sub_task?: string;
    }
  ): Promise<ActivityApiResponse<void>> {
    try {
      const token = localStorage.getItem('auth_token');
      const API_BASE =
        (typeof import.meta !== 'undefined' && (import.meta as any)?.env?.VITE_API_URL) ||
        (typeof window !== 'undefined' && window.location?.hostname?.includes('deltadevelops.com')
          ? 'https://lolc-api.deltadevelops.com/api'
          : 'http://localhost:3001/api');
      const response = await fetch(`${API_BASE}/activities/${activityId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(updates)
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to update activity');
      }

      return { success: true, data: undefined };
    } catch (error: any) {
      const errorMsg = error.message || 'Failed to update activity';
      errorHandler.logError(
        new Error(errorMsg),
        'ActivityService.updateActivityFields',
        { activityId },
        ErrorSeverity.MEDIUM
      );
      return { success: false, error: errorMsg };
    }
  }
};



