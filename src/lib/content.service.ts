import type { Database } from './database.types';
import { activityService } from './activity.service';
import { executeQuery, executeQuerySingle, executeUpdate, executeInsert } from './mysql';

// API base URL
const API_BASE_URL =
  (typeof import.meta !== 'undefined' && (import.meta as any)?.env?.VITE_API_URL) ||
  (typeof window !== 'undefined' && window.location?.hostname?.includes('deltadevelops.com')
    ? 'https://lolc-api.deltadevelops.com/api'
    : 'http://localhost:3001/api');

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

// Type aliases for convenience
type ContentCategoryRow = Database['public']['Tables']['content_categories']['Row'];
type ContentCategoryInsert = Database['public']['Tables']['content_categories']['Insert'];
type ContentItemRow = Database['public']['Tables']['content_items']['Row'];
type ContentItemInsert = Database['public']['Tables']['content_items']['Insert'];

export interface ContentCategory extends ContentCategoryRow {}

export interface ContentItem extends ContentItemRow {
  // Joined fields
  category?: ContentCategory;
  zone?: Zone;
  view_count?: number;
  user_viewed?: boolean;
  creator_name?: string;
  creator_email?: string;
}

export interface Zone {
  id: string;
  name: string;
  description?: string;
  created_at: string;
  updated_at: string;
}

export interface CreateContentData {
  title: string;
  description?: string;
  content_text?: string;
  content_url?: string;
  type: ContentItem['type'];
  category_id?: string;
  zone_id?: string; // Keep for backward compatibility
  zone_ids?: string[]; // New field for multiple zones
  required_level: number;
  featured?: boolean;
  status?: ContentItem['status'];
  tags?: string[];
  estimated_read_time?: number;
  file_size?: number;
  mime_type?: string;
}

export interface ContentFilters {
  type?: ContentItem['type'];
  category_id?: string;
  featured?: boolean;
  status?: ContentItem['status'];
  required_level_max?: number;
  search?: string;
  tags?: string[];
  date_from?: string; // Date filter from
  date_to?: string;   // Date filter to
}

export interface ContentStats {
  total: number;
  accessible: number;
  featured: number;
  by_type: Record<string, number>;
  by_category: Record<string, number>;
}

export interface ContentType {
  value: string;
  label: string;
  description?: string;
  icon?: string;
}

class ContentService {
  // Categories
  async getCategories(): Promise<ContentCategory[]> {
    try {
      const response = await apiRequest('/content/categories');
      return response.data || [];
    } catch (error) {
      console.error('Error fetching categories:', error);
      return [];
    }
  }

  async createCategory(name: string, description?: string): Promise<ContentCategory> {
    const categoryId = await executeInsert(`
      INSERT INTO content_categories (id, name, description)
      VALUES (UUID(), ?, ?)
    `, [name, description]);

    const category = await executeQuerySingle(`
      SELECT * FROM content_categories WHERE id = ?
    `, [categoryId]);

    if (!category) throw new Error('Failed to create category');
    return category;
  }

  async updateCategory(id: string, name: string, description?: string): Promise<ContentCategory> {
    await executeUpdate(`
      UPDATE content_categories
      SET name = ?, description = ?, updated_at = NOW()
      WHERE id = ?
    `, [name, description, id]);

    const category = await executeQuerySingle(`
      SELECT * FROM content_categories WHERE id = ?
    `, [id]);

    if (!category) throw new Error('Category not found');
    return category;
  }

  async deleteCategory(id: string): Promise<void> {
    await executeUpdate(`
      DELETE FROM content_categories WHERE id = ?
    `, [id]);
  }

  // Content Types Management (placeholder for future implementation)
  async getContentTypes(): Promise<ContentType[]> {
    // Always return hardcoded types for now since the frontend doesn't need to manage them
    return [
      { value: 'document', label: 'Document', description: 'Text documents, PDFs, etc.' },
      { value: 'video', label: 'Video', description: 'Video content and tutorials' },
      { value: 'article', label: 'Article', description: 'Written articles and blog posts' },
      { value: 'report', label: 'Report', description: 'Reports and analytics' },
      { value: 'image', label: 'Image', description: 'Images and graphics' },
      { value: 'link', label: 'Link', description: 'External links and resources' },
      { value: 'other', label: 'Other', description: 'Other types of content' },
    ];
  }

  // Content Items
  async getContent(filters: ContentFilters = {}, userLevel?: number, showBlacklisted: boolean = false, userId?: string): Promise<ContentItem[]> {
    try {
      const queryParams = new URLSearchParams();
      
      // Add filters as query parameters
      if (filters.type) queryParams.set('type', filters.type);
      if (filters.category_id) queryParams.set('category_id', filters.category_id);
      if (filters.featured !== undefined) queryParams.set('featured', filters.featured.toString());
      if (filters.status) queryParams.set('status', filters.status);
      if (filters.search) queryParams.set('search', filters.search);
      if (filters.date_from) queryParams.set('date_from', filters.date_from);
      if (filters.date_to) queryParams.set('date_to', filters.date_to);
      if (userLevel !== undefined) queryParams.set('user_level', userLevel.toString());
      if (showBlacklisted) queryParams.set('show_blacklisted', 'true');
      if (userId) queryParams.set('user_id', userId); // Add user_id for zone filtering
      
      const response = await apiRequest(`/content?${queryParams.toString()}`);
      // Backend returns array directly, not wrapped in data property
      return Array.isArray(response) ? response : [];
    } catch (error) {
      console.error('Error fetching content:', error);
      return [];
    }
  }

  // Get content specific to user's zones
  async getUserContent(filters: ContentFilters = {}, userLevel?: number, userId?: string, showBlacklisted: boolean = false): Promise<ContentItem[]> {
    return this.getContent(filters, userLevel, showBlacklisted, userId);
  }

  async getContentById(id: string): Promise<ContentItem | null> {
    const content = await executeQuerySingle(`
      SELECT c.*,
             cc.name as category_name, cc.description as category_description
      FROM content_items c
      LEFT JOIN content_categories cc ON c.category_id = cc.id
      WHERE c.id = ?
    `, [id]);

    if (!content) return null;

    return {
      id: content.id,
      title: content.title,
      description: content.description,
      content_text: content.content_text,
      content_url: content.content_url,
      type: content.type,
      category_id: content.category_id,
      zone_id: content.zone_id,
      category: content.category_id ? {
        id: content.category_id,
        name: content.category_name,
        description: content.category_description,
        created_at: content.created_at,
        updated_at: content.updated_at
      } : undefined,
      required_level: content.required_level,
      featured: content.featured,
      status: content.status,
      tags: content.tags ? JSON.parse(content.tags) : [],
      estimated_read_time: content.estimated_read_time,
      file_size: content.file_size,
      mime_type: content.mime_type,
      file_data: content.file_data,
      file_name: content.file_name,
      file_type: content.file_type,
      blacklisted: content.blacklisted || false,
      blacklisted_by: content.blacklisted_by,
      blacklisted_at: content.blacklisted_at,
      blacklist_reason: content.blacklist_reason,
      created_by: content.created_by,
      updated_by: content.updated_by,
      created_at: content.created_at,
      updated_at: content.updated_at,
      view_count: 0
    };
  }

  async createContent(contentData: CreateContentData, file?: File, userId?: string): Promise<ContentItem> {
    try {
      const formData = new FormData();

      // Add text fields
      formData.append('title', contentData.title);
      formData.append('description', contentData.description || '');
      formData.append('type', contentData.type);
      formData.append('content_text', contentData.content_text || '');
      formData.append('content_url', contentData.content_url || '');
      formData.append('required_level', contentData.required_level.toString());
      formData.append('featured', contentData.featured ? '1' : '0');
      formData.append('status', contentData.status || 'published');
      formData.append('tags', JSON.stringify(contentData.tags || []));

      if (contentData.category_id) {
        formData.append('category_id', contentData.category_id);
      }

      // Handle zone assignments
      if (contentData.zone_id) {
        formData.append('zone_id', contentData.zone_id);
      }

      if (contentData.zone_ids && contentData.zone_ids.length > 0) {
        formData.append('zone_ids', JSON.stringify(contentData.zone_ids));
      }

      if (contentData.estimated_read_time) {
        formData.append('estimated_read_time', contentData.estimated_read_time.toString());
      }

      if (userId) {
        formData.append('created_by', userId);
      }

      // Add file if provided
      if (file) {
        formData.append('file', file);
      }
      
      const token = getAuthToken();
      
      const response = await fetch(`${API_BASE_URL}/content`, {
        method: 'POST',
        headers: {
          ...(token && { Authorization: `Bearer ${token}` }),
        },
        body: formData,
      });

      if (!response.ok) {
        const errorText = await response.text();
        let errorMessage = 'Failed to create content';
        try {
          const errorJson = JSON.parse(errorText);
          errorMessage = errorJson.error || errorMessage;
        } catch {
          errorMessage = errorText || errorMessage;
        }
        throw new Error(errorMessage);
      }

      const result = await response.json();
      
      // Log content creation activity
      if (userId) {
        try {
          // Temporarily disabled activity logging to prevent RBAC errors
          // TODO: Fix user role assignment before re-enabling
          /*
          await activityService.createActivity({
            category: 'management' as any, // Using 'management' category for content activities
            sub_task: 'content_creation',
            title: `Created content: ${contentData.title}`,
            description: `Created new content item of type ${contentData.type}`,
            notes: `Content ID: ${result.id}, Required Level: ${contentData.required_level}`
          }, userId);
          */
        } catch (error) {
          console.warn('Failed to log content creation activity:', error);
        }
      }

      return result;
    } catch (error) {
      console.error('Error creating content:', error);
      throw error;
    }
  }

  async updateContent(id: string, updates: Partial<CreateContentData>): Promise<ContentItem> {
    // Build update query dynamically
    const updateFields: string[] = [];
    const params: any[] = [];

    if (updates.title !== undefined) {
      updateFields.push('title = ?');
      params.push(updates.title);
    }
    if (updates.description !== undefined) {
      updateFields.push('description = ?');
      params.push(updates.description);
    }
    if (updates.content_text !== undefined) {
      updateFields.push('content_text = ?');
      params.push(updates.content_text);
    }
    if (updates.type !== undefined) {
      updateFields.push('type = ?');
      params.push(updates.type);
    }
    if (updates.category_id !== undefined) {
      updateFields.push('category_id = ?');
      params.push(updates.category_id);
    }
    if (updates.zone_id !== undefined) {
      updateFields.push('zone_id = ?');
      params.push(updates.zone_id);
    }
    if (updates.required_level !== undefined) {
      updateFields.push('required_level = ?');
      params.push(updates.required_level);
    }
    if (updates.featured !== undefined) {
      updateFields.push('featured = ?');
      params.push(updates.featured);
    }
    if (updates.status !== undefined) {
      updateFields.push('status = ?');
      params.push(updates.status);
    }
    if (updates.tags !== undefined) {
      updateFields.push('tags = ?');
      params.push(JSON.stringify(updates.tags));
    }

    if (updateFields.length > 0) {
      updateFields.push('updated_at = NOW()');
      await executeUpdate(`
        UPDATE content_items SET ${updateFields.join(', ')} WHERE id = ?
      `, [...params, id]);
    }

    // Get updated content
    const content = await executeQuerySingle(`
      SELECT c.*, cc.name as category_name
      FROM content_items c
      LEFT JOIN content_categories cc ON c.category_id = cc.id
      WHERE c.id = ?
    `, [id]);

    if (!content) throw new Error('Content not found');

    return {
      id: content.id,
      title: content.title,
      description: content.description,
      content_text: content.content_text,
      content_url: content.content_url,
      type: content.type,
      category_id: content.category_id,
      zone_id: content.zone_id,
      category: content.category_id ? {
        id: content.category_id,
        name: content.category_name,
        description: null,
        created_at: content.created_at,
        updated_at: content.updated_at
      } : undefined,
      required_level: content.required_level,
      featured: content.featured,
      status: content.status,
      tags: content.tags ? JSON.parse(content.tags) : [],
      estimated_read_time: content.estimated_read_time,
      file_size: content.file_size,
      mime_type: content.mime_type,
      file_data: content.file_data,
      file_name: content.file_name,
      file_type: content.file_type,
      blacklisted: content.blacklisted || false,
      blacklisted_by: content.blacklisted_by,
      blacklisted_at: content.blacklisted_at,
      blacklist_reason: content.blacklist_reason,
      created_by: content.created_by,
      updated_by: content.updated_by,
      created_at: content.created_at,
      updated_at: content.updated_at,
      view_count: 0
    };
  }

  async deleteContent(id: string): Promise<void> {
    try {
      const response = await apiRequest(`/content/${id}`, {
        method: 'DELETE'
      });

      if (!response.success) {
        throw new Error(response.error || 'Failed to delete content');
      }
    } catch (error) {
      console.error('Error deleting content:', error);
      throw error;
    }
  }

  // Content Views
  async recordView(contentId: string): Promise<void> {
    // For now, just log - would need user ID from auth context
    // In a real implementation, this would insert/update view records
  }

  async getContentStats(userLevel: number): Promise<ContentStats> {
    try {
      const response = await apiRequest(`/content/stats?user_level=${userLevel}`);
      // Backend returns stats directly, not wrapped in data property
      return response || {
        total: 0,
        accessible: 0,
        featured: 0,
        by_type: {},
        by_category: {}
      };
    } catch (error) {
      console.error('Error fetching content stats:', error);
      return {
        total: 0,
        accessible: 0,
        featured: 0,
        by_type: {},
        by_category: {}
      };
    }
  }

  // Check if user can manage content
  async canManageContent(): Promise<boolean> {
    // For now, return true for super admin, false otherwise
    // In a real implementation, this would check user permissions from database
    return false; // Placeholder - would need user ID and permission checking
  }

  // Blacklist content (for upper-level users)
  async blacklistContent(contentId: string, userId: string, reason?: string): Promise<void> {
    // Check if user has permission to blacklist content
    const userLevel = await this.getUserLevel(userId);
    if (userLevel < 8) { // Assuming level 8+ can blacklist content
      throw new Error('Insufficient permissions to blacklist content');
    }

    // Get content details for logging
    const content = await executeQuerySingle(`
      SELECT title, created_by FROM content_items WHERE id = ?
    `, [contentId]);

    if (!content) {
      throw new Error('Content not found');
    }

    // Update content blacklist status
    await executeUpdate(`
      UPDATE content_items 
      SET blacklisted = TRUE, blacklisted_by = ?, blacklisted_at = NOW(), blacklist_reason = ?, updated_at = NOW()
      WHERE id = ?
    `, [userId, reason || null, contentId]);

    // Log blacklisting activity
    try {
      await activityService.createActivity({
        category: 'management' as any,
        sub_task: 'content_blacklist',
        title: `Blacklisted content: ${content.title}`,
        description: `Content has been blacklisted by upper-level user`,
        notes: `Content ID: ${contentId}, Reason: ${reason || 'No reason provided'}`
      }, userId);
    } catch (error) {
      console.warn('Failed to log content blacklisting activity:', error);
    }
  }

  // Unblacklist content (restore)
  async unblacklistContent(contentId: string, userId: string): Promise<void> {
    // Check if user has permission to unblacklist content
    const userLevel = await this.getUserLevel(userId);
    if (userLevel < 8) {
      throw new Error('Insufficient permissions to unblacklist content');
    }

    // Get content details for logging
    const content = await executeQuerySingle(`
      SELECT title FROM content_items WHERE id = ?
    `, [contentId]);

    if (!content) {
      throw new Error('Content not found');
    }

    // Update content blacklist status back to normal
    await executeUpdate(`
      UPDATE content_items 
      SET blacklisted = FALSE, blacklisted_by = NULL, blacklisted_at = NULL, blacklist_reason = NULL, updated_at = NOW()
      WHERE id = ?
    `, [contentId]);

    // Log unblacklisting activity
    try {
      await activityService.createActivity({
        category: 'management' as any,
        sub_task: 'content_unblacklist',
        title: `Restored content: ${content.title}`,
        description: `Content has been restored by upper-level user`,
        notes: `Content ID: ${contentId}`
      }, userId);
    } catch (error) {
      console.warn('Failed to log content restoration activity:', error);
    }
  }

  // Get user level helper method
  private async getUserLevel(userId: string): Promise<number> {
    try {
      const user = await executeQuerySingle(`
        SELECT rl.level_number
        FROM user_profiles up
        LEFT JOIN user_roles ur ON up.id = ur.user_id
        LEFT JOIN roles r ON ur.role_id = r.id
        LEFT JOIN role_levels rl ON r.level_id = rl.id
        WHERE up.id = ?
        ORDER BY rl.level_number DESC
        LIMIT 1
      `, [userId]);

      return user?.level_number || 0;
    } catch (error) {
      console.error('Error getting user level:', error);
      return 0;
    }
  }
}

export const contentService = new ContentService();