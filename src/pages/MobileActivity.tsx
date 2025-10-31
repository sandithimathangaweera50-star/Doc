/**
 * Mobile Activity Interface - Touch-optimized interface for mobile activity logging
 */

import { useState, useEffect } from 'react';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { LoadingSpinner } from '../components/ui/Alerts';
import { useAuth } from '../contexts/AuthContext';
import { activityService } from '../lib/activity.service';
import {
  ActivityLog,
  ACTIVITY_WORKFLOWS,
  ACTIVITY_CATEGORY_LABELS,
  STATUS_LABELS,
  ActivityCategory,
  ActivityStatus
} from '../lib/activity.types';
import { 
  Plus, 
  Clock, 
  CheckCircle, 
  XCircle, 
  Edit3,
  ArrowRight,
  Filter,
  Calendar,
  User,
  Activity
} from 'lucide-react';

interface MobileActivityProps {
  className?: string;
}

export const MobileActivity = ({ className = '' }: MobileActivityProps) => {
  const { user, profile, roles } = useAuth();
  const [activities, setActivities] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [selectedFilter, setSelectedFilter] = useState<'all' | ActivityStatus>('all');
  const [showQuickAdd, setShowQuickAdd] = useState(false);
  const [quickActivity, setQuickActivity] = useState({
    category: '' as ActivityCategory,
    sub_task: '',
    title: '',
    description: ''
  });

  // Get user role from roles array
  const userRole = roles.length > 0 ? roles[0].name : 'advisor';
  
  // Transform workflows for easier use
  const workflowEntries = Object.entries(ACTIVITY_WORKFLOWS[userRole as keyof typeof ACTIVITY_WORKFLOWS] || {});
  const availableWorkflows = workflowEntries.map(([category, tasks]) => ({
    category: category as ActivityCategory,
    tasks: tasks as string[]
  }));

  useEffect(() => {
    loadActivities();
  }, [selectedFilter]);

  const loadActivities = async () => {
    if (!user) return;

    try {
      setLoading(true);
      const response = await activityService.getActivities(
        { user_id: user.id },
        1,
        50,
        user.id
      );
      
      if (response.success && response.data) {
        setActivities(response.data.activities || []);
      }
    } catch (error) {
      console.error('Failed to load activities:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleQuickAdd = async () => {
    if (!user || !quickActivity.category || !quickActivity.sub_task || !quickActivity.title) {
      return;
    }

    try {
      setCreating(true);
      const response = await activityService.createActivity({
        category: quickActivity.category,
        sub_task: quickActivity.sub_task,
        title: quickActivity.title,
        description: quickActivity.description || undefined,
        requires_approval: false
      }, user.id);

      if (response.success) {
        setShowQuickAdd(false);
        setQuickActivity({
          category: '' as ActivityCategory,
          sub_task: '',
          title: '',
          description: ''
        });
        loadActivities();
      }
    } catch (error) {
      console.error('Failed to create activity:', error);
    } finally {
      setCreating(false);
    }
  };

  const getStatusIcon = (status: ActivityStatus) => {
    switch (status) {
      case ActivityStatus.APPROVED:
        return <CheckCircle className="w-4 h-4 text-green-600" />;
      case ActivityStatus.REJECTED:
        return <XCircle className="w-4 h-4 text-red-600" />;
      case ActivityStatus.PENDING_APPROVAL:
        return <Clock className="w-4 h-4 text-yellow-600" />;
      default:
        return <Activity className="w-4 h-4 text-gray-600" />;
    }
  };

  const getStatusBadgeVariant = (status: ActivityStatus) => {
    switch (status) {
      case ActivityStatus.APPROVED:
        return 'success';
      case ActivityStatus.REJECTED:
        return 'danger';
      case ActivityStatus.PENDING_APPROVAL:
        return 'warning';
      default:
        return 'default';
    }
  };

  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60));
    
    if (diffInHours < 1) return 'Just now';
    if (diffInHours < 24) return `${diffInHours}h ago`;
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const filteredActivities = activities.filter(activity => 
    selectedFilter === 'all' || activity.status === selectedFilter
  );

  return (
    <div className={`bg-gray-50 min-h-screen ${className}`}>
      {/* Mobile Header */}
      <div className="bg-white border-b border-gray-200 p-4 sticky top-0 z-10">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-gray-900">Activities</h1>
            <p className="text-sm text-gray-600">{filteredActivities.length} activities</p>
          </div>
          <Button
            size="sm"
            onClick={() => setShowQuickAdd(true)}
            className="bg-blue-600 hover:bg-blue-700"
          >
            <Plus className="w-4 h-4" />
          </Button>
        </div>

        {/* Filter Tabs */}
        <div className="flex gap-2 mt-4 overflow-x-auto pb-2">
          {(['all', ActivityStatus.PENDING_APPROVAL, ActivityStatus.APPROVED, ActivityStatus.REJECTED] as const).map((filter) => (
            <button
              key={filter}
              onClick={() => setSelectedFilter(filter)}
              className={`flex-shrink-0 px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                selectedFilter === filter
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {filter === 'all' ? 'All' : STATUS_LABELS[filter]}
            </button>
          ))}
        </div>
      </div>

      {/* Activities List */}
      <div className="p-4 space-y-3">
        {loading ? (
          <div className="flex items-center justify-center py-8">
            <LoadingSpinner size="lg" />
          </div>
        ) : filteredActivities.length === 0 ? (
          <Card className="p-8 text-center">
            <Activity className="w-12 h-12 mx-auto mb-4 text-gray-300" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              {selectedFilter === 'all' ? 'No activities yet' : `No ${selectedFilter} activities`}
            </h3>
            <p className="text-gray-600 mb-4">
              {selectedFilter === 'all' 
                ? 'Start logging your daily activities to track your progress.'
                : `You don't have any ${selectedFilter} activities.`
              }
            </p>
            <Button
              onClick={() => setShowQuickAdd(true)}
              size="sm"
              className="bg-blue-600 hover:bg-blue-700"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Activity
            </Button>
          </Card>
        ) : (
          <div className="space-y-3">
            {filteredActivities.map((activity) => (
              <Card key={activity.id} className="p-4 active:bg-gray-50 transition-colors">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      {getStatusIcon(activity.status)}
                      <h3 className="font-medium text-gray-900 line-clamp-1">
                        {activity.title}
                      </h3>
                    </div>
                    <p className="text-sm text-gray-600 mb-2">
                      {ACTIVITY_CATEGORY_LABELS[activity.category]} • {activity.sub_task}
                    </p>
                    {activity.description && (
                      <p className="text-sm text-gray-700 line-clamp-2 mb-2">
                        {activity.description}
                      </p>
                    )}
                  </div>
                  <Badge variant={getStatusBadgeVariant(activity.status)} className="ml-2">
                    {STATUS_LABELS[activity.status]}
                  </Badge>
                </div>

                <div className="flex items-center justify-between text-xs text-gray-500">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-3 h-3" />
                    <span>{formatTimeAgo(activity.created_at)}</span>
                  </div>
                  <ArrowRight className="w-4 h-4" />
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Quick Add Modal */}
      {showQuickAdd && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-end z-50">
          <div className="bg-white w-full rounded-t-xl p-6 max-h-[80vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-gray-900">Quick Add Activity</h2>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowQuickAdd(false)}
              >
                Cancel
              </Button>
            </div>

            <div className="space-y-4">
              {/* Category Selection */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Activity Type
                </label>
                <div className="grid grid-cols-1 gap-2">
                  {availableWorkflows.map(({ category, tasks }) => (
                    <button
                      key={category}
                      onClick={() => setQuickActivity(prev => ({ ...prev, category, sub_task: '' }))}
                      className={`p-3 text-left border rounded-lg transition-colors ${
                        quickActivity.category === category
                          ? 'border-blue-500 bg-blue-50'
                          : 'border-gray-300 hover:border-gray-400'
                      }`}
                    >
                      <span className="font-medium">
                        {ACTIVITY_CATEGORY_LABELS[category]}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Sub-task Selection */}
              {quickActivity.category && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Specific Task
                  </label>
                  <div className="grid grid-cols-1 gap-2">
                    {availableWorkflows
                      .find(w => w.category === quickActivity.category)
                      ?.tasks.map((task) => (
                        <button
                          key={task}
                          onClick={() => setQuickActivity(prev => ({ ...prev, sub_task: task }))}
                          className={`p-3 text-left border rounded-lg transition-colors ${
                            quickActivity.sub_task === task
                              ? 'border-blue-500 bg-blue-50'
                              : 'border-gray-300 hover:border-gray-400'
                          }`}
                        >
                          {task}
                        </button>
                      ))}
                  </div>
                </div>
              )}

              {/* Title and Description */}
              {quickActivity.sub_task && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Title *
                    </label>
                    <input
                      type="text"
                      value={quickActivity.title}
                      onChange={(e) => setQuickActivity(prev => ({ ...prev, title: e.target.value }))}
                      placeholder="Brief description of what you did"
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Notes (Optional)
                    </label>
                    <textarea
                      value={quickActivity.description}
                      onChange={(e) => setQuickActivity(prev => ({ ...prev, description: e.target.value }))}
                      placeholder="Additional details, outcomes, or observations"
                      rows={3}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <Button
                    onClick={handleQuickAdd}
                    disabled={creating || !quickActivity.title}
                    className="w-full bg-blue-600 hover:bg-blue-700"
                  >
                    {creating ? (
                      <LoadingSpinner size="sm" />
                    ) : (
                      <>
                        <Plus className="w-4 h-4 mr-2" />
                        Add Activity
                      </>
                    )}
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};