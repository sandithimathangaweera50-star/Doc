import type { Database } from './database.types';

// Type aliases for convenience
type ZoneRow = Database['public']['Tables']['zones']['Row'];

export interface Zone extends ZoneRow {}

export interface UserZone {
  id: string;
  user_id: string;
  zone_id: string;
  assigned_at: string;
  zone?: Zone;
}

export interface UserWithZones {
  id: string;
  email: string;
  full_name: string | null;
  zones: Zone[];
}

const API_BASE =
  (typeof import.meta !== 'undefined' && (import.meta as any)?.env?.VITE_API_URL) ||
  (typeof window !== 'undefined' && window.location?.hostname?.includes('deltadevelops.com')
    ? 'https://lolc-api.deltadevelops.com/api'
    : 'http://localhost:3001/api');

const getAuthHeaders = () => ({
  'Authorization': `Bearer ${localStorage.getItem('auth_token')}`,
  'Content-Type': 'application/json'
});

class ZoneService {
  // Zone CRUD operations
  async getZones(): Promise<Zone[]> {
    const response = await fetch(`${API_BASE}/zones`, {
      headers: getAuthHeaders()
    });
    
    if (!response.ok) {
      throw new Error('Failed to fetch zones');
    }
    
    const result = await response.json();
    return result.data || [];
  }

  async getZoneById(id: string): Promise<Zone | null> {
    const zones = await this.getZones();
    return zones.find(zone => zone.id === id) || null;
  }

  async createZone(name: string, description?: string): Promise<Zone> {
    const response = await fetch(`${API_BASE}/zones`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ name, description })
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(error || 'Failed to create zone');
    }

    const result = await response.json();
    return result.data;
  }

  async updateZone(id: string, name: string, description?: string): Promise<Zone> {
    const response = await fetch(`${API_BASE}/zones/${id}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify({ name, description })
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(error || 'Failed to update zone');
    }

    const result = await response.json();
    return result.data;
  }

  async deleteZone(id: string): Promise<void> {
    const response = await fetch(`${API_BASE}/zones/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(error || 'Failed to delete zone');
    }
  }

  // User-Zone assignment operations
  async getUserZones(userId: string): Promise<UserZone[]> {
    const response = await fetch(`${API_BASE}/users/${userId}/zones`, {
      headers: getAuthHeaders()
    });

    if (!response.ok) {
      throw new Error('Failed to fetch user zones');
    }

    const result = await response.json();
    return result.data || [];
  }

  async assignUserToZone(userId: string, zoneId: string): Promise<UserZone> {
    // Get current zones for user
    const currentZones = await this.getUserZones(userId);
    const currentZoneIds = currentZones.map(uz => uz.zone_id);
    
    // Add new zone if not already assigned
    if (!currentZoneIds.includes(zoneId)) {
      currentZoneIds.push(zoneId);
    }

    await this.assignUserToZones(userId, currentZoneIds);
    
    // Return the new assignment (mock response for interface compatibility)
    return {
      id: `new_${Date.now()}`,
      user_id: userId,
      zone_id: zoneId,
      assigned_at: new Date().toISOString()
    };
  }

  async removeUserFromZone(userId: string, zoneId: string): Promise<void> {
    // Get current zones for user
    const currentZones = await this.getUserZones(userId);
    const currentZoneIds = currentZones.map(uz => uz.zone_id).filter(id => id !== zoneId);

    await this.assignUserToZones(userId, currentZoneIds);
  }

  async assignUserToZones(userId: string, zoneIds: string[]): Promise<void> {
    const response = await fetch(`${API_BASE}/users/${userId}/zones`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ zoneIds })
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(error || 'Failed to update user zones');
    }
  }

  async getUsersWithZones(): Promise<UserWithZones[]> {
    const response = await fetch(`${API_BASE}/users-with-zones`, {
      headers: getAuthHeaders()
    });

    if (!response.ok) {
      throw new Error('Failed to fetch users with zones');
    }

    const result = await response.json();
    return result.data || [];
  }

  async getZoneUsers(zoneId: string): Promise<UserWithZones[]> {
    const usersWithZones = await this.getUsersWithZones();
    return usersWithZones.filter(user => 
      user.zones.some(zone => zone.id === zoneId)
    );
  }

  // Check if user has access to zone
  async userHasZoneAccess(userId: string, zoneId: string): Promise<boolean> {
    try {
      const userZones = await this.getUserZones(userId);
      return userZones.some(uz => uz.zone_id === zoneId);
    } catch (error) {
      console.error('Error checking zone access:', error);
      return false;
    }
  }

  // Get user's zone IDs
  async getUserZoneIds(userId: string): Promise<string[]> {
    try {
      const userZones = await this.getUserZones(userId);
      return userZones.map(uz => uz.zone_id);
    } catch (error) {
      console.error('Error getting user zone IDs:', error);
      return [];
    }
  }

  // Get user's own zones (only zones assigned to user)
  async getUserOwnZones(userId: string): Promise<Zone[]> {
    try {
      const response = await fetch(`${API_BASE}/users/${userId}/zones`, {
        headers: getAuthHeaders()
      });

      if (!response.ok) {
        throw new Error('Failed to fetch user zones');
      }

      const result = await response.json();
      return result.data?.map((uz: any) => ({
        id: uz.zone_id,
        name: uz.name,
        description: uz.description,
        created_at: uz.created_at,
        updated_at: uz.updated_at
      })) || [];
    } catch (error) {
      console.error('Error getting user zones:', error);
      return [];
    }
  }
}

export const zoneService = new ZoneService();