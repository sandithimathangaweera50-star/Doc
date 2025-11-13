/**
 * Activity Logging Page - Main interface for users to log their daily activities
 */

import React, { useState, useEffect } from 'react';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Select } from '../components/ui/Select';
import { Badge } from '../components/ui/Badge';
import { LoadingSpinner, Alert } from '../components/ui/Alerts';
import { useAuth } from '../contexts/AuthContext';
import { useConfirmation } from '../contexts/ConfirmationContext';
import { useNotifications } from '../contexts/NotificationContext';
import { activityService } from '../lib/activity.service';
import {
  ActivityLog,
  CreateActivityLog,
  ActivityCategory,
  ActivityStatus,
  ACTIVITY_WORKFLOWS,
  ACTIVITY_CATEGORY_LABELS,
  STATUS_LABELS,
  UserRole
} from '../lib/activity.types';
import { useFormValidation } from '../hooks/useErrorHandling';
import { FormValidator, validationRules } from '../lib/validation';
import { Plus, Clock, CheckCircle, XCircle, Eye, Edit, Trash2 } from 'lucide-react';

// Activity form validator
const activityValidator = new FormValidator()
  .addField('category', [validationRules.required('Category is required')])
  .addField('sub_task', [validationRules.required('Sub-task is required')])
  .addField('title', [
    validationRules.required('Title is required'),
    validationRules.minLength(5, 'Title must be at least 5 characters'),
    validationRules.maxLength(200, 'Title must be less than 200 characters')
  ])
  .addField('description', [
    validationRules.maxLength(1000, 'Description must be less than 1000 characters')
  ]);

interface ActivityLoggingProps {
  isMobile?: boolean;
}

export const ActivityLogging: React.FC<ActivityLoggingProps> = ({ isMobile = false }) => {
  const { user, userDetails } = useAuth();
  const { confirm } = useConfirmation();
  const { showSuccess, showError } = useNotifications();
  const [activities, setActivities] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingActivity, setEditingActivity] = useState<ActivityLog | null>(null);
  const [deletingActivityId, setDeletingActivityId] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<ActivityCategory | ''>('');
  const [availableSubTasks, setAvailableSubTasks] = useState<string[]>([]);

  const {
    formData,
    errors,
    isSubmitting,
    updateField,
    submitForm,
    reset,
    getFieldProps
  } = useFormValidation<CreateActivityLog>({
    category: '' as ActivityCategory,
    sub_task: '',
    title: '',
    description: '',
    notes: ''
  }, activityValidator);

  // Get user role and available workflows
  const userRole = userDetails?.roles?.[0]?.role?.name as UserRole;
  const availableWorkflows = userRole ? ACTIVITY_WORKFLOWS[userRole] : {};

  useEffect(() => {
    loadActivities();
  }, []);

  useEffect(() => {
    if (formData.category) {
      const subTasks = availableWorkflows[formData.category] || [];
      setAvailableSubTasks(subTasks);
      
      // Reset sub_task if it's not valid for the new category
      if (formData.sub_task && !subTasks.includes(formData.sub_task)) {
        updateField('sub_task', '');
      }
    } else {
      setAvailableSubTasks([]);
    }
  }, [formData.category, availableWorkflows]);

  const loadActivities = async () => {
    if (!user) return;

    try {
      setLoading(true);
      const response = await activityService.getActivities({}, 1, 50, user.id);
      if (response.success && response.data) {
        setActivities(response.data.activities);
      }
    } catch (error) {
      console.error('Failed to load activities:', error);
    } finally {
      setLoading(false);
    }
  };

  const checkSriLankaTimeRestriction = () => {
    // Get current time in Sri Lanka timezone (UTC+5:30)
    const now = new Date();
    const sriLankaTime = new Date(now.getTime() + (5.5 * 60 * 60 * 1000)); // UTC + 5:30
    const hours = sriLankaTime.getUTCHours();
    
    // Check if current time is between 6 AM (6) and 9 PM (21) Sri Lanka time
    if (hours < 6 || hours >= 21) {
      const currentTimeStr = sriLankaTime.toLocaleTimeString('en-US', {
        timeZone: 'Asia/Colombo',
        hour12: true,
        hour: '2-digit',
        minute: '2-digit'
      });
      
      throw new Error(
        `Activity creation is only allowed between 6:00 AM and 9:00 PM Sri Lanka time. ` +
        `Current Sri Lanka time: ${currentTimeStr}. Please try again during allowed hours.`
      );
    }
  };

  const handleSubmit = async () => {
    if (!user) return;

    await submitForm(async (data) => {
      // Check Sri Lanka time restriction for new activities
      if (!editingActivity) {
        checkSriLankaTimeRestriction();
      }

      const response = editingActivity
        ? await activityService.updateActivity(editingActivity.id, data, user.id)
        : await activityService.createActivity(data, user.id);

      if (!response.success) {
        throw new Error(response.error || 'Failed to save activity');
      }

      return response.data;
    }, {
      onSuccess: () => {
        setShowForm(false);
        setEditingActivity(null);
        reset();
        loadActivities();
      },
      resetOnSuccess: false
    });
  };

  const handleEdit = (activity: ActivityLog) => {
    setEditingActivity(activity);
    updateField('category', activity.category);
    updateField('sub_task', activity.sub_task);
    updateField('title', activity.title);
    updateField('description', activity.description || '');
    updateField('notes', activity.notes || '');
    setShowForm(true);
  };

  const handleDelete = async (activity: ActivityLog) => {
    if (!user) return;

    const confirmed = await confirm({
      title: 'Delete Activity',
      message: `Are you sure you want to delete "${activity.title}"? This action cannot be undone.`,
      variant: 'danger',
      confirmText: 'Delete',
      cancelText: 'Cancel'
    });

    if (!confirmed) {
      return;
    }

    try {
      setDeletingActivityId(activity.id);

      const API_BASE =
        (typeof import.meta !== 'undefined' && (import.meta as any)?.env?.VITE_API_URL) ||
        (typeof window !== 'undefined' && window.location?.hostname?.includes('deltadevelops.com')
          ? 'https://lolc-api.deltadevelops.com/api'
          : 'http://localhost:3001/api');

      const response = await fetch(`${API_BASE}/activities/${activity.id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('auth_token')}`
        }
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to delete activity');
      }

      // Remove from local state
      setActivities(prev => prev.filter(a => a.id !== activity.id));
      showSuccess('Activity deleted successfully');
    } catch (error: any) {
      console.error('Failed to delete activity:', error);
      showError(error.message || 'Failed to delete activity. Please try again.');
    } finally {
      setDeletingActivityId(null);
    }
  };

  const handleCancel = () => {
    setShowForm(false);
    setEditingActivity(null);
    reset();
  };

  const getStatusBadgeVariant = (status: ActivityStatus) => {
    switch (status) {
      case ActivityStatus.APPROVED:
        return 'success';
      case ActivityStatus.REJECTED:
        return 'danger';
      case ActivityStatus.PENDING:
        return 'warning';
      default:
        return 'default';
    }
  };

  const getStatusIcon = (status: ActivityStatus) => {
    switch (status) {
      case ActivityStatus.APPROVED:
        return <CheckCircle className="w-4 h-4" />;
      case ActivityStatus.REJECTED:
        return <XCircle className="w-4 h-4" />;
      case ActivityStatus.PENDING:
        return <Clock className="w-4 h-4" />;
      default:
        return <Eye className="w-4 h-4" />;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (!userRole || !Object.keys(availableWorkflows).length) {
    return (
      <Alert
        type="warning"
        title="No Activities Available"
        message="Your role doesn't have any activity workflows configured. Please contact your administrator."
      />
    );
  }

  return (
    <div className={`space-y-6 ${isMobile ? 'p-4' : ''}`}>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className={`font-bold text-gray-900 ${isMobile ? 'text-xl' : 'text-2xl'}`}>
            Activity Logging
          </h1>
          <p className="text-gray-600 mt-1">
            Log and track your daily activities
          </p>
        </div>
        <Button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-2"
          disabled={showForm}
        >
          <Plus className="w-4 h-4" />
          New Activity
        </Button>
      </div>

      {/* Activity Form */}
      {showForm && (
        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold">
              {editingActivity ? 'Edit Activity' : 'New Activity'}
            </h2>
            <Button variant="outline" onClick={handleCancel}>
              Cancel
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Category Selection */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Category
              </label>
              <Select
                value={formData.category}
                onChange={(value) => updateField('category', value as ActivityCategory)}
                error={errors.category}
              >
                <option value="">Select category...</option>
                {Object.keys(availableWorkflows).map((category) => (
                  <option key={category} value={category}>
                    {ACTIVITY_CATEGORY_LABELS[category as ActivityCategory]}
                  </option>
                ))}
              </Select>
            </div>

            {/* Sub-task Selection */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Sub-task
              </label>
              <Select
                value={formData.sub_task}
                onChange={(value) => updateField('sub_task', value)}
                disabled={!formData.category}
                error={errors.sub_task}
              >
                <option value="">Select sub-task...</option>
                {availableSubTasks.map((subTask) => (
                  <option key={subTask} value={subTask}>
                    {subTask}
                  </option>
                ))}
              </Select>
            </div>

            {/* Title */}
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Title
              </label>
              <Input
                {...getFieldProps('title')}
                placeholder="Enter activity title..."
              />
            </div>

            {/* Description */}
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Description (Optional)
              </label>
              <textarea
                value={formData.description}
                onChange={(e) => updateField('description', e.target.value)}
                placeholder="Enter activity description..."
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
              {errors.description && (
                <p className="text-red-600 text-sm mt-1">{errors.description}</p>
              )}
            </div>

            {/* Notes */}
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Notes (Optional)
              </label>
              <textarea
                value={formData.notes}
                onChange={(e) => updateField('notes', e.target.value)}
                placeholder="Add any additional notes..."
                rows={2}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 mt-6">
            <Button variant="outline" onClick={handleCancel} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button onClick={handleSubmit} disabled={isSubmitting}>
              {isSubmitting ? <LoadingSpinner size="sm" /> : null}
              {editingActivity ? 'Update Activity' : 'Create Activity'}
            </Button>
          </div>
        </Card>
      )}

      {/* Activities List */}
      <div className="space-y-4">
        <h2 className="text-lg font-semibold text-gray-900">Recent Activities</h2>
        
        {activities.length === 0 ? (
          <Card className="p-8 text-center">
            <div className="text-gray-500">
              <Clock className="w-12 h-12 mx-auto mb-4 text-gray-300" />
              <h3 className="text-lg font-medium mb-2">No activities yet</h3>
              <p>Start by creating your first activity using the button above.</p>
            </div>
          </Card>
        ) : (
          <div className="grid gap-4">
            {activities.map((activity) => (
              <Card key={activity.id} className="p-4">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="font-medium text-gray-900">{activity.title}</h3>
                      <Badge variant={getStatusBadgeVariant(activity.status)}>
                        <div className="flex items-center gap-1">
                          {getStatusIcon(activity.status)}
                          {STATUS_LABELS[activity.status]}
                        </div>
                      </Badge>
                    </div>
                    
                    <div className="flex items-center gap-4 text-sm text-gray-600 mb-2">
                      <span className="font-medium">
                        {ACTIVITY_CATEGORY_LABELS[activity.category]}
                      </span>
                      <span>•</span>
                      <span>{activity.sub_task}</span>
                      <span>•</span>
                      <span>{new Date(activity.created_at).toLocaleDateString()}</span>
                    </div>

                    {activity.description && (
                      <p className="text-gray-700 text-sm mb-2">{activity.description}</p>
                    )}

                    {activity.notes && (
                      <p className="text-gray-600 text-sm mb-2">
                        <span className="font-medium">Notes:</span> {activity.notes}
                      </p>
                    )}

                    {activity.rejection_reason && (
                      <div className="bg-red-50 border border-red-200 rounded-md p-2 mt-2">
                        <p className="text-red-800 text-sm">
                          <span className="font-medium">Rejection reason:</span> {activity.rejection_reason}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2">
                    {(activity.status === ActivityStatus.DRAFT || activity.status === ActivityStatus.PENDING) && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleEdit(activity)}
                        className="flex items-center gap-1"
                      >
                        <Edit className="w-3 h-3" />
                        Edit
                      </Button>
                    )}
                    {/* Only show delete button if user is the creator */}
                    {user && activity.user_id === user.id && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDelete(activity)}
                        disabled={deletingActivityId === activity.id}
                        className="flex items-center gap-1 text-red-600 hover:text-red-700 hover:bg-red-50"
                      >
                        {deletingActivityId === activity.id ? (
                          <LoadingSpinner size="sm" />
                        ) : (
                          <Trash2 className="w-3 h-3" />
                        )}
                        {deletingActivityId === activity.id ? 'Deleting...' : 'Delete'}
                      </Button>
                    )}
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};