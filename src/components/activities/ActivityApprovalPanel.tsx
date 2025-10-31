/**
 * Activity Approval Panel Component
 * Shows pending activities for managers to approve
 */

import React, { useState, useEffect } from 'react';
import { 
  ActivityLog, 
  ActivityStatus, 
  ApprovalAction,
  ActivityComment,
  STATUS_LABELS,
  ACTIVITY_CATEGORY_LABELS,
  ROLE_HIERARCHY
} from '../../lib/activity.types';
import { activityService } from '../../lib/activity.service.enhanced';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { Badge } from '../ui/Badge';
import { Card } from '../ui/Card';
import { useAuth } from '../../contexts/AuthContext';
import { useNotifications } from '../../contexts/NotificationContext';
import { CheckCircle, XCircle, ArrowUp, ArrowUpCircle, Edit, MessageSquare, Clock, User, AlertCircle } from 'lucide-react';

interface ActivityApprovalPanelProps {
  managerId?: string;
  activityId?: string;
  onUpdate?: () => void;
  onApprovalComplete?: () => void;
}

export const ActivityApprovalPanel: React.FC<ActivityApprovalPanelProps> = ({
  managerId,
  activityId,
  onUpdate,
  onApprovalComplete
}) => {
  const { user } = useAuth();
  const { showSuccess, showError, showWarning } = useNotifications();
  const [activities, setActivities] = useState<ActivityLog[]>([]);
  const [selectedActivity, setSelectedActivity] = useState<ActivityLog | null>(null);
  const [loading, setLoading] = useState(true);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [showEscalateModal, setShowEscalateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showCommentModal, setShowCommentModal] = useState(false);
  
  // Form states
  const [rejectReason, setRejectReason] = useState('');
  const [comment, setComment] = useState('');
  const [isInternalComment, setIsInternalComment] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [upperLevelUsers, setUpperLevelUsers] = useState<any[]>([]);
  const [selectedEscalateTo, setSelectedEscalateTo] = useState('');
  const [loadingUsers, setLoadingUsers] = useState(false);

  useEffect(() => {
    if (managerId) {
      loadPendingActivities();
    } else if (activityId) {
      loadSingleActivity();
    }
  }, [managerId, activityId]);

  const loadPendingActivities = async () => {
    try {
      setLoading(true);
      // Only load activities that are not created by the current user
      // Upper-level users can see activities created by their subordinates
      const result = await activityService.getPendingActivities(managerId!);
      
      if (result.success) {
        // Show all pending activities for approval
        // The action buttons will handle the permission logic
        setActivities(result.data || []);
      } else {
        console.error('Failed to load activities:', result.error);
        setActivities([]);
      }
    } catch (error) {
      console.error('Error loading pending activities:', error);
      setActivities([]);
    } finally {
      setLoading(false);
    }
  };

  const loadSingleActivity = async () => {
    try {
      setLoading(true);
      const result = await activityService.getActivity(activityId!);
      if (result.success) {
        setActivities([result.data]);
      }
    } catch (error) {
      console.error('Error loading activity:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadUpperLevelUsers = async () => {
    try {
      setLoadingUsers(true);
      const token = localStorage.getItem('auth_token');
      const API_BASE =
        (typeof import.meta !== 'undefined' && (import.meta as any)?.env?.VITE_API_URL) ||
        (typeof window !== 'undefined' && window.location?.hostname?.includes('deltadevelops.com')
          ? 'https://lolc-api.deltadevelops.com/api'
          : 'http://localhost:3001/api');
      const response = await fetch(`${API_BASE}/activities/upper-level-users`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      const result = await response.json();
      
      if (result.success && result.data) {
        setUpperLevelUsers(result.data);
      } else {
        console.error('Failed to load upper level users:', result.error);
        setUpperLevelUsers([]);
      }
    } catch (error) {
      console.error('Error loading upper level users:', error);
      setUpperLevelUsers([]);
    } finally {
      setLoadingUsers(false);
    }
  };

  const handleApprove = async (activity: ActivityLog) => {
    try {
      const result = await activityService.approveActivity(activity.id, 'Approved by manager');
      
      if (result.success) {
        await loadPendingActivities();
        onApprovalComplete?.();
        showSuccess('Activity approved successfully!');
      } else {
        showError(`Error: ${result.error}`);
      }
    } catch (error) {
      console.error('Error approving activity:', error);
      showError('Failed to approve activity');
    }
  };

  const handleReject = async () => {
    if (!selectedActivity || !rejectReason.trim()) {
      showWarning('Please provide a rejection reason');
      return;
    }

    try {
      const result = await activityService.rejectActivity(
        selectedActivity.id,
        rejectReason,
        comment || undefined
      );
      
      if (result.success) {
        setShowRejectModal(false);
        setRejectReason('');
        setComment('');
        await loadPendingActivities();
        onApprovalComplete?.();
        showSuccess('Activity rejected successfully!');
      } else {
        showError(`Error: ${result.error}`);
      }
    } catch (error) {
      console.error('Error rejecting activity:', error);
      showError('Failed to reject activity');
    }
  };

  const handleEscalate = async () => {
    if (!selectedActivity || !selectedEscalateTo) {
      showWarning('Please select a user to escalate to');
      return;
    }

    try {
      const result = await activityService.escalateActivity(
        selectedActivity.id,
        selectedEscalateTo,
        comment || 'Escalated to upper level'
      );
      
      if (result.success) {
        setShowEscalateModal(false);
        setSelectedEscalateTo('');
        setComment('');
        await loadPendingActivities();
        onApprovalComplete?.();
        showSuccess('Activity escalated successfully!');
      } else {
        showError(`Error: ${result.error}`);
      }
    } catch (error) {
      console.error('Error escalating activity:', error);
      showError('Failed to escalate activity');
    }
  };

  const handleEdit = async () => {
    if (!selectedActivity || !editTitle.trim()) {
      showWarning('Please provide a title');
      return;
    }

    try {
      const result = await activityService.updateActivityFields(selectedActivity.id, {
        title: editTitle,
        description: editDescription
      });
      
      if (result.success) {
        setShowEditModal(false);
        setEditTitle('');
        setEditDescription('');
        await loadPendingActivities();
        onApprovalComplete?.();
        showSuccess('Activity updated successfully!');
      } else {
        showError(`Error: ${result.error}`);
      }
    } catch (error) {
      console.error('Error editing activity:', error);
      showError('Failed to edit activity');
    }
  };

  const handleAddComment = async () => {
    if (!selectedActivity || !comment.trim()) {
      showWarning('Please provide a comment');
      return;
    }

    try {
      const result = await activityService.addComment(selectedActivity.id, {
        comment: comment,
        is_internal: isInternalComment
      });
      
      if (result.success) {
        setShowCommentModal(false);
        setComment('');
        setIsInternalComment(false);
        await loadPendingActivities();
        showSuccess('Comment added successfully!');
      } else {
        showError(`Error: ${result.error}`);
      }
    } catch (error) {
      console.error('Error adding comment:', error);
      showError('Failed to add comment');
    }
  };

  const getStatusIcon = (status: ActivityStatus) => {
    switch (status) {
      case ActivityStatus.APPROVED:
        return <CheckCircle className="w-4 h-4" />;
      case ActivityStatus.REJECTED:
        return <XCircle className="w-4 h-4" />;
      case ActivityStatus.ESCALATED:
        return <ArrowUp className="w-4 h-4" />;
      case ActivityStatus.PENDING_APPROVAL:
        return <Clock className="w-4 h-4" />;
      default:
        return <AlertCircle className="w-4 h-4" />;
    }
  };

  const getStatusBadgeVariant = (status: ActivityStatus) => {
    switch (status) {
      case ActivityStatus.APPROVED:
        return 'success';
      case ActivityStatus.REJECTED:
        return 'danger';
      case ActivityStatus.ESCALATED:
        return 'warning';
      case ActivityStatus.PENDING_APPROVAL:
        return 'warning';
      default:
        return 'secondary';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-gray-600">Loading pending activities...</div>
      </div>
    );
  }

  if (activities.length === 0) {
    return (
      <Card className="p-8 text-center">
        <div className="text-gray-500 mb-4">
          <CheckCircle className="w-12 h-12 mx-auto mb-2 text-green-500" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No Pending Approvals</h3>
          <p className="text-gray-600">All activities have been processed. Great job!</p>
        </div>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Pending Approvals</h2>
          <p className="text-gray-600">{activities.length} activities awaiting your review</p>
        </div>
      </div>

      {/* Activities List */}
      <div className="space-y-4">
        {activities.map((activity) => {
          // Use permission flags from API (backend calculates based on levels and zones)
          const canApprove = activity.can_approve ?? false;
          const canEdit = activity.can_edit ?? false;
          const canReject = activity.can_reject ?? false;

          return (
            <Card key={activity.id} className="hover:shadow-xl transition-all duration-300 border-l-4 border-l-blue-500 shadow-md">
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
                        {ACTIVITY_CATEGORY_LABELS[activity.category] || activity.category}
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
                        <AlertCircle className="h-5 w-5 text-amber-400" />
                      </div>
                      <div className="ml-3">
                        <p className="text-sm font-medium text-amber-800">Notes</p>
                        <p className="text-sm text-amber-700 mt-1">{activity.notes}</p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Approval/Rejection Information */}
                {(activity.status === ActivityStatus.APPROVED || activity.status === ActivityStatus.REJECTED) && (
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
                          {activity.status === ActivityStatus.APPROVED ? 'Approved' : 'Rejected'}
                          {activity.approved_by_name && (
                            <span className="font-normal"> by {activity.approved_by_name}</span>
                          )}
                        </p>
                        {activity.approved_at && (
                          <p className={`text-xs mt-1 ${
                            activity.status === ActivityStatus.APPROVED ? 'text-green-600' : 'text-red-600'
                          }`}>
                            {new Date(activity.approved_at).toLocaleString()}
                          </p>
                        )}
                        {activity.rejection_reason && (
                          <p className="text-sm text-red-700 mt-2 bg-red-100 p-2 rounded">
                            <span className="font-medium">Reason:</span> {activity.rejection_reason}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* Escalation History */}
                {activity.escalation_history && Array.isArray(activity.escalation_history) && activity.escalation_history.length > 0 && (
                  <div className="mt-4 bg-blue-50 rounded-lg p-4 border border-blue-200">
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
                                  {new Date(entry.timestamp).toLocaleString()}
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

                {/* Footer with metadata and actions */}
                <div className="pt-4 border-t border-gray-200">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-3 text-sm text-gray-500">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <User className="w-4 h-4 flex-shrink-0" />
                        <span className="truncate">
                          Created by: <span className="font-medium text-gray-700">{activity.user_name || activity.user?.full_name || 'Unknown User'}</span>
                        </span>
                      </div>
                      <span className="hidden sm:inline text-gray-300">|</span>
                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        <Clock className="w-4 h-4" />
                        <span>{new Date(activity.created_at).toLocaleDateString()}</span>
                      </div>
                      {activity.creator_level && (
                        <>
                          <span className="hidden sm:inline text-gray-300">|</span>
                          <div className="flex items-center gap-1.5 flex-shrink-0">
                            <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded">
                              Level {activity.creator_level}
                            </span>
                          </div>
                        </>
                      )}
                    </div>

                    {/* Action Buttons - Show based on backend permission flags */}
                    {(canApprove || canEdit || canReject) && (
                      <div className="flex flex-wrap gap-3 mt-4 pt-4 border-t border-gray-200">
                        {canApprove && (
                          <Button
                            onClick={() => handleApprove(activity)}
                            variant="success"
                            size="sm"
                            className="flex items-center gap-1.5 px-4 py-2 shadow-md hover:shadow-lg transition-shadow"
                          >
                            <CheckCircle className="w-4 h-4" />
                            Approve
                          </Button>
                        )}
                        {canReject && (
                          <Button
                            onClick={() => {
                              setSelectedActivity(activity);
                              setShowRejectModal(true);
                            }}
                            variant="danger"
                            size="sm"
                            className="flex items-center gap-1.5 px-4 py-2 shadow-md hover:shadow-lg transition-shadow"
                          >
                            <XCircle className="w-4 h-4" />
                            Reject
                          </Button>
                        )}
                        {canApprove && (
                          <Button
                            onClick={() => {
                              setSelectedActivity(activity);
                              loadUpperLevelUsers();
                              setShowEscalateModal(true);
                            }}
                            variant="warning"
                            size="sm"
                            className="flex items-center gap-1.5 px-4 py-2 shadow-md hover:shadow-lg transition-shadow"
                          >
                            <ArrowUp className="w-4 h-4" />
                            Escalate
                          </Button>
                        )}
                        {canEdit && (
                          <Button
                            onClick={() => {
                              setSelectedActivity(activity);
                              setEditTitle(activity.title);
                              setEditDescription(activity.description || '');
                              setShowEditModal(true);
                            }}
                            variant="secondary"
                            size="sm"
                            className="flex items-center gap-1.5 px-4 py-2 shadow-md hover:shadow-lg transition-shadow"
                          >
                            <Edit className="w-4 h-4" />
                            Edit
                          </Button>
                        )}
                        <Button
                          onClick={() => {
                            setSelectedActivity(activity);
                            setShowCommentModal(true);
                          }}
                          variant="outline"
                          size="sm"
                          className="flex items-center gap-1.5 px-4 py-2 shadow-md hover:shadow-lg transition-shadow"
                        >
                          <MessageSquare className="w-4 h-4" />
                          Comment
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Reject Modal */}
      <Modal
        isOpen={showRejectModal}
        onClose={() => setShowRejectModal(false)}
        title="Reject Activity"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">
              Rejection Reason *
            </label>
            <textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              className="w-full border rounded p-2 min-h-[100px]"
              placeholder="Explain why this activity is being rejected..."
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">
              Additional Comment (Optional)
            </label>
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              className="w-full border rounded p-2"
              placeholder="Any additional guidance..."
            />
          </div>
          <div className="flex gap-2 justify-end">
            <Button onClick={() => setShowRejectModal(false)} variant="secondary">
              Cancel
            </Button>
            <Button onClick={handleReject} variant="danger">
              Reject Activity
            </Button>
          </div>
        </div>
      </Modal>

      {/* Escalate Modal */}
      <Modal
        isOpen={showEscalateModal}
        onClose={() => setShowEscalateModal(false)}
        title="Escalate Activity"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">
              Escalate To *
            </label>
            <select
              value={selectedEscalateTo}
              onChange={(e) => setSelectedEscalateTo(e.target.value)}
              className="w-full border rounded p-2"
              required
              disabled={loadingUsers}
            >
              <option value="">
                {loadingUsers ? 'Loading users...' : 'Select a user'}
              </option>
              {upperLevelUsers.map(user => (
                <option key={user.id} value={user.id}>
                  {user.name} - {user.role} (Level {user.level})
                </option>
              ))}
            </select>
            {!loadingUsers && upperLevelUsers.length === 0 && (
              <p className="text-sm text-gray-500 mt-1">
                No upper level users available for escalation
              </p>
            )}
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">
              Comment (Optional)
            </label>
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              className="w-full border rounded p-2"
              placeholder="Reason for escalation..."
              rows={3}
            />
          </div>
          <div className="flex gap-2 justify-end">
            <Button onClick={() => setShowEscalateModal(false)} variant="secondary">
              Cancel
            </Button>
            <Button onClick={handleEscalate} variant="warning" disabled={!selectedEscalateTo}>
              Escalate Activity
            </Button>
          </div>
        </div>
      </Modal>

      {/* Edit Modal */}
      <Modal
        isOpen={showEditModal}
        onClose={() => setShowEditModal(false)}
        title="Edit Activity"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">
              Title *
            </label>
            <input
              type="text"
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              className="w-full border rounded p-2"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">
              Description
            </label>
            <textarea
              value={editDescription}
              onChange={(e) => setEditDescription(e.target.value)}
              className="w-full border rounded p-2 min-h-[100px]"
              placeholder="Activity description..."
            />
          </div>
          <div className="flex gap-2 justify-end">
            <Button onClick={() => setShowEditModal(false)} variant="secondary">
              Cancel
            </Button>
            <Button onClick={handleEdit} variant="primary">
              Update Activity
            </Button>
          </div>
        </div>
      </Modal>

      {/* Comment Modal */}
      <Modal
        isOpen={showCommentModal}
        onClose={() => setShowCommentModal(false)}
        title="Add Comment"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">
              Comment *
            </label>
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              className="w-full border rounded p-2 min-h-[100px]"
              placeholder="Add your comment..."
              required
            />
          </div>
          <div>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={isInternalComment}
                onChange={(e) => setIsInternalComment(e.target.checked)}
                className="rounded border-gray-300"
              />
              <span className="text-sm font-medium">Internal comment (not visible to activity creator)</span>
            </label>
          </div>
          <div className="flex gap-2 justify-end">
            <Button onClick={() => setShowCommentModal(false)} variant="secondary">
              Cancel
            </Button>
            <Button onClick={handleAddComment} variant="primary">
              Add Comment
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default ActivityApprovalPanel;