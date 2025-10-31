/**
 * Create Activity Form Component - Complete Version
 */

import React, { useState, useEffect } from 'react';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Input } from '../ui/Input';
import { useNotifications } from '../../contexts/NotificationContext';
import { zoneService, Zone } from '../../lib/zone.service';

interface ActivityCategoryData {
  id: string;
  name: string;
  description: string;
}

interface SubTaskData {
  id: string;
  category_id: string;
  name: string;
  description: string;
}

export interface CreateActivityFormProps {
  userId: string;
  userRole: string;
  onActivityCreated?: () => void;
  onSuccess?: () => void;
  onCancel?: () => void;
}


export const CreateActivityForm: React.FC<CreateActivityFormProps> = ({
  userId,
  userRole,
  onActivityCreated,
  onSuccess,
  onCancel
}) => {
  const { showSuccess, showError } = useNotifications();
  const [loading, setLoading] = useState(false);
  const [zonesLoading, setZonesLoading] = useState(true);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [userZones, setUserZones] = useState<Zone[]>([]);
  const [categories, setCategories] = useState<ActivityCategoryData[]>([]);
  const [subTasks, setSubTasks] = useState<SubTaskData[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    category: '',
    sub_task: '',
    title: '',
    description: '',
    notes: '',
    requires_approval: false,
    zone_id: '',
    zone_ids: [] as string[]
  });

  // Get available sub-tasks for selected category
  const availableSubTasks = subTasks.filter(st => st.category_id === formData.category);

  // Load zones on component mount
  useEffect(() => {
    if (userId) {
      loadUserZones();
      loadCategories();
    } else {
      setZonesLoading(false);
      setCategoriesLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    if (formData.category) {
      loadSubTasks(formData.category);
    } else {
      setSubTasks([]);
    }
  }, [formData.category]);

  const loadUserZones = async () => {
    try {
      setZonesLoading(true);
      setError(null);
      const zonesData = await zoneService.getUserOwnZones(userId);
      setUserZones(zonesData || []);
    } catch (error) {
      console.error('Error loading user zones:', error);
      setError('Failed to load zones. You can still create activities without zones.');
      setUserZones([]);
    } finally {
      setZonesLoading(false);
    }
  };

  const loadCategories = async () => {
    try {
      setCategoriesLoading(true);
      const API_BASE =
        (typeof import.meta !== 'undefined' && (import.meta as any)?.env?.VITE_API_URL) ||
        (typeof window !== 'undefined' && window.location?.hostname?.includes('deltadevelops.com')
          ? 'https://lolc-api.deltadevelops.com/api'
          : 'http://localhost:3001/api');
      const response = await fetch(`${API_BASE}/activity-categories`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('auth_token')}`
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        setCategories(data.data || []);
      } else {
        console.error('Failed to load categories');
        setCategories([]);
      }
    } catch (error) {
      console.error('Error loading categories:', error);
      setCategories([]);
    } finally {
      setCategoriesLoading(false);
    }
  };

  const loadSubTasks = async (categoryId: string) => {
    try {
      const API_BASE =
        (typeof import.meta !== 'undefined' && (import.meta as any)?.env?.VITE_API_URL) ||
        (typeof window !== 'undefined' && window.location?.hostname?.includes('deltadevelops.com')
          ? 'https://lolc-api.deltadevelops.com/api'
          : 'http://localhost:3001/api');
      const response = await fetch(`${API_BASE}/activity-subtasks/category/${categoryId}`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('auth_token')}`
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        setSubTasks(data.data || []);
      } else {
        console.error('Failed to load sub-tasks');
        setSubTasks([]);
      }
    } catch (error) {
      console.error('Error loading sub-tasks:', error);
      setSubTasks([]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!userId) {
      showError('User not authenticated');
      return;
    }

    if (!formData.category || !formData.sub_task || !formData.title) {
      showError('Please fill in all required fields');
      return;
    }

    setLoading(true);

    try {
      // Make API call to backend
      const API_BASE =
        (typeof import.meta !== 'undefined' && (import.meta as any)?.env?.VITE_API_URL) ||
        (typeof window !== 'undefined' && window.location?.hostname?.includes('deltadevelops.com')
          ? 'https://lolc-api.deltadevelops.com/api'
          : 'http://localhost:3001/api');
      const response = await fetch(`${API_BASE}/activities`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('auth_token')}`
        },
        body: JSON.stringify({
          category: formData.category,
          sub_task: formData.sub_task,
          title: formData.title,
          description: formData.description || undefined,
          notes: formData.notes || undefined,
          requires_approval: formData.requires_approval,
          zone_id: formData.zone_id || undefined,
          zone_ids: formData.zone_ids.length > 0 ? formData.zone_ids : undefined
        })
      });

      if (!response.ok) {
        throw new Error('Failed to create activity');
      }

      const result = await response.json();

      if (result.success) {
        showSuccess(
          formData.requires_approval
            ? 'Activity created and submitted for approval!'
            : 'Activity created successfully!'
        );
        
        // Call callbacks
        onSuccess?.();
        onActivityCreated?.();
        
        // Reset form
        setFormData({
          category: '',
          sub_task: '',
          title: '',
          description: '',
          notes: '',
          requires_approval: false,
          zone_id: '',
          zone_ids: []
        });
      } else {
        showError(`Error: ${result.error || 'Failed to create activity'}`);
      }
    } catch (error) {
      console.error('Failed to create activity:', error);
      showError('Failed to create activity. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleCategoryChange = (category: string) => {
    setFormData({
      ...formData,
      category: category,
      sub_task: '' // Reset sub-task when category changes
    });
  };

  // Early return if no user id
  if (!userId) {
    return (
      <Card>
        <div className="p-4 text-center">
          <p className="text-red-600">Please log in to create activities.</p>
        </div>
      </Card>
    );
  }

  return (
    <Card className="max-h-[80vh] overflow-y-auto">
      <form onSubmit={handleSubmit} className="space-y-2 p-4">
        <h2 className="text-xl font-bold mb-3">Create New Activity</h2>

        {/* Error Message */}
        {error && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-md p-3 mb-4">
            <p className="text-sm text-yellow-800">{error}</p>
          </div>
        )}

        {/* Category Selection */}
        <div>
          <label className="block text-sm font-medium mb-1">
            Category *
          </label>
          <select
            value={formData.category}
            onChange={(e) => handleCategoryChange(e.target.value)}
            className="w-full border rounded p-2"
            required
            disabled={categoriesLoading}
          >
            <option value="">{categoriesLoading ? 'Loading categories...' : 'Select Category'}</option>
            {categories.map(cat => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
          {!categoriesLoading && categories.length === 0 && (
            <p className="text-sm text-red-600 mt-1">
              No categories available. Please contact an administrator.
            </p>
          )}
        </div>

        {/* Sub-task Selection */}
        <div>
          <label className="block text-sm font-medium mb-1">
            Sub-task *
          </label>
          <select
            value={formData.sub_task}
            onChange={(e) => setFormData({ ...formData, sub_task: e.target.value })}
            className="w-full border rounded p-2"
            required
            disabled={!formData.category}
          >
            <option value="">{formData.category ? 'Select Sub-task' : 'Select a category first'}</option>
            {availableSubTasks.map(task => (
              <option key={task.id} value={task.name}>
                {task.name}
              </option>
            ))}
          </select>
          {formData.category && availableSubTasks.length === 0 && (
            <p className="text-sm text-yellow-600 mt-1">
              No sub-tasks available for this category.
            </p>
          )}
        </div>

        {/* Title */}
        <div>
          <label className="block text-sm font-medium mb-1">
            Title *
          </label>
          <Input
            type="text"
            value={formData.title}
            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            placeholder="Brief title for this activity"
            required
          />
        </div>

        {/* Description */}
        <div>
          <label className="block text-sm font-medium mb-1">
            Description
          </label>
          <textarea
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            className="w-full border rounded p-2 min-h-[60px]"
            placeholder="Detailed description of the activity..."
          />
        </div>

        {/* Notes */}
        <div>
          <label className="block text-sm font-medium mb-1">
            Notes (Optional)
          </label>
          <textarea
            value={formData.notes}
            onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
            className="w-full border rounded p-2 min-h-[40px]"
            placeholder="Additional notes or observations..."
          />
        </div>

        {/* Zone Selection */}
        <div>
          <label className="block text-sm font-medium mb-2">
            Zones {userZones.length > 1 && "(Select multiple zones)"}
          </label>
          <div className="border border-gray-300 rounded-md p-2 max-h-24 overflow-y-auto bg-white">
            {zonesLoading ? (
              <p className="text-sm text-gray-600">
                Loading zones...
              </p>
            ) : userZones.length === 0 ? (
              <p className="text-sm text-gray-500">
                No zones assigned to you. Activities can be created without zones.
              </p>
            ) : (
              <div className="space-y-2">
                {userZones.map((zone) => (
                  <label key={zone.id} className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.zone_ids?.includes(zone.id) || false}
                      onChange={(e) => {
                        const currentZones = formData.zone_ids || [];
                        let newZones;
                        if (e.target.checked) {
                          newZones = [...currentZones, zone.id];
                        } else {
                          newZones = currentZones.filter(id => id !== zone.id);
                        }
                        setFormData(prev => ({ 
                          ...prev, 
                          zone_ids: newZones,
                          zone_id: newZones[0] || '' // Keep first zone for backward compatibility
                        }));
                      }}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                    <div>
                      <div className="font-medium text-gray-900">
                        {zone.name}
                      </div>
                      <div className="text-sm text-gray-500">
                        {zone.description}
                      </div>
                    </div>
                  </label>
                ))}
              </div>
            )}
          </div>
          {formData.zone_ids.length > 0 && (
            <p className="text-sm text-gray-600 mt-1">
              Selected {formData.zone_ids.length} zone(s)
            </p>
          )}
        </div>

        {/* Approval Requirement */}
        <div className="bg-blue-50 border border-blue-200 rounded p-3">
          <label className="flex items-start gap-2">
            <input
              type="checkbox"
              checked={formData.requires_approval}
              onChange={(e) => setFormData({ ...formData, requires_approval: e.target.checked })}
              className="mt-1"
            />
            <div>
              <span className="font-medium text-sm">Requires Approval</span>
              <p className="text-xs text-gray-600 mt-1">
                {formData.requires_approval ? (
                  "✓ Will be submitted for manager approval"
                ) : (
                  "Will be submitted directly without approval"
                )}
              </p>
            </div>
          </label>
        </div>

        {/* Activity Type Info - Compact */}
        <div className="bg-gray-50 rounded p-2 text-xs">
          <p className="font-medium mb-1">Quick Guide:</p>
          <p className="text-gray-600">
            <strong>Require approval:</strong> Recruitment, large deals, financial activities. 
            <strong>No approval:</strong> Routine calls, follow-ups, daily tasks.
          </p>
        </div>

        {/* Form Actions */}
        <div className="flex gap-2 justify-end pt-2">
          {onCancel && (
            <Button type="button" onClick={onCancel} variant="secondary">
              Cancel
            </Button>
          )}
          <Button type="submit" disabled={loading}>
            {loading ? 'Creating...' : 'Create Activity'}
          </Button>
        </div>
      </form>
    </Card>
  );
};
