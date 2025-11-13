import {
  Team,
  Branch,
  Region,
  Zone,
  TeamMember,
  UserProfileWithHierarchy,
  TeamHierarchyView,
  BranchHierarchyView,
  ActivityLogWithHierarchy,
  TeamDashboardData,
  BranchDashboardData,
  ZonalDashboardData,
  HierarchyFilters,
  OrganizationalLevel,
  ApiResponse
} from './hierarchy.types';

// API Base URL Configuration
const getApiBase = (): string => {
  return (typeof import.meta !== 'undefined' && (import.meta as any)?.env?.VITE_API_URL) ||
    (typeof window !== 'undefined' && window.location?.hostname?.includes('deltadevelops.com')
      ? 'https://lolc-api.deltadevelops.com/api'
      : 'http://localhost:3001/api');
};

// Helper function to get auth headers
const getAuthHeaders = () => ({
  'Authorization': `Bearer ${localStorage.getItem('auth_token')}`,
  'Content-Type': 'application/json'
});

export const hierarchyService = {
  // ===== TEAM MANAGEMENT =====
  async getTeams(filters?: HierarchyFilters): Promise<Team[]> {
    try {
      const API_BASE = getApiBase();
      const queryParams = new URLSearchParams();
      
      if (filters) {
        Object.entries(filters).forEach(([key, value]) => {
          if (value) queryParams.append(key, value);
        });
      }
      
      const response = await fetch(`${API_BASE}/hierarchy/teams?${queryParams}`, {
        headers: getAuthHeaders()
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const result = await response.json();
      return result.data || [];
    } catch (error) {
      console.error('Error getting teams:', error);
      return [];
    }
  },

  async getTeamById(teamId: string): Promise<Team | null> {
    try {
      const API_BASE = getApiBase();
      const response = await fetch(`${API_BASE}/hierarchy/teams/${teamId}`, {
        headers: getAuthHeaders()
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const result = await response.json();
      return result.data || null;
    } catch (error) {
      console.error('Error getting team:', error);
      return null;
    }
  },

  async createTeam(teamData: Omit<Team, 'id' | 'created_at' | 'updated_at'>): Promise<ApiResponse<Team>> {
    try {
      const API_BASE = getApiBase();
      const response = await fetch(`${API_BASE}/hierarchy/teams`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(teamData)
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const result = await response.json();
      return { success: true, data: result.data };
    } catch (error) {
      console.error('Error creating team:', error);
      return { success: false, error: 'Failed to create team' };
    }
  },

  async updateTeam(teamId: string, teamData: Partial<Team>): Promise<ApiResponse<Team>> {
    try {
      const API_BASE = getApiBase();
      const response = await fetch(`${API_BASE}/hierarchy/teams/${teamId}`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify(teamData)
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const result = await response.json();
      return { success: true, data: result.data };
    } catch (error) {
      console.error('Error updating team:', error);
      return { success: false, error: 'Failed to update team' };
    }
  },

  async deleteTeam(teamId: string): Promise<ApiResponse> {
    try {
      const API_BASE = getApiBase();
      const response = await fetch(`${API_BASE}/hierarchy/teams/${teamId}`, {
        method: 'DELETE',
        headers: getAuthHeaders()
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      return { success: true };
    } catch (error) {
      console.error('Error deleting team:', error);
      return { success: false, error: 'Failed to delete team' };
    }
  },

  // ===== BRANCH MANAGEMENT =====
  async getBranches(filters?: HierarchyFilters): Promise<Branch[]> {
    try {
      const API_BASE = getApiBase();
      const queryParams = new URLSearchParams();
      
      if (filters) {
        Object.entries(filters).forEach(([key, value]) => {
          if (value) queryParams.append(key, value);
        });
      }
      
      const response = await fetch(`${API_BASE}/hierarchy/branches?${queryParams}`, {
        headers: getAuthHeaders()
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const result = await response.json();
      return result.data || [];
    } catch (error) {
      console.error('Error getting branches:', error);
      return [];
    }
  },

  async createBranch(branchData: Omit<Branch, 'id' | 'created_at' | 'updated_at'>): Promise<ApiResponse<Branch>> {
    try {
      const API_BASE = getApiBase();
      const response = await fetch(`${API_BASE}/hierarchy/branches`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(branchData)
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const result = await response.json();
      return { success: true, data: result.data };
    } catch (error) {
      console.error('Error creating branch:', error);
      return { success: false, error: 'Failed to create branch' };
    }
  },

  async updateBranch(branchId: string, branchData: Partial<Branch>): Promise<ApiResponse<Branch>> {
    try {
      const API_BASE = getApiBase();
      const response = await fetch(`${API_BASE}/hierarchy/branches/${branchId}`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify(branchData)
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const result = await response.json();
      return { success: true, data: result.data };
    } catch (error) {
      console.error('Error updating branch:', error);
      return { success: false, error: 'Failed to update branch' };
    }
  },

  async deleteBranch(branchId: string): Promise<ApiResponse> {
    try {
      const API_BASE = getApiBase();
      const response = await fetch(`${API_BASE}/hierarchy/branches/${branchId}`, {
        method: 'DELETE',
        headers: getAuthHeaders()
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      return { success: true };
    } catch (error) {
      console.error('Error deleting branch:', error);
      return { success: false, error: 'Failed to delete branch' };
    }
  },

  // ===== REGION MANAGEMENT =====
  async getRegions(filters?: HierarchyFilters): Promise<Region[]> {
    try {
      const API_BASE = getApiBase();
      const queryParams = new URLSearchParams();
      
      if (filters) {
        Object.entries(filters).forEach(([key, value]) => {
          if (value) queryParams.append(key, value);
        });
      }
      
      const response = await fetch(`${API_BASE}/hierarchy/regions?${queryParams}`, {
        headers: getAuthHeaders()
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const result = await response.json();
      return result.data || [];
    } catch (error) {
      console.error('Error getting regions:', error);
      return [];
    }
  },

  async createRegion(regionData: Omit<Region, 'id' | 'created_at' | 'updated_at'>): Promise<ApiResponse<Region>> {
    try {
      const API_BASE = getApiBase();
      const response = await fetch(`${API_BASE}/hierarchy/regions`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(regionData)
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const result = await response.json();
      return { success: true, data: result.data };
    } catch (error) {
      console.error('Error creating region:', error);
      return { success: false, error: 'Failed to create region' };
    }
  },

  // ===== ZONE MANAGEMENT =====
  async getZones(filters?: HierarchyFilters): Promise<Zone[]> {
    try {
      const API_BASE = getApiBase();
      const queryParams = new URLSearchParams();
      
      if (filters) {
        Object.entries(filters).forEach(([key, value]) => {
          if (value) queryParams.append(key, value);
        });
      }
      
      const response = await fetch(`${API_BASE}/hierarchy/zones?${queryParams}`, {
        headers: getAuthHeaders()
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const result = await response.json();
      return result.data || [];
    } catch (error) {
      console.error('Error getting zones:', error);
      return [];
    }
  },

  async updateZone(zoneId: string, zoneData: Partial<Zone>): Promise<ApiResponse<Zone>> {
    try {
      const API_BASE = getApiBase();
      const response = await fetch(`${API_BASE}/hierarchy/zones/${zoneId}`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify(zoneData)
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const result = await response.json();
      return { success: true, data: result.data };
    } catch (error) {
      console.error('Error updating zone:', error);
      return { success: false, error: 'Failed to update zone' };
    }
  },

  // ===== TEAM MEMBER MANAGEMENT =====
  async getTeamMembers(teamId: string): Promise<TeamMember[]> {
    try {
      const API_BASE = getApiBase();
      const response = await fetch(`${API_BASE}/hierarchy/teams/${teamId}/members`, {
        headers: getAuthHeaders()
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const result = await response.json();
      return result.data || [];
    } catch (error) {
      console.error('Error getting team members:', error);
      return [];
    }
  },

  async addTeamMember(teamId: string, userId: string, role: 'advisor' | 'arsm' | 'assistant'): Promise<ApiResponse> {
    try {
      const API_BASE = getApiBase();
      const response = await fetch(`${API_BASE}/hierarchy/teams/${teamId}/members`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ user_id: userId, role })
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      return { success: true };
    } catch (error) {
      console.error('Error adding team member:', error);
      return { success: false, error: 'Failed to add team member' };
    }
  },

  async removeTeamMember(teamId: string, userId: string): Promise<ApiResponse> {
    try {
      const API_BASE = getApiBase();
      const response = await fetch(`${API_BASE}/hierarchy/teams/${teamId}/members/${userId}`, {
        method: 'DELETE',
        headers: getAuthHeaders()
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      return { success: true };
    } catch (error) {
      console.error('Error removing team member:', error);
      return { success: false, error: 'Failed to remove team member' };
    }
  },

  // ===== HIERARCHY VIEWS =====
  async getTeamHierarchy(filters?: HierarchyFilters): Promise<TeamHierarchyView[]> {
    try {
      const API_BASE = getApiBase();
      const queryParams = new URLSearchParams();
      
      if (filters) {
        Object.entries(filters).forEach(([key, value]) => {
          if (value) queryParams.append(key, value);
        });
      }
      
      const response = await fetch(`${API_BASE}/hierarchy/views/teams?${queryParams}`, {
        headers: getAuthHeaders()
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const result = await response.json();
      return result.data || [];
    } catch (error) {
      console.error('Error getting team hierarchy:', error);
      return [];
    }
  },

  async getBranchHierarchy(filters?: HierarchyFilters): Promise<BranchHierarchyView[]> {
    try {
      const API_BASE = getApiBase();
      const queryParams = new URLSearchParams();
      
      if (filters) {
        Object.entries(filters).forEach(([key, value]) => {
          if (value) queryParams.append(key, value);
        });
      }
      
      const response = await fetch(`${API_BASE}/hierarchy/views/branches?${queryParams}`, {
        headers: getAuthHeaders()
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const result = await response.json();
      return result.data || [];
    } catch (error) {
      console.error('Error getting branch hierarchy:', error);
      return [];
    }
  },

  // ===== DASHBOARD DATA =====
  async getTeamDashboard(teamId: string): Promise<TeamDashboardData | null> {
    try {
      const API_BASE = getApiBase();
      const response = await fetch(`${API_BASE}/hierarchy/dashboard/team/${teamId}`, {
        headers: getAuthHeaders()
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const result = await response.json();
      return result.data || null;
    } catch (error) {
      console.error('Error getting team dashboard:', error);
      return null;
    }
  },

  async getBranchDashboard(branchId: string): Promise<BranchDashboardData | null> {
    try {
      const API_BASE = getApiBase();
      const response = await fetch(`${API_BASE}/hierarchy/dashboard/branch/${branchId}`, {
        headers: getAuthHeaders()
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const result = await response.json();
      return result.data || null;
    } catch (error) {
      console.error('Error getting branch dashboard:', error);
      return null;
    }
  },

  async getZonalDashboard(zoneId: string): Promise<ZonalDashboardData | null> {
    try {
      const API_BASE = getApiBase();
      const response = await fetch(`${API_BASE}/hierarchy/dashboard/zone/${zoneId}`, {
        headers: getAuthHeaders()
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const result = await response.json();
      return result.data || null;
    } catch (error) {
      console.error('Error getting zonal dashboard:', error);
      return null;
    }
  },

  // ===== USER HIERARCHY MANAGEMENT =====
  async getUsersWithHierarchy(filters?: HierarchyFilters): Promise<UserProfileWithHierarchy[]> {
    try {
      const API_BASE = getApiBase();
      const queryParams = new URLSearchParams();
      
      if (filters) {
        Object.entries(filters).forEach(([key, value]) => {
          if (value) queryParams.append(key, value);
        });
      }
      
      const response = await fetch(`${API_BASE}/hierarchy/users?${queryParams}`, {
        headers: getAuthHeaders()
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const result = await response.json();
      return result.data || [];
    } catch (error) {
      console.error('Error getting users with hierarchy:', error);
      return [];
    }
  },

  async updateUserHierarchy(
    userId: string, 
    hierarchyData: {
      organizational_level?: OrganizationalLevel;
      team_id?: string;
      branch_id?: string;
      region_id?: string;
      zone_id?: string;
      reports_to?: string;
    }
  ): Promise<ApiResponse> {
    try {
      const API_BASE = getApiBase();
      const response = await fetch(`${API_BASE}/hierarchy/users/${userId}`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify(hierarchyData)
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      return { success: true };
    } catch (error) {
      console.error('Error updating user hierarchy:', error);
      return { success: false, error: 'Failed to update user hierarchy' };
    }
  },

  // ===== ACTIVITY MANAGEMENT WITH HIERARCHY =====
  async getActivitiesWithHierarchy(filters?: HierarchyFilters): Promise<ActivityLogWithHierarchy[]> {
    try {
      const API_BASE = getApiBase();
      const queryParams = new URLSearchParams();
      
      if (filters) {
        Object.entries(filters).forEach(([key, value]) => {
          if (value) queryParams.append(key, value);
        });
      }
      
      const response = await fetch(`${API_BASE}/hierarchy/activities?${queryParams}`, {
        headers: getAuthHeaders()
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const result = await response.json();
      return result.data || [];
    } catch (error) {
      console.error('Error getting activities with hierarchy:', error);
      return [];
    }
  },

  async approveActivity(activityId: string, notes?: string): Promise<ApiResponse> {
    try {
      const API_BASE = getApiBase();
      const response = await fetch(`${API_BASE}/hierarchy/activities/${activityId}/approve`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ notes })
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      return { success: true };
    } catch (error) {
      console.error('Error approving activity:', error);
      return { success: false, error: 'Failed to approve activity' };
    }
  },

  async rejectActivity(activityId: string, reason: string): Promise<ApiResponse> {
    try {
      const API_BASE = getApiBase();
      const response = await fetch(`${API_BASE}/hierarchy/activities/${activityId}/reject`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ reason })
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      return { success: true };
    } catch (error) {
      console.error('Error rejecting activity:', error);
      return { success: false, error: 'Failed to reject activity' };
    }
  },

  // ===== UTILITY FUNCTIONS =====
  async getSubordinates(userId: string): Promise<UserProfileWithHierarchy[]> {
    try {
      const API_BASE = getApiBase();
      const response = await fetch(`${API_BASE}/hierarchy/users/${userId}/subordinates`, {
        headers: getAuthHeaders()
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const result = await response.json();
      return result.data || [];
    } catch (error) {
      console.error('Error getting subordinates:', error);
      return [];
    }
  },

  async getHierarchyPath(userId: string): Promise<UserProfileWithHierarchy[]> {
    try {
      const API_BASE = getApiBase();
      const response = await fetch(`${API_BASE}/hierarchy/users/${userId}/path`, {
        headers: getAuthHeaders()
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const result = await response.json();
      return result.data || [];
    } catch (error) {
      console.error('Error getting hierarchy path:', error);
      return [];
    }
  },

  // ===== TEAM MANAGEMENT =====
  async createTeam(teamData: any): Promise<any> {
    try {
      const API_BASE = getApiBase();
      const response = await fetch(`${API_BASE}/hierarchy/teams`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('auth_token')}`
        },
        body: JSON.stringify(teamData)
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      return response.json();
    } catch (error) {
      console.error('Error creating team:', error);
      throw error;
    }
  },

  async updateTeam(id: string, teamData: any): Promise<any> {
    try {
      const API_BASE = getApiBase();
      const response = await fetch(`${API_BASE}/hierarchy/teams/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('auth_token')}`
        },
        body: JSON.stringify(teamData)
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      return response.json();
    } catch (error) {
      console.error('Error updating team:', error);
      throw error;
    }
  },

  async deleteTeam(id: string): Promise<void> {
    try {
      const API_BASE = getApiBase();
      const response = await fetch(`${API_BASE}/hierarchy/teams/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('auth_token')}`
        }
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
    } catch (error) {
      console.error('Error deleting team:', error);
      throw error;
    }
  },

  // ===== TEAM MEMBER MANAGEMENT =====
  async addTeamMember(teamId: string, userId: string, role: string): Promise<any> {
    try {
      const API_BASE = getApiBase();
      const response = await fetch(`${API_BASE}/hierarchy/teams/${teamId}/members`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('auth_token')}`
        },
        body: JSON.stringify({ user_id: userId, role })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      return response.json();
    } catch (error) {
      console.error('Error adding team member:', error);
      throw error;
    }
  },

  async removeTeamMember(teamId: string, userId: string): Promise<void> {
    try {
      const API_BASE = getApiBase();
      const response = await fetch(`${API_BASE}/hierarchy/teams/${teamId}/members/${userId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('auth_token')}`
        }
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
    } catch (error) {
      console.error('Error removing team member:', error);
      throw error;
    }
  },

  async assignTeamLeader(teamId: string, userId: string): Promise<any> {
    try {
      const API_BASE = getApiBase();
      const response = await fetch(`${API_BASE}/hierarchy/teams/${teamId}/leader`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('auth_token')}`
        },
        body: JSON.stringify({ leader_id: userId })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      return response.json();
    } catch (error) {
      console.error('Error assigning team leader:', error);
      throw error;
    }
  }
};

export default hierarchyService;
