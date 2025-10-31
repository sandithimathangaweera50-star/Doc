// MySQL-based RBAC services implementation

import { executeQuery, executeQuerySingle, executeInsert, executeUpdate } from './mysql';
import { UserWithRoles, Permission, ApiResponse } from './rbac.types';

// MySQL-based user service implementation
export const userService = {
  /**
    * Get a specific user with full details
    */
  async getUser(id: string): Promise<ApiResponse<UserWithRoles>> {
    try {
      const user = await executeQuerySingle(`
        SELECT u.*, up.full_name, up.avatar_url, up.status, up.last_login,
               GROUP_CONCAT(r.name) as role_names,
               GROUP_CONCAT(r.id) as role_ids,
               GROUP_CONCAT(rl.level_number) as role_levels
        FROM users u
        LEFT JOIN user_profiles up ON u.id = up.id
        LEFT JOIN user_roles ur ON u.id = ur.user_id
        LEFT JOIN roles r ON ur.role_id = r.id
        LEFT JOIN role_levels rl ON r.level_id = rl.id
        WHERE u.id = ?
        GROUP BY u.id, up.full_name, up.avatar_url, up.status, up.last_login
      `, [id]);

      if (!user) {
        return { success: false, error: 'User not found' };
      }

      // Get user permissions
      const permissions = await executeQuery(`
        SELECT DISTINCT p.name, p.description, p.category
        FROM permissions p
        JOIN role_permissions rp ON p.id = rp.permission_id
        JOIN user_roles ur ON rp.role_id = ur.role_id
        WHERE ur.user_id = ?
      `, [id]);

      const userWithRoles: UserWithRoles = {
        id: user.id,
        email: user.email,
        full_name: user.full_name,
        avatar_url: user.avatar_url,
        status: user.status,
        last_login: user.last_login,
        created_at: user.created_at,
        updated_at: user.updated_at,
        roles: [], // Would need more complex parsing
        effective_permissions: permissions.map((p: any) => ({
          id: p.name,
          name: p.name,
          description: p.description,
          category: p.category,
          created_at: new Date().toISOString()
        }))
      };

      return { success: true, data: userWithRoles };
    } catch (error) {
      console.error('Error getting user:', error);
      return { success: false, error: 'Failed to get user' };
    }
  },

  /**
    * Get users with their roles and permissions
    */
  async getUsers(params: any = {}): Promise<any> {
    try {
      const users = await executeQuery(`
        SELECT u.id, u.email, u.created_at, u.last_sign_in_at,
               up.full_name, up.status,
               GROUP_CONCAT(r.name) as roles
        FROM users u
        LEFT JOIN user_profiles up ON u.id = up.id
        LEFT JOIN user_roles ur ON u.id = ur.user_id
        LEFT JOIN roles r ON ur.role_id = r.id
        GROUP BY u.id, u.email, u.created_at, u.last_sign_in_at, up.full_name, up.status
        ORDER BY u.created_at DESC
      `);

      return {
        success: true,
        data: users || []
      };
    } catch (error) {
      console.error('Error getting users:', error);
      return { success: false, error: 'Failed to get users' };
    }
  }
};

// MySQL-based level service
export const levelService = {
  async getLevels(): Promise<any[]> {
    try {
      const levels = await executeQuery(`
        SELECT * FROM role_levels ORDER BY level_number
      `);
      return levels || [];
    } catch (error) {
      console.error('Error getting levels:', error);
      return [];
    }
  },
  async createLevel(data: any): Promise<ApiResponse<any>> {
    try {
      const levelId = await executeInsert(`
        INSERT INTO role_levels (id, level_number, name, description)
        VALUES (UUID(), ?, ?, ?)
      `, [data.level_number, data.name, data.description]);

      const level = await executeQuerySingle(`
        SELECT * FROM role_levels WHERE id = ?
      `, [levelId]);

      return { success: true, data: level };
    } catch (error) {
      console.error('Error creating level:', error);
      return { success: false, error: 'Failed to create level' };
    }
  },
  async updateLevel(id: string, data: any): Promise<ApiResponse<any>> {
    try {
      await executeUpdate(`
        UPDATE role_levels SET name = ?, description = ?, updated_at = NOW()
        WHERE id = ?
      `, [data.name, data.description, id]);

      const level = await executeQuerySingle(`
        SELECT * FROM role_levels WHERE id = ?
      `, [id]);

      return { success: true, data: level };
    } catch (error) {
      console.error('Error updating level:', error);
      return { success: false, error: 'Failed to update level' };
    }
  },
  async deleteLevel(id: string): Promise<ApiResponse> {
    try {
      await executeUpdate(`
        DELETE FROM role_levels WHERE id = ?
      `, [id]);
      return { success: true };
    } catch (error) {
      console.error('Error deleting level:', error);
      return { success: false, error: 'Failed to delete level' };
    }
  }
};

export const permissionService = {
  async getPermissions(): Promise<any[]> {
    try {
      const permissions = await executeQuery(`
        SELECT * FROM permissions ORDER BY category, name
      `);
      return permissions || [];
    } catch (error) {
      console.error('Error getting permissions:', error);
      return [];
    }
  },
  async getRolePermissions(roleId: string): Promise<Permission[]> {
    try {
      const permissions = await executeQuery(`
        SELECT p.* FROM permissions p
        JOIN role_permissions rp ON p.id = rp.permission_id
        WHERE rp.role_id = ?
        ORDER BY p.category, p.name
      `, [roleId]);
      return permissions || [];
    } catch (error) {
      console.error('Error getting role permissions:', error);
      return [];
    }
  },
  async createPermission(data: any): Promise<ApiResponse<Permission>> {
    try {
      const permissionId = await executeInsert(`
        INSERT INTO permissions (id, name, description, category)
        VALUES (UUID(), ?, ?, ?)
      `, [data.name, data.description, data.category]);

      const permission = await executeQuerySingle(`
        SELECT * FROM permissions WHERE id = ?
      `, [permissionId]);

      return { success: true, data: permission };
    } catch (error) {
      console.error('Error creating permission:', error);
      return { success: false, error: 'Failed to create permission' };
    }
  }
};

export const roleService = {
  async getRoles(): Promise<any[]> {
    try {
      const API_BASE =
        (typeof import.meta !== 'undefined' && (import.meta as any)?.env?.VITE_API_URL) ||
        (typeof window !== 'undefined' && window.location?.hostname?.includes('deltadevelops.com')
          ? 'https://lolc-api.deltadevelops.com/api'
          : 'http://localhost:3001/api');
      const response = await fetch(`${API_BASE}/roles`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('auth_token')}`
        }
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const result = await response.json();
      return result.data || [];
    } catch (error) {
      console.error('Error getting roles:', error);
      return [];
    }
  },
  
  async getRolePermissions(roleId: string): Promise<any[]> {
    try {
      const API_BASE =
        (typeof import.meta !== 'undefined' && (import.meta as any)?.env?.VITE_API_URL) ||
        (typeof window !== 'undefined' && window.location?.hostname?.includes('deltadevelops.com')
          ? 'https://lolc-api.deltadevelops.com/api'
          : 'http://localhost:3001/api');
      const response = await fetch(`${API_BASE}/roles/${roleId}/permissions`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('auth_token')}`
        }
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const result = await response.json();
      return result.data || [];
    } catch (error) {
      console.error('Error getting role permissions:', error);
      return [];
    }
  },
  
  async createRole(data: any, permissions: string[] = []): Promise<ApiResponse<any>> {
    try {
      const API_BASE =
        (typeof import.meta !== 'undefined' && (import.meta as any)?.env?.VITE_API_URL) ||
        (typeof window !== 'undefined' && window.location?.hostname?.includes('deltadevelops.com')
          ? 'https://lolc-api.deltadevelops.com/api'
          : 'http://localhost:3001/api');
      const response = await fetch(`${API_BASE}/roles`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('auth_token')}`
        },
        body: JSON.stringify({
          ...data,
          permissions
        })
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const result = await response.json();
      return { success: true, data: result.data };
    } catch (error) {
      console.error('Error creating role:', error);
      return { success: false, error: 'Failed to create role' };
    }
  },
  
  async updateRole(id: string, data: any, permissions: string[] = []): Promise<ApiResponse<any>> {
    try {
      const API_BASE =
        (typeof import.meta !== 'undefined' && (import.meta as any)?.env?.VITE_API_URL) ||
        (typeof window !== 'undefined' && window.location?.hostname?.includes('deltadevelops.com')
          ? 'https://lolc-api.deltadevelops.com/api'
          : 'http://localhost:3001/api');
      const response = await fetch(`${API_BASE}/roles/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('auth_token')}`
        },
        body: JSON.stringify({
          ...data,
          permissions
        })
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const result = await response.json();
      return { success: true, data: result.data };
    } catch (error) {
      console.error('Error updating role:', error);
      return { success: false, error: 'Failed to update role' };
    }
  },
  
  async deleteRole(id: string): Promise<ApiResponse> {
    try {
      const API_BASE =
        (typeof import.meta !== 'undefined' && (import.meta as any)?.env?.VITE_API_URL) ||
        (typeof window !== 'undefined' && window.location?.hostname?.includes('deltadevelops.com')
          ? 'https://lolc-api.deltadevelops.com/api'
          : 'http://localhost:3001/api');
      const response = await fetch(`${API_BASE}/roles/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('auth_token')}`
        }
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      return { success: true };
    } catch (error) {
      console.error('Error deleting role:', error);
      return { success: false, error: 'Failed to delete role' };
    }
  },
  async assignRole(userId: string, roleId: string): Promise<ApiResponse> {
    try {
      await executeInsert(`
        INSERT INTO user_roles (id, user_id, role_id)
        VALUES (UUID(), ?, ?)
        ON DUPLICATE KEY UPDATE user_id = user_id
      `, [userId, roleId]);
      return { success: true };
    } catch (error) {
      console.error('Error assigning role:', error);
      return { success: false, error: 'Failed to assign role' };
    }
  },
  async removeRole(userId: string, roleId: string): Promise<ApiResponse> {
    try {
      await executeUpdate(`
        DELETE FROM user_roles WHERE user_id = ? AND role_id = ?
      `, [userId, roleId]);
      return { success: true };
    } catch (error) {
      console.error('Error removing role:', error);
      return { success: false, error: 'Failed to remove role' };
    }
  }
};

export const auditService = {
  async log(action: string, userId: string, resourceType?: string, resourceId?: string, details?: any): Promise<void> {
    try {
      await executeInsert(`
        INSERT INTO activity_logs (id, user_id, action, resource_type, resource_id, details, created_at)
        VALUES (UUID(), ?, ?, ?, ?, ?, NOW())
      `, [userId, action, resourceType, resourceId, JSON.stringify(details || {})]);
    } catch (error) {
      console.error('Error logging audit:', error);
    }
  },
  async getLogs(params?: any): Promise<any> {
    try {
      const logs = await executeQuery(`
        SELECT al.*, up.full_name as user_name
        FROM activity_logs al
        LEFT JOIN user_profiles up ON al.user_id = up.id
        ORDER BY al.created_at DESC
        LIMIT 100
      `);
      return { success: true, data: logs || [] };
    } catch (error) {
      console.error('Error getting audit logs:', error);
      return { success: false, error: 'Failed to get audit logs' };
    }
  }
};

export const initService = {
  async initializeSystem(): Promise<ApiResponse> {
    // System is already initialized with migrations
    return { success: true, message: 'System already initialized' };
  }
};

export const rbacUtils = {
  hasPermission(): boolean { return false; },
  hasLevel(): boolean { return false; },
  getEffectivePermissions(): Permission[] { return []; },
  getUserDisplayName(): string { return 'Unknown User'; },
  getUserHighestLevel(): number { return 0; }
};

// Export a combined RBACService for compatibility
export const RBACService = {
  user: userService,
  level: levelService,
  permission: permissionService,
  role: roleService,
  audit: auditService,
  init: initService,
  utils: rbacUtils
};

// Default export for compatibility
export default RBACService;