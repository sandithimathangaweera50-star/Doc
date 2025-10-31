// Browser-compatible MySQL service that makes API calls to backend
const API_BASE_URL =
  (typeof import.meta !== 'undefined' && (import.meta as any)?.env?.VITE_API_URL) ||
  (typeof window !== 'undefined' && window.location?.hostname?.includes('deltadevelops.com')
    ? 'https://lolc-api.deltadevelops.com/api'
    : 'http://localhost:3001/api');

export interface QueryResult<T = any> {
  data: T[];
  total?: number;
}

export interface SingleResult<T = any> {
  data: T | null;
}

export interface InsertResult {
  insertId: string;
  affectedRows: number;
}

export interface UpdateResult {
  affectedRows: number;
  changedRows: number;
}

// Get auth token from localStorage
function getAuthToken(): string | null {
  return localStorage.getItem('auth_token');
}

// Make authenticated API request
async function apiRequest(endpoint: string, options: RequestInit = {}): Promise<any> {
  const token = getAuthToken();
  
  const config: RequestInit = {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
      ...options.headers,
    },
  };

  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, config);
    
    if (!response.ok) {
      throw new Error(`API request failed: ${response.status} ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error('API request error:', error);
    throw error;
  }
}

// Browser-compatible query functions
export async function executeQuery<T = any>(
  sql: string,
  params: any[] = []
): Promise<T[]> {
  // Handle activity logs queries
  if (sql.includes('FROM activity_logs')) {
    try {
      // Parse query parameters for filtering
      const queryParams = new URLSearchParams();
      
      // Extract pagination info if present
      if (sql.includes('LIMIT') && sql.includes('OFFSET')) {
        const limitMatch = sql.match(/LIMIT\s+(\d+)\s+OFFSET\s+(\d+)/i);
        if (limitMatch) {
          queryParams.set('per_page', limitMatch[1]);
          queryParams.set('page', Math.floor(parseInt(limitMatch[2]) / parseInt(limitMatch[1])) + 1 + '');
        }
      } else if (sql.includes('LIMIT')) {
        const limitMatch = sql.match(/LIMIT\s+(\d+)/i);
        if (limitMatch) {
          queryParams.set('per_page', limitMatch[1]);
          queryParams.set('page', '1');
        }
      }
      
      // Extract search/filter parameters based on SQL conditions
      if (sql.includes('al.category =') && params.length > 0) {
        const categoryIndex = sql.indexOf('al.category =');
        if (categoryIndex > -1) {
          // Find parameter index for category
          const beforeCategory = sql.substring(0, categoryIndex);
          const paramCount = (beforeCategory.match(/\?/g) || []).length;
          if (params[paramCount]) {
            queryParams.set('category', params[paramCount]);
          }
        }
      }
      
      if (sql.includes('al.status =') && params.length > 0) {
        const statusIndex = sql.indexOf('al.status =');
        if (statusIndex > -1) {
          const beforeStatus = sql.substring(0, statusIndex);
          const paramCount = (beforeStatus.match(/\?/g) || []).length;
          if (params[paramCount]) {
            queryParams.set('status', params[paramCount]);
          }
        }
      }
      
      // Check for COUNT query
      if (sql.includes('COUNT(*)')) {
        const response = await apiRequest(`/activities?${queryParams.toString()}`);
        if (response.success && response.data) {
          return [{ total: response.data.total || 0 }] as T[];
        }
        return [{ total: 0 }] as T[];
      }
      
      // Regular activity query
      const response = await apiRequest(`/activities?${queryParams.toString()}`);
      if (response.success && response.data) {
        if (response.data.activities) {
          return response.data.activities as T[];
        }
        return response.data as T[];
      }
      return [];
    } catch (error) {
      console.error('Error fetching activities:', error);
      return [];
    }
  }
  
  // For now, handle specific common queries
  if (sql.includes('SELECT * FROM role_levels') || sql.includes('FROM role_levels')) {
    const response = await apiRequest('/role-levels');
    return response.data || [];
  }
  
  // Handle role queries - improved to handle complex role queries with JOINs
  if (sql.includes('FROM roles') || sql.includes('SELECT r.*') || sql.includes('roles r') || sql.includes('SELECT * FROM roles')) {
    const response = await apiRequest('/roles');
    return response.data || [];
  }
  
  // Handle permission queries
  if (sql.includes('SELECT * FROM permissions') || sql.includes('FROM permissions')) {
    const response = await apiRequest('/permissions');
    return response.data || [];
  }
  
  // Handle role permissions queries
  if (sql.includes('role_permissions') && sql.includes('permissions')) {
    // Extract role ID if present in params
    if (params.length > 0) {
      const roleId = params[0];
      const response = await apiRequest(`/roles/${roleId}/permissions`);
      return response.data || [];
    }
    // Return empty if no role ID
    return [];
  }
  
  if (sql.includes('SELECT * FROM content_categories') || sql.includes('FROM content_categories')) {
    const response = await apiRequest('/content/categories');
    return response.data || [];
  }
  
  
  if (sql.includes('FROM content_items')) {
    const response = await apiRequest('/content');
    return response.data || [];
  }
  
  if (sql.includes('FROM user_profiles') || sql.includes('FROM users')) {
    const response = await apiRequest('/users');
    return response.data || [];
  }
  
  // Default fallback
  return [];
}

export async function executeQuerySingle<T = any>(
  sql: string,
  params: any[] = []
): Promise<T | null> {
  const results = await executeQuery<T>(sql, params);
  return results.length > 0 ? results[0] : null;
}

export async function executeInsert(
  sql: string,
  params: any[] = []
): Promise<InsertResult> {
  // Handle role level creation
  if (sql.includes('INSERT INTO role_levels')) {
    const [level_number, name, description] = params;
    const response = await apiRequest('/role-levels', {
      method: 'POST',
      body: JSON.stringify({ level_number, name, description })
    });
    return {
      insertId: response.data?.id || 'new-id',
      affectedRows: 1
    };
  }
  
  // Handle role creation
  if (sql.includes('INSERT INTO roles')) {
    const [name, description, level_id] = params;
    const response = await apiRequest('/roles', {
      method: 'POST',
      body: JSON.stringify({ name, description, level_id })
    });
    return {
      insertId: response.data?.id || 'new-id',
      affectedRows: 1
    };
  }
  
  // Handle content category creation
  if (sql.includes('INSERT INTO content_categories')) {
    const [name, description] = params;
    const response = await apiRequest('/content/categories', {
      method: 'POST',
      body: JSON.stringify({ name, description })
    });
    return {
      insertId: response.data?.id || 'new-id',
      affectedRows: 1
    };
  }
  
  return {
    insertId: 'mock-id-' + Date.now(),
    affectedRows: 1
  };
}

export async function executeUpdate(
  sql: string,
  params: any[] = []
): Promise<UpdateResult> {
  // Handle content category updates
  if (sql.includes('UPDATE content_categories')) {
    const [name, description, id] = params;
    const response = await apiRequest(`/content/categories/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ name, description })
    });
    return {
      affectedRows: 1,
      changedRows: 1
    };
  }
  
  // Handle role level updates
  if (sql.includes('UPDATE role_levels')) {
    // Check if level_number is in the SQL query
    if (sql.includes('level_number')) {
      const [level_number, name, description, id] = params;
      const response = await apiRequest(`/role-levels/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ level_number, name, description })
      });
    } else {
      // Only name and description are being updated
      const [name, description, id] = params;
      const response = await apiRequest(`/role-levels/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ name, description })
      });
    }
    return {
      affectedRows: 1,
      changedRows: 1
    };
  }
  
  // Handle role updates
  if (sql.includes('UPDATE roles')) {
    const [name, description, level_id, id] = params;
    const response = await apiRequest(`/roles/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ name, description, level_id })
    });
    return {
      affectedRows: 1,
      changedRows: 1
    };
  }
  
  // Handle DELETE operations (they come through executeUpdate)
  if (sql.includes('DELETE FROM content_categories')) {
    const [id] = params;
    const response = await apiRequest(`/content/categories/${id}`, {
      method: 'DELETE'
    });
    return {
      affectedRows: 1,
      changedRows: 0
    };
  }

  // Handle DELETE from role_levels
  if (sql.includes('DELETE FROM role_levels')) {
    const [id] = params;
    const response = await apiRequest(`/role-levels/${id}`, {
      method: 'DELETE'
    });
    return {
      affectedRows: 1,
      changedRows: 0
    };
  }
  
  return {
    affectedRows: 1,
    changedRows: 1
  };
}

// Connection status
export function isConnected(): boolean {
  return true;
}

// Health check
export async function healthCheck(): Promise<boolean> {
  try {
    await apiRequest('/health');
    return true;
  } catch (error) {
    return false;
  }
}

// Test connection function
export async function testConnection(): Promise<boolean> {
  return await healthCheck();
}

export default {
  executeQuery,
  executeQuerySingle,
  executeInsert,
  executeUpdate,
  isConnected,
  healthCheck,
  testConnection
};