/**
 * Activity Management Types for LOLC Group Platform
 */

// Activity Status
export enum ActivityStatus {
  PENDING = 'pending',
  PENDING_APPROVAL = 'pending_approval',
  APPROVED = 'approved',
  REJECTED = 'rejected',
  ESCALATED = 'escalated',
  DRAFT = 'draft'
}

// User Roles specific to LOLC
export enum UserRole {
  ADVISOR = 'advisor',
  LEADER = 'leader', 
  BRANCH_MANAGER = 'branch_manager',
  ZONAL_MANAGER = 'zonal_manager',
  SUPER_ADMIN = 'super_admin'
}

// Activity Categories
export enum ActivityCategory {
  NEW_BUSINESS = 'new_business',
  RECRUITMENT = 'recruitment',
  MANAGEMENT = 'management'
}

// Activity Sub-tasks by Role
export const ACTIVITY_WORKFLOWS = {
  [UserRole.ADVISOR]: {
    [ActivityCategory.NEW_BUSINESS]: [
      'Prospecting',
      'Appointment', 
      'Need Analyze',
      'Presentation',
      'Follow-up',
      'Collection Visit'
    ]
  },
  [UserRole.LEADER]: {
    [ActivityCategory.RECRUITMENT]: [
      'Name Collected',
      'Initial Discussion', 
      'IRCSL',
      'BM Interview',
      'ZM Interview',
      'Code Created'
    ],
    [ActivityCategory.NEW_BUSINESS]: [
      'Prospecting',
      'Appointment',
      'Need Analyze', 
      'Presentation',
      'Follow-up',
      'Collection Visit'
    ]
  },
  [UserRole.BRANCH_MANAGER]: {
    [ActivityCategory.MANAGEMENT]: [
      'Coaching Field',
      'Recruitment',
      'New Business',
      'Collection',
      'Revival'
    ]
  }
} as const;

// Activity Log Interface
export interface ActivityLog {
  id: string;
  user_id: string;
  user_name?: string;
  user_email?: string;
  category: ActivityCategory;
  sub_task: string;
  title: string;
  description?: string;
  notes?: string;
  status: ActivityStatus;
  submitted_at: string;
  approved_at?: string;
  rejected_at?: string;
  approved_by?: string;
  approved_by_name?: string;
  rejection_reason?: string;
  created_at: string;
  updated_at: string;
  
  // Level and zone information
  creator_level?: number;
  creator_role_name?: string;
  zone_ids?: string;
  zone_names?: string;
  zones?: Array<{ id: string; name: string }>;
  
  // Permission flags (calculated by backend based on user level and zones)
  can_approve?: boolean;
  can_edit?: boolean;
  can_reject?: boolean;
  
  // Relations
  user?: UserProfile;
  approver?: UserProfile;
}

export interface UserProfile {
  id: string;
  full_name: string;
  email: string;
  role: UserRole;
  manager_id?: string;
  level: number;
  branch?: string;
  zone?: string;
  avatar_url?: string;
  
  // Relations
  manager?: UserProfile;
  subordinates?: UserProfile[];
}

// Activity Creation Interface
export interface CreateActivityLog {
  category: ActivityCategory;
  sub_task: string;
  title: string;
  description?: string;
  notes?: string;
}

// Activity Update Interface  
export interface UpdateActivityLog {
  title?: string;
  description?: string;
  notes?: string;
  status?: ActivityStatus;
  rejection_reason?: string;
}

// Activity Filter Interface
export interface ActivityFilter {
  user_id?: string;
  category?: ActivityCategory;
  status?: ActivityStatus;
  date_from?: string;
  date_to?: string;
  manager_id?: string;
  branch?: string;
  zone?: string;
}

// Approval Action Interface
export interface ApprovalAction {
  activity_id: string;
  action: 'approve' | 'reject' | 'escalate' | 'edit' | 'comment';
  reason?: string;
  notes?: string;
  comment?: string;
  escalate_to_id?: string;
  edited_data?: {
    title?: string;
    description?: string;
    notes?: string;
  };
}

// Dashboard Statistics
export interface ActivityStats {
  total_activities: number;
  pending_activities: number;
  approved_activities: number;
  rejected_activities: number;
  activities_by_category: Record<ActivityCategory, number>;
  activities_by_user: Array<{
    user_id: string;
    user_name: string;
    total: number;
    pending: number;
    approved: number;
    rejected: number;
  }>;
  recent_activities: ActivityLog[];
}

// System Settings
export interface SystemSettings {
  id: string;
  auto_approval_enabled: boolean;
  approval_required_roles: UserRole[];
  notification_settings: {
    email_notifications: boolean;
    push_notifications: boolean;
    approval_notifications: boolean;
  };
  activity_deadline_hours: number;
  created_at: string;
  updated_at: string;
}

// Organizational Hierarchy
export interface OrganizationNode {
  user: UserProfile;
  subordinates: OrganizationNode[];
  level: number;
}

// Notification Types
export interface NotificationData {
  id: string;
  user_id: string;
  type: 'activity_approved' | 'activity_rejected' | 'activity_submitted' | 'approval_required';
  title: string;
  message: string;
  activity_id?: string;
  activity_title?: string;
  activity_category?: ActivityCategory;
  activity_status?: ActivityStatus;
  sender_id?: string;
  sender_name?: string;
  read: boolean;
  created_at: string;
}

// API Response Types
export interface ActivityApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedActivities {
  activities: ActivityLog[];
  total: number;
  page: number;
  per_page: number;
  total_pages: number;
}

// Form States
export interface ActivityFormState {
  data: CreateActivityLog;
  errors: Partial<Record<keyof CreateActivityLog, string>>;
  touched: Partial<Record<keyof CreateActivityLog, boolean>>;
  isSubmitting: boolean;
  isValid: boolean;
}

// Manager Dashboard Data
export interface ManagerDashboardData {
  stats: ActivityStats;
  pending_approvals: ActivityLog[];
  team_performance: Array<{
    user: UserProfile;
    activities_count: number;
    approval_rate: number;
    last_activity: string;
  }>;
  recent_activities: ActivityLog[];
}

// Activity Timeline Event
export interface ActivityTimelineEvent {
  id: string;
  activity_id: string;
  event_type: 'created' | 'submitted' | 'approved' | 'rejected' | 'updated';
  description: string;
  created_by: string;
  created_at: string;
  
  // Relations
  user?: UserProfile;
}

// Bulk Operations
export interface BulkApprovalRequest {
  activity_ids: string[];
  action: 'approve' | 'reject';
  reason?: string;
}

export interface BulkApprovalResponse {
  success_count: number;
  failed_count: number;
  failed_activities: Array<{
    activity_id: string;
    error: string;
  }>;
}

// Mobile Specific Types
export interface MobileActivitySummary {
  today_activities: number;
  pending_activities: number;
  this_week_activities: number;
  approval_rate: number;
  recent_activities: ActivityLog[];
}

// Activity Notification Interface
export interface ActivityNotification {
  id: string;
  user_id: string;
  activity_id: string;
  type: 'approval_required' | 'approved' | 'rejected' | 'reminder';
  title: string;
  message: string;
  read: boolean;
  created_at: string;
  
  // Relations
  activity?: ActivityLog;
}

// Constants
export const ROLE_HIERARCHY = {
  [UserRole.SUPER_ADMIN]: 100,
  [UserRole.ZONAL_MANAGER]: 80,
  [UserRole.BRANCH_MANAGER]: 60,
  [UserRole.LEADER]: 40,
  [UserRole.ADVISOR]: 20
} as const;

export const ACTIVITY_CATEGORY_LABELS = {
  [ActivityCategory.NEW_BUSINESS]: 'New Business',
  [ActivityCategory.RECRUITMENT]: 'Recruitment', 
  [ActivityCategory.MANAGEMENT]: 'Management'
} as const;

export const STATUS_LABELS = {
  [ActivityStatus.DRAFT]: 'Draft',
  [ActivityStatus.PENDING]: 'Pending',
  [ActivityStatus.PENDING_APPROVAL]: 'Pending Approval',
  [ActivityStatus.APPROVED]: 'Approved',
  [ActivityStatus.REJECTED]: 'Rejected',
  [ActivityStatus.ESCALATED]: 'Escalated'
} as const;

export const ROLE_LABELS = {
  [UserRole.ADVISOR]: 'Advisor',
  [UserRole.LEADER]: 'Leader',
  [UserRole.BRANCH_MANAGER]: 'Branch Manager',
  [UserRole.ZONAL_MANAGER]: 'Zonal Manager',
  [UserRole.SUPER_ADMIN]: 'Super Admin'
} as const;