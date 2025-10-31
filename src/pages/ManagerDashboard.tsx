/**
 * Manager Dashboard - Interface for managers to view and approve team activities
 */

import { useState, useEffect } from 'react';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { LoadingSpinner, Alert } from '../components/ui/Alerts';
import { useAuth } from '../contexts/AuthContext';
import { activityService } from '../lib/activity.service';
import {
  ActivityLog,
  ActivityStats,
  ActivityStatus,
  ACTIVITY_CATEGORY_LABELS,
  STATUS_LABELS
} from '../lib/activity.types';
import { 
  CheckCircle, 
  XCircle, 
  Clock, 
  Users, 
  Activity, 
  TrendingUp,
  Eye,
  MessageSquare
} from 'lucide-react';

interface ManagerDashboardProps {
  isMobile?: boolean;
}

export const ManagerDashboard = ({ isMobile = false }) => {
  const { user, userDetails } = useAuth();
  const [pendingActivities, setPendingActivities] = useState<ActivityLog[]>([]);
  const [stats, setStats] = useState<ActivityStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [processingApprovals, setProcessingApprovals] = useState<Set<string>>(new Set());
  const [selectedActivity, setSelectedActivity] = useState<ActivityLog | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [showRejectModal, setShowRejectModal] = useState(false);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    if (!user) return;

    try {
      setLoading(true);
      
      // Load pending approvals
      const approvalsResponse = await activityService.getPendingApprovals(user.id);
      if (approvalsResponse.success && approvalsResponse.data) {
        setPendingActivities(approvalsResponse.data);
      }

      // Load statistics
      const statsResponse = await activityService.getActivityStats(user.id);
      if (statsResponse.success && statsResponse.data) {
        setStats(statsResponse.data);
      }
    } catch (error) {
      console.error('Failed to load dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (activityId: string) => {
    if (!user) return;

    try {
      setProcessingApprovals(prev => new Set(prev).add(activityId));
      
      const response = await activityService.processApproval({
        activity_id: activityId,
        action: 'approve'
      }, user.id);

      if (response.success) {
        // Remove from pending list
        setPendingActivities(prev => prev.filter(a => a.id !== activityId));
        loadDashboardData(); // Refresh stats
      } else {
        throw new Error(response.error || 'Failed to approve activity');
      }
    } catch (error) {
      console.error('Failed to approve activity:', error);
    } finally {
      setProcessingApprovals(prev => {
        const updated = new Set(prev);
        updated.delete(activityId);
        return updated;
      });
    }
  };

  const handleReject = (activity: ActivityLog) => {
    setSelectedActivity(activity);
    setShowRejectModal(true);
  };

  const confirmReject = async () => {
    if (!user || !selectedActivity) return;

    try {
      setProcessingApprovals(prev => new Set(prev).add(selectedActivity.id));
      
      const response = await activityService.processApproval({
        activity_id: selectedActivity.id,
        action: 'reject',
        reason: rejectionReason
      }, user.id);

      if (response.success) {
        // Remove from pending list
        setPendingActivities(prev => prev.filter(a => a.id !== selectedActivity.id));
        setShowRejectModal(false);
        setSelectedActivity(null);
        setRejectionReason('');
        loadDashboardData(); // Refresh stats
      } else {
        throw new Error(response.error || 'Failed to reject activity');
      }
    } catch (error) {
      console.error('Failed to reject activity:', error);
    } finally {
      setProcessingApprovals(prev => {
        const updated = new Set(prev);
        updated.delete(selectedActivity.id);
        return updated;
      });
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <div className={`space-y-6 ${isMobile ? 'p-4' : ''}`}>
      {/* Header */}
      <div>
        <h1 className={`font-bold text-gray-900 ${isMobile ? 'text-xl' : 'text-2xl'}`}>
          Manager Dashboard
        </h1>
        <p className="text-gray-600 mt-1">
          Manage your team's activities and approvals
        </p>
      </div>

      {/* Statistics Cards */}
      {stats && (
        <div className={`grid gap-4 ${isMobile ? 'grid-cols-2' : 'grid-cols-2 md:grid-cols-4'}`}>
          <Card className="p-4">
            <div className="flex items-center">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Activity className="w-6 h-6 text-blue-600" />
              </div>
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-600">Total Activities</p>
                <p className="text-2xl font-bold text-gray-900">{stats.total_activities}</p>
              </div>
            </div>
          </Card>

          <Card className="p-4">
            <div className="flex items-center">
              <div className="p-2 bg-yellow-100 rounded-lg">
                <Clock className="w-6 h-6 text-yellow-600" />
              </div>
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-600">Pending</p>
                <p className="text-2xl font-bold text-gray-900">{stats.pending_activities}</p>
              </div>
            </div>
          </Card>

          <Card className="p-4">
            <div className="flex items-center">
              <div className="p-2 bg-green-100 rounded-lg">
                <CheckCircle className="w-6 h-6 text-green-600" />
              </div>
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-600">Approved</p>
                <p className="text-2xl font-bold text-gray-900">{stats.approved_activities}</p>
              </div>
            </div>
          </Card>

          <Card className="p-4">
            <div className="flex items-center">
              <div className="p-2 bg-red-100 rounded-lg">
                <XCircle className="w-6 h-6 text-red-600" />
              </div>
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-600">Rejected</p>
                <p className="text-2xl font-bold text-gray-900">{stats.rejected_activities}</p>
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* Pending Approvals */}
      <div>
        <div className="flex items-center gap-2 mb-4">
          <Clock className="w-5 h-5 text-yellow-600" />
          <h2 className="text-lg font-semibold text-gray-900">
            Pending Approvals ({pendingActivities.length})
          </h2>
        </div>

        {pendingActivities.length === 0 ? (
          <Card className="p-8 text-center">
            <div className="text-gray-500">
              <CheckCircle className="w-12 h-12 mx-auto mb-4 text-gray-300" />
              <h3 className="text-lg font-medium mb-2">All caught up!</h3>
              <p>No activities pending your approval.</p>
            </div>
          </Card>
        ) : (
          <div className="space-y-4">
            {pendingActivities.map((activity) => (
              <Card key={activity.id} className="p-6">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="font-medium text-gray-900">{activity.title}</h3>
                      <Badge variant="warning">
                        <Clock className="w-3 h-3 mr-1" />
                        Pending
                      </Badge>
                    </div>

                    <div className="flex items-center gap-4 text-sm text-gray-600 mb-3">
                      <span className="flex items-center gap-1">
                        <Users className="w-4 h-4" />
                        {activity.user?.full_name}
                      </span>
                      <span>•</span>
                      <span className="font-medium">
                        {ACTIVITY_CATEGORY_LABELS[activity.category]}
                      </span>
                      <span>•</span>
                      <span>{activity.sub_task}</span>
                      <span>•</span>
                      <span>{formatDate(activity.submitted_at || activity.created_at)}</span>
                    </div>

                    {activity.description && (
                      <p className="text-gray-700 text-sm mb-3">{activity.description}</p>
                    )}

                    {activity.notes && (
                      <div className="bg-gray-50 border rounded-md p-3 mb-3">
                        <p className="text-gray-600 text-sm">
                          <span className="font-medium">Notes:</span> {activity.notes}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Action Buttons */}
                  <div className="flex items-center gap-2 ml-4">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleReject(activity)}
                      disabled={processingApprovals.has(activity.id)}
                      className="text-red-600 border-red-300 hover:bg-red-50"
                    >
                      {processingApprovals.has(activity.id) ? (
                        <LoadingSpinner size="sm" />
                      ) : (
                        <>
                          <XCircle className="w-4 h-4 mr-1" />
                          Reject
                        </>
                      )}
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => handleApprove(activity.id)}
                      disabled={processingApprovals.has(activity.id)}
                      className="bg-green-600 hover:bg-green-700"
                    >
                      {processingApprovals.has(activity.id) ? (
                        <LoadingSpinner size="sm" />
                      ) : (
                        <>
                          <CheckCircle className="w-4 h-4 mr-1" />
                          Approve
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Rejection Modal */}
      {showRejectModal && selectedActivity && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-md w-full p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 bg-red-100 rounded-lg">
                <XCircle className="w-6 h-6 text-red-600" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-900">Reject Activity</h3>
                <p className="text-sm text-gray-600">{selectedActivity.title}</p>
              </div>
            </div>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Reason for rejection (optional)
              </label>
              <textarea
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="Provide feedback for the team member..."
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
              />
            </div>

            <div className="flex justify-end gap-3">
              <Button
                variant="outline"
                onClick={() => {
                  setShowRejectModal(false);
                  setSelectedActivity(null);
                  setRejectionReason('');
                }}
                disabled={processingApprovals.has(selectedActivity.id)}
              >
                Cancel
              </Button>
              <Button
                onClick={confirmReject}
                disabled={processingApprovals.has(selectedActivity.id)}
                className="bg-red-600 hover:bg-red-700"
              >
                {processingApprovals.has(selectedActivity.id) ? (
                  <LoadingSpinner size="sm" />
                ) : (
                  'Reject Activity'
                )}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};