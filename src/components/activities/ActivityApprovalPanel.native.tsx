/**
 * Activity Approval Panel Component - React Native Version
 * Shows pending activities for managers to approve on Android
 */

import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  TouchableOpacity, 
  ScrollView, 
  TextInput, 
  Alert,
  StyleSheet,
  Modal as RNModal,
  Dimensions
} from 'react-native';
import { 
  ActivityLog, 
  ActivityStatus, 
  STATUS_LABELS,
  ACTIVITY_CATEGORY_LABELS,
  ROLE_HIERARCHY
} from '../../lib/activity.types';
import { activityService } from '../../lib/activity.service.enhanced';
import { useAuth } from '../../contexts/AuthContext';
import { CheckCircle, XCircle, ArrowUp, Edit, MessageSquare, Clock, User, AlertCircle } from 'lucide-react';

interface ActivityApprovalPanelProps {
  managerId?: string;
  activityId?: string;
  onUpdate?: () => void;
  onApprovalComplete?: () => void;
}

// Get screen dimensions for responsive design
const { width: screenWidth, height: screenHeight } = Dimensions.get('window');
const isSmallScreen = screenWidth < 400;
const isTablet = screenWidth >= 768;

export const ActivityApprovalPanel: React.FC<ActivityApprovalPanelProps> = ({
  managerId,
  activityId,
  onUpdate,
  onApprovalComplete
}) => {
  const { user } = useAuth();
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
      const result = await activityService.getActivities(managerId!, {
        status: ActivityStatus.PENDING_APPROVAL,
        limit: 50
      });
      
      if (result.success) {
        // Show all pending activities for approval
        // The action buttons will handle the permission logic
        setActivities(result.data || []);
      }
    } catch (error) {
      console.error('Error loading pending activities:', error);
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

  const handleApprove = async (activity: ActivityLog) => {
    try {
      const result = await activityService.processApproval(activity.id, {
        action: 'approve',
        comment: 'Approved by manager'
      });
      
      if (result.success) {
        await loadPendingActivities();
        onApprovalComplete?.();
        Alert.alert('Success', 'Activity approved successfully!');
      } else {
        Alert.alert('Error', result.error || 'Failed to approve activity');
      }
    } catch (error) {
      console.error('Error approving activity:', error);
      Alert.alert('Error', 'Failed to approve activity');
    }
  };

  const handleReject = async () => {
    if (!selectedActivity || !rejectReason.trim()) {
      Alert.alert('Error', 'Please provide a rejection reason');
      return;
    }

    try {
      const result = await activityService.processApproval(selectedActivity.id, {
        action: 'reject',
        reason: rejectReason,
        comment: comment || undefined
      });
      
      if (result.success) {
        setShowRejectModal(false);
        setRejectReason('');
        setComment('');
        await loadPendingActivities();
        onApprovalComplete?.();
        Alert.alert('Success', 'Activity rejected successfully!');
      } else {
        Alert.alert('Error', result.error || 'Failed to reject activity');
      }
    } catch (error) {
      console.error('Error rejecting activity:', error);
      Alert.alert('Error', 'Failed to reject activity');
    }
  };

  const handleEscalate = async () => {
    if (!selectedActivity || !selectedEscalateTo) {
      Alert.alert('Error', 'Please select a user to escalate to');
      return;
    }

    try {
      const result = await activityService.processApproval(selectedActivity.id, {
        action: 'escalate',
        escalate_to_id: selectedEscalateTo,
        comment: comment || 'Escalated to upper level'
      });
      
      if (result.success) {
        setShowEscalateModal(false);
        setSelectedEscalateTo('');
        setComment('');
        await loadPendingActivities();
        onApprovalComplete?.();
        Alert.alert('Success', 'Activity escalated successfully!');
      } else {
        Alert.alert('Error', result.error || 'Failed to escalate activity');
      }
    } catch (error) {
      console.error('Error escalating activity:', error);
      Alert.alert('Error', 'Failed to escalate activity');
    }
  };

  const handleEdit = async () => {
    if (!selectedActivity || !editTitle.trim()) {
      Alert.alert('Error', 'Please provide a title');
      return;
    }

    try {
      const result = await activityService.updateActivity(selectedActivity.id, {
        title: editTitle,
        description: editDescription
      });
      
      if (result.success) {
        setShowEditModal(false);
        setEditTitle('');
        setEditDescription('');
        await loadPendingActivities();
        onApprovalComplete?.();
        Alert.alert('Success', 'Activity updated successfully!');
      } else {
        Alert.alert('Error', result.error || 'Failed to edit activity');
      }
    } catch (error) {
      console.error('Error editing activity:', error);
      Alert.alert('Error', 'Failed to edit activity');
    }
  };

  const handleAddComment = async () => {
    if (!selectedActivity || !comment.trim()) {
      Alert.alert('Error', 'Please provide a comment');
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
        Alert.alert('Success', 'Comment added successfully!');
      } else {
        Alert.alert('Error', result.error || 'Failed to add comment');
      }
    } catch (error) {
      console.error('Error adding comment:', error);
      Alert.alert('Error', 'Failed to add comment');
    }
  };

  const loadUpperLevelUsers = async () => {
    try {
      // Load system users (managers and above) for escalation
      const response = await fetch('/api/users/system-users');
      if (response.ok) {
        const data = await response.json();
        setUpperLevelUsers(data.users || []);
      } else {
        // Fallback to hardcoded system users if API fails
        setUpperLevelUsers([
          { id: '550e8400-e29b-41d4-a716-446655440000', name: 'System Administrator' },
          { id: 'admin1', name: 'Branch Manager' },
          { id: 'admin2', name: 'Zonal Manager' }
        ]);
      }
    } catch (error) {
      console.error('Error loading upper level users:', error);
      // Fallback to hardcoded system users
      setUpperLevelUsers([
        { id: '550e8400-e29b-41d4-a716-446655440000', name: 'System Administrator' },
        { id: 'admin1', name: 'Branch Manager' },
        { id: 'admin2', name: 'Zonal Manager' }
      ]);
    }
  };

  const getStatusColor = (status: ActivityStatus) => {
    switch (status) {
      case ActivityStatus.APPROVED:
        return '#10B981';
      case ActivityStatus.REJECTED:
        return '#EF4444';
      case ActivityStatus.ESCALATED:
        return '#F59E0B';
      case ActivityStatus.PENDING_APPROVAL:
        return '#F59E0B';
      default:
        return '#6B7280';
    }
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.loadingText}>Loading pending activities...</Text>
      </View>
    );
  }

  if (activities.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <CheckCircle size={48} color="#10B981" />
        <Text style={styles.emptyTitle}>No Pending Approvals</Text>
        <Text style={styles.emptySubtitle}>All activities have been processed. Great job!</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Pending Approvals</Text>
        <Text style={styles.headerSubtitle}>{activities.length} activities awaiting your review</Text>
      </View>

      {/* Activities List */}
      <View style={styles.activitiesList}>
        {activities.map((activity) => {
          const creatorLevel = activity.user?.level || (activity.user?.role && ROLE_HIERARCHY[activity.user.role]) || 0;
          const canApprove = (user?.level || 0) > creatorLevel;
          return (
            <View key={activity.id} style={styles.activityCard}>
              {/* Header with Title and Status */}
              <View style={styles.activityHeader}>
                <View style={styles.activityTitleContainer}>
                  <Text style={styles.activityTitle}>{activity.title}</Text>
                  <View style={styles.badgesContainer}>
                    <View style={[styles.badge, { backgroundColor: getStatusColor(activity.status) }]}>
                      <Text style={styles.badgeText}>{STATUS_LABELS[activity.status]}</Text>
                    </View>
                    <View style={[styles.badge, { backgroundColor: '#DBEAFE' }]}>
                      <Text style={[styles.badgeText, { color: '#1E40AF' }]}>
                        {ACTIVITY_CATEGORY_LABELS[activity.category] || activity.category}
                      </Text>
                    </View>
                    <View style={[styles.badge, { backgroundColor: '#F3F4F6' }]}>
                      <Text style={[styles.badgeText, { color: '#374151' }]}>
                        {activity.sub_task}
                      </Text>
                    </View>
                  </View>
                </View>
              </View>

              {/* Description */}
              {activity.description && (
                <Text style={styles.description}>{activity.description}</Text>
              )}

              {/* Notes */}
              {activity.notes && (
                <View style={styles.notesContainer}>
                  <AlertCircle size={20} color="#F59E0B" />
                  <View style={styles.notesContent}>
                    <Text style={styles.notesTitle}>Notes</Text>
                    <Text style={styles.notesText}>{activity.notes}</Text>
                  </View>
                </View>
              )}

              {/* Footer with metadata and actions */}
              <View style={styles.activityFooter}>
                <View style={styles.metadata}>
                  <View style={styles.metadataRow}>
                    <View style={styles.metadataItem}>
                      <User size={14} color="#6B7280" />
                      <Text style={styles.metadataText} numberOfLines={1} ellipsizeMode="tail">
                        {activity.user?.full_name || activity.user_id || 'Unknown User'}
                      </Text>
                    </View>
                    <View style={styles.metadataItem}>
                      <Clock size={14} color="#6B7280" />
                      <Text style={styles.metadataText} numberOfLines={1}>
                        {new Date(activity.created_at).toLocaleDateString()}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.metadataItem}>
                    <CheckCircle size={14} color="#10B981" />
                    <Text style={styles.metadataText} numberOfLines={1}>
                      Approved
                    </Text>
                  </View>
                </View>

                {/* Action Buttons - Show only if user level higher than creator */}
                {canApprove && (
                  <View style={styles.actionButtons}>
                    <TouchableOpacity
                      style={[styles.actionButton, styles.approveButton]}
                      onPress={() => handleApprove(activity)}
                    >
                      <CheckCircle size={16} color="white" />
                      <Text style={styles.actionButtonText}>Approve</Text>
                    </TouchableOpacity>
                    
                    <TouchableOpacity
                      style={[styles.actionButton, styles.rejectButton]}
                      onPress={() => {
                        setSelectedActivity(activity);
                        setShowRejectModal(true);
                      }}
                    >
                      <XCircle size={16} color="white" />
                      <Text style={styles.actionButtonText}>Reject</Text>
                    </TouchableOpacity>
                    
                    <TouchableOpacity
                      style={[styles.actionButton, styles.escalateButton]}
                      onPress={() => {
                        setSelectedActivity(activity);
                        loadUpperLevelUsers();
                        setShowEscalateModal(true);
                      }}
                    >
                      <ArrowUp size={16} color="white" />
                      <Text style={styles.actionButtonText}>Escalate</Text>
                    </TouchableOpacity>
                    
                    <TouchableOpacity
                      style={[styles.actionButton, styles.editButton]}
                      onPress={() => {
                        setSelectedActivity(activity);
                        setEditTitle(activity.title);
                        setEditDescription(activity.description || '');
                        setShowEditModal(true);
                      }}
                    >
                      <Edit size={16} color="white" />
                      <Text style={styles.actionButtonText}>Edit</Text>
                    </TouchableOpacity>
                    
                    <TouchableOpacity
                      style={[styles.actionButton, styles.commentButton]}
                      onPress={() => {
                        setSelectedActivity(activity);
                        setShowCommentModal(true);
                      }}
                    >
                      <MessageSquare size={16} color="white" />
                      <Text style={styles.actionButtonText}>Comment</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            </View>
          );
        })}
      </View>

      {/* Reject Modal */}
      <RNModal
        visible={showRejectModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowRejectModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Reject Activity</Text>
            
            <Text style={styles.inputLabel}>Rejection Reason *</Text>
            <TextInput
              style={styles.textArea}
              value={rejectReason}
              onChangeText={setRejectReason}
              placeholder="Explain why this activity is being rejected..."
              multiline
              numberOfLines={4}
            />
            
            <Text style={styles.inputLabel}>Additional Comment (Optional)</Text>
            <TextInput
              style={styles.textArea}
              value={comment}
              onChangeText={setComment}
              placeholder="Any additional guidance..."
              multiline
              numberOfLines={3}
            />
            
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => setShowRejectModal(false)}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.confirmButton]}
                onPress={handleReject}
              >
                <Text style={styles.confirmButtonText}>Reject Activity</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </RNModal>

      {/* Escalate Modal */}
      <RNModal
        visible={showEscalateModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowEscalateModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Escalate Activity</Text>
            
            <Text style={styles.inputLabel}>Escalate To *</Text>
            <ScrollView style={styles.pickerContainer}>
              {upperLevelUsers.map(user => (
                <TouchableOpacity
                  key={user.id}
                  style={[
                    styles.pickerOption,
                    selectedEscalateTo === user.id && styles.pickerOptionSelected
                  ]}
                  onPress={() => setSelectedEscalateTo(user.id)}
                >
                  <Text style={[
                    styles.pickerOptionText,
                    selectedEscalateTo === user.id && styles.pickerOptionTextSelected
                  ]}>
                    {user.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            
            <Text style={styles.inputLabel}>Comment (Optional)</Text>
            <TextInput
              style={styles.textArea}
              value={comment}
              onChangeText={setComment}
              placeholder="Reason for escalation..."
              multiline
              numberOfLines={3}
            />
            
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => setShowEscalateModal(false)}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.confirmButton]}
                onPress={handleEscalate}
              >
                <Text style={styles.confirmButtonText}>Escalate Activity</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </RNModal>

      {/* Edit Modal */}
      <RNModal
        visible={showEditModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowEditModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Edit Activity</Text>
            
            <Text style={styles.inputLabel}>Title *</Text>
            <TextInput
              style={styles.textInput}
              value={editTitle}
              onChangeText={setEditTitle}
              placeholder="Activity title"
            />
            
            <Text style={styles.inputLabel}>Description</Text>
            <TextInput
              style={styles.textArea}
              value={editDescription}
              onChangeText={setEditDescription}
              placeholder="Activity description..."
              multiline
              numberOfLines={4}
            />
            
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => setShowEditModal(false)}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.confirmButton]}
                onPress={handleEdit}
              >
                <Text style={styles.confirmButtonText}>Update Activity</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </RNModal>

      {/* Comment Modal */}
      <RNModal
        visible={showCommentModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowCommentModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Add Comment</Text>
            
            <Text style={styles.inputLabel}>Comment *</Text>
            <TextInput
              style={styles.textArea}
              value={comment}
              onChangeText={setComment}
              placeholder="Add your comment..."
              multiline
              numberOfLines={4}
            />
            
            <TouchableOpacity
              style={styles.checkboxContainer}
              onPress={() => setIsInternalComment(!isInternalComment)}
            >
              <View style={[styles.checkbox, isInternalComment && styles.checkboxChecked]}>
                {isInternalComment && <Text style={styles.checkmark}>✓</Text>}
              </View>
              <Text style={styles.checkboxLabel}>
                Internal comment (not visible to activity creator)
              </Text>
            </TouchableOpacity>
            
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => setShowCommentModal(false)}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.confirmButton]}
                onPress={handleAddComment}
              >
                <Text style={styles.confirmButtonText}>Add Comment</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </RNModal>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
    width: '100%',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 40,
  },
  loadingText: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 40,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginTop: 16,
    marginBottom: 8,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 20,
  },
  header: {
    paddingHorizontal: isSmallScreen ? 12 : 16,
    paddingVertical: isSmallScreen ? 16 : 20,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  headerTitle: {
    fontSize: isSmallScreen ? 20 : 22,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: isSmallScreen ? 13 : 14,
    color: '#6B7280',
    lineHeight: 20,
  },
  activitiesList: {
    paddingHorizontal: isSmallScreen ? 8 : 12,
    paddingVertical: 8,
    width: '100%',
  },
  activityCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    paddingHorizontal: isSmallScreen ? 16 : 20,
    paddingVertical: isSmallScreen ? 16 : 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 5,
    borderLeftWidth: 4,
    borderLeftColor: '#3B82F6',
    borderWidth: 1,
    borderColor: '#F3F4F6',
    maxWidth: isTablet ? 600 : '100%',
    alignSelf: isTablet ? 'center' : 'stretch',
    width: '100%',
  },
  activityHeader: {
    marginBottom: 12,
  },
  activityTitleContainer: {
    flex: 1,
  },
  activityTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 10,
    lineHeight: 24,
  },
  badgesContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 8,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginBottom: 4,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '500',
    color: 'white',
  },
  description: {
    fontSize: 14,
    color: '#374151',
    lineHeight: 20,
    marginBottom: 12,
  },
  notesContainer: {
    flexDirection: 'row',
    backgroundColor: '#FEF3C7',
    borderLeftWidth: 3,
    borderLeftColor: '#F59E0B',
    paddingHorizontal: 12,
    paddingVertical: 12,
    marginBottom: 12,
    borderRadius: 6,
  },
  notesContent: {
    marginLeft: 10,
    flex: 1,
  },
  notesTitle: {
    fontSize: 13,
    fontWeight: '500',
    color: '#92400E',
    marginBottom: 4,
  },
  notesText: {
    fontSize: 13,
    color: '#B45309',
    lineHeight: 18,
  },
  activityFooter: {
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    paddingTop: 12,
  },
  metadata: {
    marginBottom: 12,
  },
  metadataRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  metadataItem: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    minHeight: 20,
    marginRight: 8,
  },
  metadataText: {
    fontSize: isSmallScreen ? 10 : 11,
    color: '#6B7280',
    marginLeft: 6,
    flex: 1,
    flexWrap: 'wrap',
  },
  actionButtons: {
    flexDirection: isSmallScreen ? 'column' : 'row',
    flexWrap: 'wrap',
    gap: isSmallScreen ? 12 : 8,
    justifyContent: isSmallScreen ? 'stretch' : 'flex-end',
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: isSmallScreen ? 16 : 14,
    paddingVertical: isSmallScreen ? 12 : 10,
    borderRadius: 8,
    minWidth: isSmallScreen ? 0 : 80,
    justifyContent: 'center',
    flex: isSmallScreen ? 1 : 0,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  actionButtonText: {
    color: 'white',
    fontSize: 11,
    fontWeight: '500',
    marginLeft: 3,
  },
  approveButton: {
    backgroundColor: '#10B981',
  },
  rejectButton: {
    backgroundColor: '#EF4444',
  },
  escalateButton: {
    backgroundColor: '#F59E0B',
  },
  editButton: {
    backgroundColor: '#6B7280',
  },
  commentButton: {
    backgroundColor: '#3B82F6',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: isSmallScreen ? 12 : 16,
    paddingVertical: 20,
  },
  modalContent: {
    backgroundColor: 'white',
    borderRadius: 12,
    paddingHorizontal: isSmallScreen ? 12 : 16,
    paddingVertical: isSmallScreen ? 16 : 20,
    width: '100%',
    maxHeight: '85%',
    maxWidth: isTablet ? 500 : 400,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 16,
    textAlign: 'center',
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
    marginBottom: 6,
  },
  textInput: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    marginBottom: 12,
    backgroundColor: '#FAFAFA',
  },
  textArea: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    marginBottom: 12,
    minHeight: 80,
    textAlignVertical: 'top',
    backgroundColor: '#FAFAFA',
  },
  pickerContainer: {
    maxHeight: 100,
    marginBottom: 12,
  },
  pickerOption: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 6,
    marginBottom: 6,
    backgroundColor: '#FAFAFA',
  },
  pickerOptionSelected: {
    backgroundColor: '#DBEAFE',
    borderColor: '#3B82F6',
  },
  pickerOptionText: {
    fontSize: 14,
    color: '#374151',
  },
  pickerOptionTextSelected: {
    color: '#1E40AF',
    fontWeight: '500',
  },
  checkboxContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  checkbox: {
    width: 18,
    height: 18,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 3,
    marginRight: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxChecked: {
    backgroundColor: '#3B82F6',
    borderColor: '#3B82F6',
  },
  checkmark: {
    color: 'white',
    fontSize: 10,
    fontWeight: 'bold',
  },
  checkboxLabel: {
    fontSize: 13,
    color: '#374151',
    flex: 1,
    lineHeight: 18,
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
    marginTop: 8,
  },
  modalButton: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 6,
    minWidth: 70,
    alignItems: 'center',
    flex: 1,
  },
  cancelButton: {
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: '#D1D5DB',
  },
  cancelButtonText: {
    color: '#374151',
    fontWeight: '500',
    fontSize: 14,
  },
  confirmButton: {
    backgroundColor: '#3B82F6',
  },
  confirmButtonText: {
    color: 'white',
    fontWeight: '500',
    fontSize: 14,
  },
});

export default ActivityApprovalPanel;