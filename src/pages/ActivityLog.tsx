/**
 * Activity Log Page - Comprehensive view of all activities with filtering and pagination
 */

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Select } from '../components/ui/Select';
import { Badge } from '../components/ui/Badge';
import { LoadingSpinner, Alert } from '../components/ui/Alerts';
import { Modal } from '../components/ui/Modal';
import { useAuth } from '../contexts/AuthContext';
import { useConfirmation } from '../contexts/ConfirmationContext';
import { useNotifications } from '../contexts/NotificationContext';
import { activityService } from '../lib/activity.service.enhanced';
import type {
  ActivityFilter,
  PaginatedActivities
} from '../lib/activity.types';
import {
  ActivityStatus,
  ActivityCategory,
  ACTIVITY_CATEGORY_LABELS,
  STATUS_LABELS
} from '../lib/activity.types';
import { CheckCircle, XCircle, ArrowUpCircle, Clock, Eye, Filter, Search, Plus, Settings, User, Trash2, Edit, Building2, Users } from 'lucide-react';
import { ActivityApprovalPanel, CreateActivityForm } from '../components/activities';

interface ActivityLogProps {
  isMobile?: boolean;
}

const ActivityLogComponent: React.FC<ActivityLogProps> = ({ isMobile = false }) => {
  const { user } = useAuth();
  const { confirm } = useConfirmation();
  const { showSuccess, showError } = useNotifications();
  const [activities, setActivities] = useState<PaginatedActivities | null>(null);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<ActivityFilter>({});
  const [showFilters, setShowFilters] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [perPage] = useState(20);
  const [error, setError] = useState<string | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [showApprovalPanel, setShowApprovalPanel] = useState(false);
  const [activeTab, setActiveTab] = useState<'activities' | 'my-activities' | 'approvals' | 'create'>('activities');
  const [myActivities, setMyActivities] = useState<any>(null);
  const [deletingActivityId, setDeletingActivityId] = useState<string | null>(null);
  const [deleteConfirmActivity, setDeleteConfirmActivity] = useState<any | null>(null);

  // Memoize filters to prevent unnecessary re-renders
  const memoizedFilters = useMemo(() => filters, [
    filters.status,
    filters.category,
    filters.date_from,
    filters.date_to,
    filters.user_id
  ]);

  const loadActivities = useCallback(async () => {
    if (!user) return;

    try {
      setLoading(true);
      setError(null);
      
      // Use hierarchy service to get activities with team context
      const API_BASE = window.location.hostname.includes('deltadevelops.com') 
        ? 'https://lolc-api.deltadevelops.com/api' 
        : 'http://localhost:3001/api';
        
      const response = await fetch(`${API_BASE}/hierarchy/activities`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('auth_token')}`
        }
      });
      
      if (response.ok) {
        const result = await response.json();
        const activitiesData = result.data || result || [];
        
        // Format for the existing component structure
        const formattedData = {
          activities: activitiesData,
          total: activitiesData.length,
          page: currentPage,
          per_page: perPage,
          total_pages: Math.ceil(activitiesData.length / perPage)
        };
        
        setActivities(formattedData);
      } else {
        setError('Failed to load activities');
      }
    } catch (error) {
      console.error('Failed to load activities:', error);
      setError('Failed to load activities');
    } finally {
      setLoading(false);
    }
  }, [user, memoizedFilters, currentPage, perPage]);

  const loadMyActivities = useCallback(async () => {
    if (!user) return;

    try {
      setLoading(true);
      setError(null);
      
      // Use hierarchy service to get user's activities
      const API_BASE = window.location.hostname.includes('deltadevelops.com') 
        ? 'https://lolc-api.deltadevelops.com/api' 
        : 'http://localhost:3001/api';
        
      const response = await fetch(`${API_BASE}/hierarchy/activities?user_id=${user.id}`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('auth_token')}`
        }
      });
      
      if (response.ok) {
        const result = await response.json();
        const activitiesData = result.data || result || [];
        
        // Show only activities created by the current user
        const myCreatedActivities = {
          activities: activitiesData.filter(activity => activity.user_id === user.id),
          total: activitiesData.filter(activity => activity.user_id === user.id).length,
          page: currentPage,
          per_page: perPage,
          total_pages: Math.ceil(activitiesData.filter(activity => activity.user_id === user.id).length / perPage)
        };
        
        setMyActivities(myCreatedActivities);
      } else {
        setError('Failed to load my activities');
      }
    } catch (error) {
      console.error('Failed to load my activities:', error);
      setError('Failed to load my activities');
    } finally {
      setLoading(false);
    }
  }, [user, memoizedFilters, currentPage, perPage]);

  useEffect(() => {
    if (activeTab === 'my-activities') {
      loadMyActivities();
    } else {
      loadActivities();
    }
  }, [loadActivities, loadMyActivities, activeTab]);

  const handleFilterChange = (key: keyof ActivityFilter, value: string) => {
    setFilters(prev => ({
      ...prev,
      [key]: value || undefined
    }));
    setCurrentPage(1); // Reset to first page when filters change
  };

  const clearFilters = () => {
    setFilters({});
    setCurrentPage(1);
  };

  const handleDeleteClick = (activity: any) => {
    setDeleteConfirmActivity(activity);
  };

  const handleDeleteCancel = () => {
    setDeleteConfirmActivity(null);
  };

  const handleDeleteConfirm = async () => {
    if (!user || !deleteConfirmActivity) return;

    try {
      setDeletingActivityId(deleteConfirmActivity.id);

      const API_BASE =
        (typeof import.meta !== 'undefined' && (import.meta as any)?.env?.VITE_API_URL) ||
        (typeof window !== 'undefined' && window.location?.hostname?.includes('deltadevelops.com')
          ? 'https://lolc-api.deltadevelops.com/api'
          : 'http://localhost:3001/api');

      const response = await fetch(`${API_BASE}/activities/${deleteConfirmActivity.id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('auth_token')}`
        }
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to delete activity');
      }

      // Reload activities
      if (activeTab === 'my-activities') {
        loadMyActivities();
      } else {
        loadActivities();
      }
      
      setDeleteConfirmActivity(null);
      showSuccess('Activity deleted successfully');
    } catch (error: any) {
      console.error('Failed to delete activity:', error);
      showError(error.message || 'Failed to delete activity. Please try again.');
    } finally {
      setDeletingActivityId(null);
    }
  };

  const getStatusBadgeVariant = (status: ActivityStatus) => {
    switch (status) {
      case ActivityStatus.APPROVED:
        return 'success';
      case ActivityStatus.REJECTED:
        return 'danger';
      case ActivityStatus.PENDING:
      case ActivityStatus.PENDING_APPROVAL:
        return 'warning';
      case ActivityStatus.SUBMITTED:
        return 'info';
      case ActivityStatus.ESCALATED:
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
      case ActivityStatus.PENDING_APPROVAL:
        return <Clock className="w-4 h-4" />;
      case ActivityStatus.SUBMITTED:
        return <Eye className="w-4 h-4" />;
      case ActivityStatus.ESCALATED:
        return <Settings className="w-4 h-4" />;
      default:
        return <Eye className="w-4 h-4" />;
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading && !activities) {
    return (
      <div className="flex items-center justify-center p-8">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-8">
        <div className="bg-red-50 border border-red-200 rounded-md p-4">
          <div className="flex">
            <XCircle className="h-5 w-5 text-red-400" />
            <div className="ml-3">
              <h3 className="text-sm font-medium text-red-800">Error loading activities</h3>
              <div className="mt-2 text-sm text-red-700">
                <p>{error}</p>
              </div>
              <div className="mt-4">
                <Button
                  onClick={() => loadActivities()}
                  variant="outline"
                  className="text-red-800 border-red-300 hover:bg-red-50"
                >
                  Try Again
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`space-y-4 sm:space-y-6 ${isMobile ? 'p-3 sm:p-4' : ''}`}>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4">
        <div className="flex-1 min-w-0">
          <h1 className={`font-bold text-gray-900 ${isMobile ? 'text-lg sm:text-xl' : 'text-2xl'}`}>
            Activity Manager
          </h1>
          <p className="text-gray-600 mt-1 text-sm sm:text-base">
            Manage activities, approvals, and create new activities
          </p>
        </div>
        <div className="flex gap-2 flex-shrink-0">
          <Button
            variant="outline"
            onClick={() => setShowFilters(!showFilters)}
            className="flex items-center gap-2 text-xs sm:text-sm"
            size="sm"
          >
            <Filter className="w-3 h-3 sm:w-4 sm:h-4" />
            <span className="hidden xs:inline">Filters</span>
            <span className="xs:hidden">Filter</span>
          </Button>
        </div>
      </div>

      {/* Activity Manager Tabs */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-1 sm:space-x-8 overflow-x-auto scrollbar-hide pb-px">
          <button
            onClick={() => setActiveTab('activities')}
            className={`py-2 px-3 sm:px-1 border-b-2 font-medium text-xs sm:text-sm whitespace-nowrap flex-shrink-0 transition-colors duration-200 ${
              activeTab === 'activities'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            <Eye className="w-3 h-3 sm:w-4 sm:h-4 inline mr-1 sm:mr-2" />
            <span className="hidden xs:inline">View Activities</span>
            <span className="xs:hidden">Activities</span>
          </button>
          <button
            onClick={() => setActiveTab('my-activities')}
            className={`py-2 px-3 sm:px-1 border-b-2 font-medium text-xs sm:text-sm whitespace-nowrap flex-shrink-0 transition-colors duration-200 ${
              activeTab === 'my-activities'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            <User className="w-3 h-3 sm:w-4 sm:h-4 inline mr-1 sm:mr-2" />
            <span className="hidden xs:inline">My Activities</span>
            <span className="xs:hidden">My</span>
          </button>
          <button
            onClick={() => setActiveTab('approvals')}
            className={`py-2 px-3 sm:px-1 border-b-2 font-medium text-xs sm:text-sm whitespace-nowrap flex-shrink-0 transition-colors duration-200 ${
              activeTab === 'approvals'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            <Settings className="w-3 h-3 sm:w-4 sm:h-4 inline mr-1 sm:mr-2" />
            <span className="hidden xs:inline">Approvals</span>
            <span className="xs:hidden">Approvals</span>
          </button>
          <button
            onClick={() => setActiveTab('create')}
            className={`py-2 px-3 sm:px-1 border-b-2 font-medium text-xs sm:text-sm whitespace-nowrap flex-shrink-0 transition-colors duration-200 ${
              activeTab === 'create'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            <Plus className="w-3 h-3 sm:w-4 sm:h-4 inline mr-1 sm:mr-2" />
            <span className="hidden xs:inline">Create Activity</span>
            <span className="xs:hidden">Create</span>
          </button>
        </nav>
      </div>

      {/* Tab Content */}
      {activeTab === 'activities' && (
        <>
          {/* Filters */}
          {showFilters && (
        <Card className="p-4">
          <div className={`grid gap-4 ${isMobile ? 'grid-cols-1' : 'grid-cols-2 md:grid-cols-4'}`}>
            {/* Status Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Status
              </label>
              <Select
                value={filters.status || ''}
                onChange={(e) => handleFilterChange('status', e.target.value)}
                options={[
                  { value: '', label: 'All Statuses' },
                  ...Object.values(ActivityStatus).map((status) => ({
                    value: status,
                    label: STATUS_LABELS[status]
                  }))
                ]}
              />
            </div>

            {/* Category Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Category
              </label>
              <Select
                value={filters.category || ''}
                onChange={(e) => handleFilterChange('category', e.target.value)}
                options={[
                  { value: '', label: 'All Categories' },
                  ...Object.values(ActivityCategory).map((category) => ({
                    value: category,
                    label: ACTIVITY_CATEGORY_LABELS[category]
                  }))
                ]}
              />
            </div>

            {/* Date From */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                From Date
              </label>
              <Input
                type="date"
                value={filters.date_from || ''}
                onChange={(e) => handleFilterChange('date_from', e.target.value)}
              />
            </div>

            {/* Date To */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                To Date
              </label>
              <Input
                type="date"
                value={filters.date_to || ''}
                onChange={(e) => handleFilterChange('date_to', e.target.value)}
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 mt-4">
            <Button variant="outline" onClick={clearFilters}>
              Clear Filters
            </Button>
          </div>
        </Card>
      )}

      {/* Results Summary */}
      {activities && !loading && (
        <div className="flex items-center justify-between text-sm text-gray-600">
          <span>
            Showing {activities.activities.length} of {activities.total} activities
            {Object.keys(filters).some(key => filters[key as keyof ActivityFilter]) && ' (filtered)'}
          </span>
          <span>
            Page {activities.page} of {activities.total_pages}
          </span>
        </div>
      )}

      {/* Activities List */}
      <div className="space-y-4">
        {loading ? (
          <div className="flex justify-center items-center py-12">
            <LoadingSpinner />
          </div>
        ) : error ? (
          <div className="text-center py-12">
            <div className="text-red-600 mb-4">
              <XCircle className="w-12 h-12 mx-auto mb-2" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">Error Loading Activities</h3>
              <p className="text-gray-600 mb-4">{error}</p>
            </div>
            <Button
              onClick={() => loadActivities()}
              variant="outline"
              className="text-red-800 border-red-300 hover:bg-red-50"
            >
              Try Again
            </Button>
          </div>
        ) : !activities || activities.activities.length === 0 ? (
          <Card className="p-8 text-center">
            <div className="text-gray-500">
              <Search className="w-12 h-12 mx-auto mb-4 text-gray-300" />
              <h3 className="text-lg font-medium mb-2">No activities found</h3>
              <p>Try adjusting your filters to see more results.</p>
            </div>
          </Card>
        ) : (
          <div className="space-y-4">
            {activities.activities.map((activity) => (
              <Card key={activity.id} className="hover:shadow-lg transition-shadow duration-200">
                <div className="p-6">
                  {/* Header with Title and Status */}
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <h3 className="text-xl font-semibold text-gray-900 mb-2">
                        {activity.title}
                      </h3>
                      <div className="flex items-center gap-3 flex-wrap">
                        <Badge variant={getStatusBadgeVariant(activity.status)} className="flex items-center gap-1.5 px-3 py-1">
                          {getStatusIcon(activity.status)}
                          <span className="font-medium">{STATUS_LABELS[activity.status]}</span>
                        </Badge>
                        <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-blue-100 text-blue-800">
                          {ACTIVITY_CATEGORY_LABELS[activity.category]}
                        </span>
                        <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-gray-100 text-gray-700">
                          {activity.sub_task}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Description */}
                  {activity.description && (
                    <div className="mb-4">
                      <p className="text-gray-700 leading-relaxed">{activity.description}</p>
                    </div>
                  )}

                  {/* Notes */}
                  {activity.notes && (
                    <div className="bg-amber-50 border-l-4 border-amber-400 p-4 mb-4">
                      <div className="flex">
                        <div className="flex-shrink-0">
                          <svg className="h-5 w-5 text-amber-400" viewBox="0 0 20 20" fill="currentColor">
                            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                          </svg>
                        </div>
                        <div className="ml-3">
                          <p className="text-sm font-medium text-amber-800">
                            Notes
                          </p>
                          <p className="text-sm text-amber-700 mt-1">
                            {activity.notes}
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Rejection Reason */}
                  {activity.rejection_reason && (
                    <div className="bg-red-50 border-l-4 border-red-400 p-4 mb-4">
                      <div className="flex">
                        <div className="flex-shrink-0">
                          <XCircle className="h-5 w-5 text-red-400" />
                        </div>
                        <div className="ml-3">
                          <p className="text-sm font-medium text-red-800">
                            Rejection Reason
                          </p>
                          <p className="text-sm text-red-700 mt-1">
                            {activity.rejection_reason}
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Approval Information */}
                  {(activity.status === ActivityStatus.APPROVED || activity.status === ActivityStatus.REJECTED) && activity.approved_by_name && (
                    <div className={`mb-4 p-4 rounded-lg border-l-4 ${
                      activity.status === ActivityStatus.APPROVED 
                        ? 'bg-green-50 border-green-500' 
                        : 'bg-red-50 border-red-500'
                    }`}>
                      <div className="flex items-start gap-3">
                        {activity.status === ActivityStatus.APPROVED ? (
                          <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
                        ) : (
                          <XCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                        )}
                        <div className="flex-1 min-w-0">
                          <p className={`text-sm font-semibold ${
                            activity.status === ActivityStatus.APPROVED ? 'text-green-800' : 'text-red-800'
                          }`}>
                            {activity.status === ActivityStatus.APPROVED ? '✓ Approved' : '✗ Rejected'} by {activity.approved_by_name}
                          </p>
                          {activity.approved_at && (
                            <p className={`text-xs mt-1 ${
                              activity.status === ActivityStatus.APPROVED ? 'text-green-600' : 'text-red-600'
                            }`}>
                              {new Date(activity.approved_at).toLocaleString('en-US', {
                                year: 'numeric',
                                month: 'short',
                                day: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit'
                              })}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Disallow re-approval for rejected activities: no action button shown */}

                  {/* Escalation History */}
                  {activity.escalation_history && Array.isArray(activity.escalation_history) && activity.escalation_history.length > 0 && (
                    <div className="mb-4 bg-blue-50 rounded-lg p-4 border-l-4 border-blue-500">
                      <div className="flex items-start gap-3">
                        <ArrowUpCircle className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-blue-800 mb-2">
                            Escalation History ({activity.escalation_history.length})
                          </p>
                          <div className="space-y-2">
                            {activity.escalation_history.map((entry: any, index: number) => (
                              <div key={entry.id || index} className="text-sm bg-white p-3 rounded border border-blue-200">
                                <div className="flex justify-between items-start mb-1">
                                  <span className="font-medium text-blue-900">
                                    {entry.escalated_by_name} (Level {entry.escalated_by_level})
                                  </span>
                                  <span className="text-xs text-blue-600">
                                    {new Date(entry.timestamp).toLocaleString('en-US', {
                                      year: 'numeric',
                                      month: 'short',
                                      day: 'numeric',
                                      hour: '2-digit',
                                      minute: '2-digit'
                                    })}
                                  </span>
                                </div>
                                <div className="text-gray-700">
                                  Escalated to: <span className="font-medium">{entry.escalated_to_name} (Level {entry.escalated_to_level})</span>
                                </div>
                                {entry.comment && (
                                  <div className="mt-2 text-gray-600 bg-gray-50 p-2 rounded text-xs">
                                    <span className="font-medium">Comment:</span> {entry.comment}
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                          {activity.current_approver_id && (
                            <div className="mt-3 text-xs text-blue-700 bg-blue-100 p-2 rounded">
                              <span className="font-medium">Current Approver:</span> Assigned to higher level user
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Footer with metadata */}
                  <div className="pt-4 border-t border-gray-200">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-3 text-sm text-gray-500">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                          </svg>
                          <span className="truncate">
                            Created by: <span className="font-medium text-gray-700">{activity.user_name || activity.user?.full_name || 'Unknown User'}</span>
                          </span>
                        </div>
                        <span className="hidden sm:inline text-gray-300">|</span>
                        <div className="flex items-center gap-1.5 flex-shrink-0">
                          <Clock className="w-4 h-4" />
                          <span>{formatDate(activity.created_at)}</span>
                        </div>
                      </div>
                      
                      {activity.requires_approval !== undefined && (
                        <div className={`text-xs font-medium px-2 py-1 rounded whitespace-nowrap ${
                          activity.requires_approval 
                            ? 'bg-purple-100 text-purple-800' 
                            : 'bg-green-100 text-green-800'
                        }`}>
                          {activity.requires_approval ? 'Requires Approval' : 'No Approval Needed'}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Pagination */}
      {activities && activities.total_pages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <Button
            variant="outline"
            onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
            disabled={currentPage === 1 || loading}
          >
            Previous
          </Button>

          <span className="text-sm text-gray-600 px-4">
            Page {currentPage} of {activities.total_pages}
          </span>

          <Button
            variant="outline"
            onClick={() => setCurrentPage(prev => Math.min(activities.total_pages, prev + 1))}
            disabled={currentPage === activities.total_pages || loading}
          >
            Next
          </Button>
        </div>
      )}
        </>
      )}

      {/* My Activities Tab */}
      {activeTab === 'my-activities' && (
        <>
          {/* Filters */}
          {showFilters && (
        <Card className="p-4">
          <div className={`grid gap-4 ${isMobile ? 'grid-cols-1' : 'grid-cols-2 md:grid-cols-4'}`}>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
              <Select
                value={filters.status || ''}
                onChange={(value) => handleFilterChange('status', value)}
                placeholder="All Statuses"
              >
                <option value="">All Statuses</option>
                {Object.entries(STATUS_LABELS).map(([key, label]) => (
                  <option key={key} value={key}>{label}</option>
                ))}
              </Select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
              <Select
                value={filters.category || ''}
                onChange={(value) => handleFilterChange('category', value)}
                placeholder="All Categories"
              >
                <option value="">All Categories</option>
                {Object.entries(ACTIVITY_CATEGORY_LABELS).map(([key, label]) => (
                  <option key={key} value={key}>{label}</option>
                ))}
              </Select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">From Date</label>
              <Input
                type="date"
                value={filters.date_from || ''}
                onChange={(e) => handleFilterChange('date_from', e.target.value)}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">To Date</label>
              <Input
                type="date"
                value={filters.date_to || ''}
                onChange={(e) => handleFilterChange('date_to', e.target.value)}
              />
            </div>
          </div>
          <div className="flex justify-between items-center mt-4">
            <Button
              onClick={clearFilters}
              variant="outline"
              size="sm"
            >
              Clear Filters
            </Button>
            <div className="text-sm text-gray-500">
              {myActivities?.total || 0} activities found
            </div>
          </div>
        </Card>
      )}

          {/* My Activities List */}
          {loading ? (
            <div className="flex justify-center items-center py-12">
              <LoadingSpinner />
            </div>
          ) : error ? (
            <div className="text-center py-12">
              <div className="text-red-600 mb-4">
                <XCircle className="w-12 h-12 mx-auto mb-2" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">Error Loading Activities</h3>
                <p className="text-gray-600 mb-4">{error}</p>
              </div>
              <Button
                onClick={() => loadMyActivities()}
                variant="outline"
                className="text-red-800 border-red-300 hover:bg-red-50"
              >
                Try Again
              </Button>
            </div>
          ) : !myActivities?.activities || myActivities.activities.length === 0 ? (
            <div className="text-center py-12">
              <div className="text-gray-500 mb-4">
                <Plus className="w-12 h-12 mx-auto mb-2" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No Activities Found</h3>
                <p className="text-gray-600 mb-4">You haven't created any activities yet.</p>
              </div>
              <Button
                onClick={() => setActiveTab('create')}
                variant="primary"
              >
                Create Your First Activity
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              {myActivities?.activities.map((activity) => (
                <Card key={activity.id} className="hover:shadow-lg transition-shadow duration-200">
                  <div className="p-6">
                    {/* Header with Title and Status */}
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex-1">
                        <h3 className="text-xl font-semibold text-gray-900 mb-2">
                          {activity.title}
                        </h3>
                        <div className="flex items-center gap-3 flex-wrap">
                          <Badge variant={getStatusBadgeVariant(activity.status)} className="flex items-center gap-1.5 px-3 py-1">
                            {getStatusIcon(activity.status)}
                            <span className="font-medium">{STATUS_LABELS[activity.status]}</span>
                          </Badge>
                          <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-blue-100 text-blue-800">
                            {ACTIVITY_CATEGORY_LABELS[activity.category]}
                          </span>
                          <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-gray-100 text-gray-700">
                            {activity.sub_task}
                          </span>
                        </div>
                      </div>
                      {/* Delete button - Always visible for creator in My Activities tab */}
                      {user && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDeleteClick(activity)}
                          disabled={deletingActivityId === activity.id}
                          className="flex items-center gap-1 text-red-600 hover:text-red-700 hover:bg-red-50 border-red-300 whitespace-nowrap ml-4"
                        >
                          {deletingActivityId === activity.id ? (
                            <LoadingSpinner size="sm" />
                          ) : (
                            <Trash2 className="w-4 h-4" />
                          )}
                          {deletingActivityId === activity.id ? 'Deleting...' : 'Delete'}
                        </Button>
                      )}
                    </div>

                    {/* Description */}
                    {activity.description && (
                      <div className="mb-4">
                        <p className="text-gray-700 leading-relaxed">{activity.description}</p>
                      </div>
                    )}

                    {/* Notes */}
                    {activity.notes && (
                      <div className="bg-amber-50 border-l-4 border-amber-400 p-4 mb-4">
                        <div className="flex">
                          <div className="flex-shrink-0">
                            <svg className="h-5 w-5 text-amber-400" viewBox="0 0 20 20" fill="currentColor">
                              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                            </svg>
                          </div>
                          <div className="ml-3">
                            <p className="text-sm font-medium text-amber-800">
                              Notes
                            </p>
                            <p className="text-sm text-amber-700 mt-1">
                              {activity.notes}
                            </p>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Rejection Reason */}
                    {activity.rejection_reason && (
                      <div className="bg-red-50 border-l-4 border-red-400 p-4 mb-4">
                        <div className="flex">
                          <div className="flex-shrink-0">
                            <XCircle className="h-5 w-5 text-red-400" />
                          </div>
                          <div className="ml-3">
                            <p className="text-sm font-medium text-red-800">
                              Rejection Reason
                            </p>
                            <p className="text-sm text-red-700 mt-1">
                              {activity.rejection_reason}
                            </p>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Footer with metadata */}
                    <div className="pt-4 border-t border-gray-200">
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-3 text-sm text-gray-500">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                            </svg>
                            <span className="truncate">
                              Created by: <span className="font-medium text-gray-700">{activity.user_name || activity.user?.full_name || 'Unknown User'}</span>
                            </span>
                          </div>
                          <span className="hidden sm:inline text-gray-300">|</span>
                          <div className="flex items-center gap-1.5 flex-shrink-0">
                            <Clock className="w-4 h-4" />
                            <span>{formatDate(activity.created_at)}</span>
                          </div>
                        </div>
                        
                        {activity.requires_approval !== undefined && (
                          <div className={`text-xs font-medium px-2 py-1 rounded whitespace-nowrap ${
                            activity.requires_approval 
                              ? 'bg-purple-100 text-purple-800' 
                              : 'bg-green-100 text-green-800'
                          }`}>
                            {activity.requires_approval ? 'Requires Approval' : 'No Approval Needed'}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}

          {/* Pagination */}
          {myActivities && myActivities.total_pages > 1 && (
            <div className="flex items-center justify-center gap-2">
              <Button
                variant="outline"
                onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                disabled={currentPage === 1 || loading}
              >
                Previous
              </Button>

              <span className="text-sm text-gray-700">
                Page {currentPage} of {myActivities.total_pages}
              </span>

              <Button
                variant="outline"
                onClick={() => setCurrentPage(prev => Math.min(myActivities.total_pages, prev + 1))}
                disabled={currentPage === myActivities.total_pages || loading}
              >
                Next
              </Button>
            </div>
          )}
        </>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirmActivity && (
        <Modal
          isOpen={!!deleteConfirmActivity}
          onClose={handleDeleteCancel}
          title="Delete Activity"
          size="small"
          footer={
            <>
              <Button
                variant="outline"
                onClick={handleDeleteCancel}
                disabled={deletingActivityId === deleteConfirmActivity?.id}
              >
                Cancel
              </Button>
              <Button
                variant="danger"
                onClick={handleDeleteConfirm}
                disabled={deletingActivityId === deleteConfirmActivity?.id}
                loading={deletingActivityId === deleteConfirmActivity?.id}
              >
                <Trash2 className="w-4 h-4 mr-2" />
                Delete
              </Button>
            </>
          }
        >
          <div className="py-4">
            <div className="flex items-start gap-3">
              <div className="flex-shrink-0">
                <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center">
                  <Trash2 className="w-5 h-5 text-red-600" />
                </div>
              </div>
              <div className="flex-1">
                <p className="text-sm text-gray-900 mb-2">
                  Are you sure you want to delete <span className="font-semibold">"{deleteConfirmActivity?.title}"</span>?
                </p>
                <p className="text-sm text-gray-600">
                  This action cannot be undone. All related data (comments, timeline events, etc.) will also be deleted.
                </p>
              </div>
            </div>
          </div>
        </Modal>
      )}

      {/* Approvals Tab */}
      {activeTab === 'approvals' && user && (
        <ActivityApprovalPanel
          managerId={user.id}
          onApprovalComplete={() => {
            loadActivities();
            setActiveTab('activities');
          }}
        />
      )}

      {/* Create Activity Tab */}
      {activeTab === 'create' && (
        <CreateActivityForm
          userId={user?.id || ''}
          userRole={user?.role || 'ADVISOR'}
          onActivityCreated={() => {
            loadActivities();
            setActiveTab('activities');
          }}
        />
      )}
    </div>
  );
};

export const ActivityLog = ActivityLogComponent;