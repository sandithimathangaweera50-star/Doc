// Organizational Hierarchy Types
export interface Team {
  id: string;
  name: string;
  description?: string;
  team_leader_id?: string;
  branch_id?: string;
  status: 'active' | 'inactive';
  created_at: string;
  updated_at: string;
}

export interface Branch {
  id: string;
  name: string;
  code?: string;
  address?: string;
  branch_manager_id?: string;
  regional_manager_id?: string;
  zone_id?: string;
  status?: 'active' | 'inactive';
  created_at?: string;
  updated_at?: string;
}

export interface Region {
  id: string;
  name: string;
  code?: string;
  regional_manager_id?: string;
  zonal_manager_id?: string;
  status: 'active' | 'inactive';
  created_at: string;
  updated_at: string;
}

export interface Zone {
  id: string;
  name: string;
  description?: string;
  zonal_manager_id?: string;
  general_manager_id?: string;
  status: 'active' | 'inactive';
  created_at: string;
  updated_at: string;
}

export interface TeamMember {
  id: string;
  team_id: string;
  user_id: string;
  role: 'advisor' | 'arsm' | 'assistant';
  joined_at: string;
  status: 'active' | 'inactive';
}

// Enhanced User Profile with Organizational Context
export interface UserProfileWithHierarchy {
  id: string;
  email: string;
  full_name?: string;
  avatar_url?: string;
  status: 'active' | 'inactive' | 'suspended';
  last_login?: string;
  manager_id?: string;
  employee_code?: string;
  team_id?: string;
  branch_id?: string;
  region_id?: string;
  zone_id?: string;
  organizational_level: OrganizationalLevel;
  reports_to?: string;
  created_at: string;
  updated_at: string;
  // Additional fields from joins
  team_name?: string;
  branch_name?: string;
  zone_name?: string;
  manager_name?: string;
}

// Organizational Levels
export type OrganizationalLevel = 
  | 'advisor' 
  | 'arsm' 
  | 'team_leader' 
  | 'branch_manager' 
  | 'regional_manager' 
  | 'zonal_manager' 
  | 'general_manager';

// Hierarchy Views
export interface TeamHierarchyView {
  team_id: string;
  team_name: string;
  team_description?: string;
  team_leader_id?: string;
  team_leader_name?: string;
  team_leader_email?: string;
  branch_id?: string;
  branch_name?: string;
  branch_manager_id?: string;
  branch_manager_name?: string;
  team_member_count: number;
}

export interface BranchHierarchyView {
  branch_id: string;
  branch_name: string;
  branch_code?: string;
  branch_address?: string;
  branch_manager_id?: string;
  branch_manager_name?: string;
  branch_manager_email?: string;
  region_id?: string;
  region_name?: string;
  regional_manager_id?: string;
  regional_manager_name?: string;
  zone_id?: string;
  zone_name?: string;
  zonal_manager_id?: string;
  zonal_manager_name?: string;
  team_count: number;
  total_members: number;
}

// Enhanced Activity Log with Organizational Context
export interface ActivityLogWithHierarchy {
  id: string;
  user_id: string;
  category: 'new_business' | 'recruitment' | 'management';
  sub_task: string;
  title: string;
  description?: string;
  notes?: string;
  status: 'draft' | 'pending' | 'approved' | 'rejected';
  submitted_at?: string;
  approved_at?: string;
  rejected_at?: string;
  approved_by?: string;
  rejection_reason?: string;
  team_id?: string;
  branch_id?: string;
  region_id?: string;
  zone_id?: string;
  created_at: string;
  updated_at: string;
  // Additional fields from joins
  user_name?: string;
  employee_code?: string;
  team_name?: string;
  branch_name?: string;
  zone_name?: string;
  approver_name?: string;
}

// Hierarchy Permissions
export interface HierarchyPermissions {
  canViewOwnTeam: boolean;
  canViewBranchTeams: boolean;
  canViewRegionBranches: boolean;
  canViewZoneRegions: boolean;
  canViewAll: boolean;
  canManageTeams: boolean;
  canManageBranches: boolean;
  canManageRegions: boolean;
  canManageZones: boolean;
  canApproveTeam: boolean;
  canApproveBranch: boolean;
  canApproveRegion: boolean;
  canApproveZone: boolean;
}

// Filter Options for Different Levels
export interface HierarchyFilters {
  zone_id?: string;
  region_id?: string;
  branch_id?: string;
  team_id?: string;
  organizational_level?: OrganizationalLevel;
  status?: 'active' | 'inactive';
  date_from?: string;
  date_to?: string;
}

// Dashboard Data Structures
export interface TeamDashboardData {
  team: TeamHierarchyView;
  members: UserProfileWithHierarchy[];
  activities: ActivityLogWithHierarchy[];
  performance_metrics: {
    total_activities: number;
    pending_activities: number;
    approved_activities: number;
    rejected_activities: number;
  };
}

export interface BranchDashboardData {
  branch: BranchHierarchyView;
  teams: TeamHierarchyView[];
  all_members: UserProfileWithHierarchy[];
  activities: ActivityLogWithHierarchy[];
  performance_metrics: {
    total_teams: number;
    total_members: number;
    total_activities: number;
    pending_approvals: number;
  };
}

export interface ZonalDashboardData {
  zone: Zone;
  branches: BranchHierarchyView[];
  regions: Region[];
  all_activities: ActivityLogWithHierarchy[];
  performance_metrics: {
    total_branches: number;
    total_teams: number;
    total_members: number;
    total_activities: number;
    pending_approvals: number;
  };
}

// API Response Types
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

// Hierarchy Constants
export const ORGANIZATIONAL_LEVELS = {
  ADVISOR: 'advisor',
  ARSM: 'arsm',
  TEAM_LEADER: 'team_leader',
  BRANCH_MANAGER: 'branch_manager',
  REGIONAL_MANAGER: 'regional_manager',
  ZONAL_MANAGER: 'zonal_manager',
  GENERAL_MANAGER: 'general_manager'
} as const;

export const ORGANIZATIONAL_LEVEL_LABELS = {
  [ORGANIZATIONAL_LEVELS.ADVISOR]: 'Advisor',
  [ORGANIZATIONAL_LEVELS.ARSM]: 'ARSM',
  [ORGANIZATIONAL_LEVELS.TEAM_LEADER]: 'Team Leader',
  [ORGANIZATIONAL_LEVELS.BRANCH_MANAGER]: 'Branch Manager',
  [ORGANIZATIONAL_LEVELS.REGIONAL_MANAGER]: 'Regional Manager',
  [ORGANIZATIONAL_LEVELS.ZONAL_MANAGER]: 'Zonal Manager',
  [ORGANIZATIONAL_LEVELS.GENERAL_MANAGER]: 'General Manager'
} as const;

export const ORGANIZATIONAL_HIERARCHY_ORDER = {
  [ORGANIZATIONAL_LEVELS.ADVISOR]: 1,
  [ORGANIZATIONAL_LEVELS.ARSM]: 2,
  [ORGANIZATIONAL_LEVELS.TEAM_LEADER]: 3,
  [ORGANIZATIONAL_LEVELS.BRANCH_MANAGER]: 4,
  [ORGANIZATIONAL_LEVELS.REGIONAL_MANAGER]: 5,
  [ORGANIZATIONAL_LEVELS.ZONAL_MANAGER]: 6,
  [ORGANIZATIONAL_LEVELS.GENERAL_MANAGER]: 7
} as const;

// Helper function to check if user can view another user's data
export function canViewUserData(
  viewerLevel: OrganizationalLevel,
  targetLevel: OrganizationalLevel,
  viewerContext: {
    zone_id?: string;
    region_id?: string;
    branch_id?: string;
    team_id?: string;
  },
  targetContext: {
    zone_id?: string;
    region_id?: string;
    branch_id?: string;
    team_id?: string;
  }
): boolean {
  const viewerOrder = ORGANIZATIONAL_HIERARCHY_ORDER[viewerLevel];
  const targetOrder = ORGANIZATIONAL_HIERARCHY_ORDER[targetLevel];

  // Higher level can always view lower level
  if (viewerOrder > targetOrder) {
    // Check if they're in the same organizational context
    switch (viewerLevel) {
      case ORGANIZATIONAL_LEVELS.GENERAL_MANAGER:
        return true; // Can view everyone
      case ORGANIZATIONAL_LEVELS.ZONAL_MANAGER:
        return viewerContext.zone_id === targetContext.zone_id;
      case ORGANIZATIONAL_LEVELS.REGIONAL_MANAGER:
        return viewerContext.region_id === targetContext.region_id;
      case ORGANIZATIONAL_LEVELS.BRANCH_MANAGER:
        return viewerContext.branch_id === targetContext.branch_id;
      case ORGANIZATIONAL_LEVELS.TEAM_LEADER:
        return viewerContext.team_id === targetContext.team_id;
      default:
        return false;
    }
  }

  // Same level can view if in same context
  if (viewerOrder === targetOrder) {
    return (
      viewerContext.zone_id === targetContext.zone_id &&
      viewerContext.region_id === targetContext.region_id &&
      viewerContext.branch_id === targetContext.branch_id &&
      viewerContext.team_id === targetContext.team_id
    );
  }

  return false; // Lower level cannot view higher level
}
