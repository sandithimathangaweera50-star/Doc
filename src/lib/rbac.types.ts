import { Database } from './database.types';
import { ReactNode } from 'react';

// Extract types from the Database interface
export type RoleLevel = Database['public']['Tables']['role_levels']['Row'];
export type Permission = Database['public']['Tables']['permissions']['Row'];
export type Role = Database['public']['Tables']['roles']['Row'];
export type RolePermission = Database['public']['Tables']['role_permissions']['Row'];
export type UserRole = Database['public']['Tables']['user_roles']['Row'];
export type UserProfile = Database['public']['Tables']['user_profiles']['Row'];
export type AuditLog = Database['public']['Tables']['audit_logs']['Row'];

// Insert types for creating new records
export type RoleLevelInsert = Database['public']['Tables']['role_levels']['Insert'];
export type PermissionInsert = Database['public']['Tables']['permissions']['Insert'];
export type RoleInsert = Database['public']['Tables']['roles']['Insert'];
export type RolePermissionInsert = Database['public']['Tables']['role_permissions']['Insert'];
export type UserRoleInsert = Database['public']['Tables']['user_roles']['Insert'];
export type UserProfileInsert = Database['public']['Tables']['user_profiles']['Insert'];
export type AuditLogInsert = Database['public']['Tables']['audit_logs']['Insert'];

// Enhanced interfaces for UI and business logic
export interface RoleLevelWithPermissions extends RoleLevel {
  roles?: RoleWithPermissions[];
  _permissions?: Permission[];
  role_count?: number;
}

export interface RoleWithPermissions extends Role {
  level?: RoleLevel;
  permissions?: Permission[];
  user_count?: number;
  permission_count?: number;
  role_level?: number;
  level_name?: string;
}

export interface UserWithRoles extends UserProfile {
  email?: string;
  roles?: UserRoleWithDetails[];
  effective_permissions?: Permission[];
  highest_level?: number;
}

export interface UserRoleWithDetails extends UserRole {
  role?: RoleWithPermissions;
}

export interface PermissionCategory {
  name: string;
  permissions: Permission[];
}

// Permission categories for better organization
export const PERMISSION_CATEGORIES = {
  ADMINISTRATION: 'Administration',
  USER_MANAGEMENT: 'User Management',
  ROLE_MANAGEMENT: 'Role Management',
  CONTENT_ACCESS: 'Content Access',
  CONTENT_MANAGEMENT: 'Content Management',
  ANALYTICS: 'Analytics',
  SECURITY: 'Security',
} as const;

export type PermissionCategoryType = typeof PERMISSION_CATEGORIES[keyof typeof PERMISSION_CATEGORIES];

// Standard permissions for different levels
export const LEVEL_PERMISSIONS = {
  LEVEL_1: [
    'content.level1.view',
  ],
  LEVEL_2: [
    'content.level1.view',
    'content.level2.view',
  ],
  LEVEL_3: [
    'content.level1.view',
    'content.level2.view',
    'content.level3.view',
    'analytics.view',
  ],
} as const;

// System roles that should be created by default
export const SYSTEM_ROLES = {
  SUPER_ADMIN: {
    name: 'Super Administrator',
    description: 'Full system access with all permissions',
    level_number: 3,
    permissions: [
      'admin.manage',
      'users.view',
      'users.create',
      'users.manage',
      'users.delete',
      'roles.view',
      'roles.create',
      'roles.manage',
      'roles.delete',
      'content.level1.view',
      'content.level2.view',
      'content.level3.view',
      'content.create',
      'content.edit',
      'content.delete',
      'analytics.view',
      'analytics.export',
      'audit.view',
      'security.manage',
    ],
  },
  ADMIN: {
    name: 'Administrator',
    description: 'Administrative access with user and role management',
    level_number: 3,
    permissions: [
      'users.view',
      'users.create',
      'users.manage',
      'roles.view',
      'roles.create',
      'roles.manage',
      'content.level1.view',
      'content.level2.view',
      'content.level3.view',
      'content.create',
      'content.edit',
      'analytics.view',
    ],
  },
  MANAGER: {
    name: 'Manager',
    description: 'Management role with Level 2 access and some administrative functions',
    level_number: 2,
    permissions: [
      'users.view',
      'content.level1.view',
      'content.level2.view',
      'content.create',
      'content.edit',
      'analytics.view',
    ],
  },
  USER: {
    name: 'Standard User',
    description: 'Basic user with Level 1 access',
    level_number: 1,
    permissions: [
      'content.level1.view',
    ],
  },
} as const;

// Content types and their access levels
export const CONTENT_TYPES = {
  BASIC: {
    name: 'Basic Content',
    description: 'Entry-level content available to all users',
    required_level: 1,
    permission: 'content.level1.view',
  },
  INTERMEDIATE: {
    name: 'Intermediate Content',
    description: 'Intermediate content for standard and advanced users',
    required_level: 2,
    permission: 'content.level2.view',
  },
  ADVANCED: {
    name: 'Advanced Content',
    description: 'Advanced content for high-level users only',
    required_level: 3,
    permission: 'content.level3.view',
  },
} as const;

// Audit action types
export const AUDIT_ACTIONS = {
  USER_LOGIN: 'user.login',
  USER_LOGOUT: 'user.logout',
  USER_CREATED: 'user.created',
  USER_UPDATED: 'user.updated',
  USER_DELETED: 'user.deleted',
  ROLE_ASSIGNED: 'role.assigned',
  ROLE_REMOVED: 'role.removed',
  ROLE_CREATED: 'role.created',
  ROLE_UPDATED: 'role.updated',
  ROLE_DELETED: 'role.deleted',
  PERMISSION_GRANTED: 'permission.granted',
  PERMISSION_REVOKED: 'permission.revoked',
  LEVEL_CREATED: 'level.created',
  LEVEL_UPDATED: 'level.updated',
  LEVEL_DELETED: 'level.deleted',
  CONTENT_ACCESSED: 'content.accessed',
  CONTENT_CREATED: 'content.created',
  CONTENT_UPDATED: 'content.updated',
  CONTENT_DELETED: 'content.deleted',
} as const;

export type AuditActionType = typeof AUDIT_ACTIONS[keyof typeof AUDIT_ACTIONS];

// User status types
export const USER_STATUS = {
  ACTIVE: 'active',
  SUSPENDED: 'suspended',
  INACTIVE: 'inactive',
} as const;

export type UserStatusType = typeof USER_STATUS[keyof typeof USER_STATUS];

// API response types
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginationParams {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  search?: string;
}

export interface PaginatedResponse<T = any> extends ApiResponse<T> {
  total?: number;
  page?: number;
  limit?: number;
  totalPages?: number;
}

// Form validation types
export interface ValidationError {
  field: string;
  message: string;
}

export interface FormState<T = any> {
  data: T;
  errors: ValidationError[];
  isSubmitting: boolean;
  isValid: boolean;
}

// Hook return types
export interface UseRBACReturn {
  levels: RoleLevelWithPermissions[];
  roles: RoleWithPermissions[];
  permissions: Permission[];
  permissionCategories: PermissionCategory[];
  loading: boolean;
  error: string | null;
  refreshData: () => Promise<void>;
}

export interface UseUsersReturn {
  users: UserWithRoles[];
  loading: boolean;
  error: string | null;
  createUser: (userData: UserProfileInsert & { email: string; password: string }) => Promise<ApiResponse>;
  updateUser: (id: string, userData: Partial<UserProfile>) => Promise<ApiResponse>;
  deleteUser: (id: string) => Promise<ApiResponse>;
  assignRole: (userId: string, roleId: string) => Promise<ApiResponse>;
  removeRole: (userId: string, roleId: string) => Promise<ApiResponse>;
  refreshUsers: () => Promise<void>;
}

// Mobile-specific types
export interface MobileLayoutProps {
  children: ReactNode;
  title?: string;
  showBack?: boolean;
  onBack?: () => void;
  actions?: ReactNode;
}

export interface ResponsiveBreakpoint {
  mobile: boolean;
  tablet: boolean;
  desktop: boolean;
}