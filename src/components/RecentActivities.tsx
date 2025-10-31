import { useState, useEffect } from 'react';
import { Card, CardContent } from './ui/Card';
import { Badge } from './ui/Badge';
import { Button } from './ui/Button';
import { LoadingSpinner } from './ui/Alerts';
import { useAuth } from '../contexts/AuthContext';
import {
  ActivityLog,
  ActivityStatus,
  ACTIVITY_CATEGORY_LABELS,
  STATUS_LABELS
} from '../lib/activity.types';
import {
  Activity,
  CheckCircle,
  XCircle,
  Clock,
  User,
  Calendar,
  FileText,
  ArrowRight,
  AlertCircle
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface RecentActivitiesProps {
  limit?: number;
  isMobile?: boolean;
  showViewAll?: boolean;
}

export function RecentActivities({ 
  limit = 5, 
  isMobile = false,
  showViewAll = true 
}: RecentActivitiesProps) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [activities, setActivities] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadActivities();
  }, [user]);

  const loadActivities = async () => {
    if (!user?.id) return;

    try {
      setLoading(true);
      
      const API_BASE =
        (typeof import.meta !== 'undefined' && (import.meta as any)?.env?.VITE_API_URL) ||
        (typeof window !== 'undefined' && window.location?.hostname?.includes('deltadevelops.com')
          ? 'https://lolc-api.deltadevelops.com/api'
          : 'http://localhost:3001/api');

      const response = await fetch(`${API_BASE}/activities?page=1&per_page=${limit}`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('auth_token')}`
        }
      });

      if (response.ok) {
        const result = await response.json();
        if (result.success && result.data) {
          setActivities(result.data.activities || result.data || []);
        }
      }
    } catch (error) {
      console.error('Failed to load activities:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusIcon = (status: ActivityStatus) => {
    switch (status) {
      case ActivityStatus.APPROVED:
        return <CheckCircle className="h-4 w-4 text-green-600" />;
      case ActivityStatus.REJECTED:
        return <XCircle className="h-4 w-4 text-red-600" />;
      case ActivityStatus.PENDING:
      case ActivityStatus.PENDING_APPROVAL:
        return <Clock className="h-4 w-4 text-yellow-600" />;
      case ActivityStatus.ESCALATED:
        return <AlertCircle className="h-4 w-4 text-orange-600" />;
      default:
        return <Activity className="h-4 w-4 text-blue-600" />;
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
      case ActivityStatus.ESCALATED:
        return 'warning';
      default:
        return 'default';
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined
    });
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center justify-center py-8">
            <LoadingSpinner size="md" />
          </div>
        </CardContent>
      </Card>
    );
  }

  if (activities.length === 0) {
    return (
      <Card>
        <CardContent className="pt-6">
          <div className="text-center py-8">
            <Activity className="h-12 w-12 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500 text-sm">
              {isMobile ? 'No activities yet' : 'No recent activities to display'}
            </p>
            {showViewAll && (
              <Button
                variant="outline"
                size="sm"
                className="mt-4"
                onClick={() => navigate(isMobile ? '/android/activities' : '/activities')}
              >
                Start Logging Activities
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardContent className="pt-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className={`font-semibold text-gray-900 ${isMobile ? 'text-base' : 'text-lg'}`}>
            Recent Activities
          </h3>
          {showViewAll && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate(isMobile ? '/android/activity-log' : '/activity-log')}
              className="text-blue-600 hover:text-blue-700"
            >
              View All
              <ArrowRight className="h-4 w-4 ml-1" />
            </Button>
          )}
        </div>

        <div className="space-y-3">
          {activities.map((activity) => (
            <div
              key={activity.id}
              className={`p-4 border rounded-lg hover:shadow-md transition-all duration-200 bg-white ${
                isMobile ? 'border-gray-200' : 'border-gray-200'
              }`}
            >
              <div className="flex items-start gap-3">
                {/* Status Icon */}
                <div className="flex-shrink-0 mt-1">
                  {getStatusIcon(activity.status)}
                </div>

                {/* Activity Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex-1 min-w-0">
                      <h4 className={`font-medium text-gray-900 ${isMobile ? 'text-sm' : 'text-base'} line-clamp-2`}>
                        {activity.title}
                      </h4>
                      {activity.description && (
                        <p className={`text-gray-600 mt-1 ${isMobile ? 'text-xs' : 'text-sm'} line-clamp-2`}>
                          {activity.description}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Activity Meta Info */}
                  <div className={`flex flex-wrap items-center gap-2 mt-2 ${isMobile ? 'text-xs' : 'text-sm'}`}>
                    <Badge variant={getStatusBadgeVariant(activity.status)} className="flex items-center gap-1">
                      {getStatusIcon(activity.status)}
                      <span>{STATUS_LABELS[activity.status] || activity.status}</span>
                    </Badge>

                    {activity.category && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-blue-50 text-blue-700 rounded-md">
                        <FileText className="h-3 w-3" />
                        {ACTIVITY_CATEGORY_LABELS[activity.category] || activity.category}
                      </span>
                    )}

                    {activity.sub_task && (
                      <span className="text-gray-600 px-2 py-0.5 bg-gray-50 rounded-md">
                        {activity.sub_task}
                      </span>
                    )}

                    {(activity.user?.full_name || activity.user_name) && (
                      <span className="inline-flex items-center gap-1 text-gray-600">
                        <User className="h-3 w-3" />
                        {activity.user?.full_name || activity.user_name}
                      </span>
                    )}

                    <span className="inline-flex items-center gap-1 text-gray-500">
                      <Calendar className="h-3 w-3" />
                      {formatDate(activity.created_at || activity.submitted_at || new Date().toISOString())}
                    </span>
                  </div>

                  {/* Notes Preview */}
                  {activity.notes && (
                    <div className="mt-2 p-2 bg-gray-50 border border-gray-100 rounded-md">
                      <p className={`text-gray-700 ${isMobile ? 'text-xs' : 'text-sm'} line-clamp-2`}>
                        <span className="font-medium">Notes: </span>
                        {activity.notes}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>

        {showViewAll && activities.length >= limit && (
          <div className="mt-4 text-center">
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate(isMobile ? '/android/activity-log' : '/activity-log')}
              className="w-full"
            >
              View All Activities
              <ArrowRight className="h-4 w-4 ml-2" />
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

