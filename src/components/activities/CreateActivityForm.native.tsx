/**
 * Create Activity Form - React Native Version
 * Form to create new activities with hierarchical approval support
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
  ActivityIndicator,
  Switch,
} from 'react-native';
import { Picker } from '@react-native-picker/picker';
import { activityService } from '../../lib/activity.service';
import type {
  ActivityCategory,
  CreateActivityLog,
  ACTIVITY_WORKFLOWS,
} from '../../lib/activity.types';

interface CreateActivityFormProps {
  userId: string;
  userRole: string;
  onActivityCreated?: () => void;
}

export const CreateActivityForm: React.FC<CreateActivityFormProps> = ({
  userId,
  userRole,
  onActivityCreated,
}) => {
  const [formData, setFormData] = useState<CreateActivityLog>({
    category: 'new_business' as ActivityCategory,
    sub_task: '',
    title: '',
    description: '',
    notes: '',
    requires_approval: true,
  });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Get available sub-tasks based on category and user role
  const getAvailableSubTasks = (): string[] => {
    // This should match your ACTIVITY_WORKFLOWS from activity.types.ts
    const workflows: Record<string, Record<ActivityCategory, string[]>> = {
      ADVISOR: {
        new_business: ['Prospecting', 'Client Meeting', 'Proposal Submission'],
        recruitment: ['Candidate Sourcing'],
        management: ['Team Meeting', 'Training'],
      },
      LEADER: {
        new_business: ['Prospecting', 'Client Meeting', 'Proposal Submission', 'Deal Closing'],
        recruitment: ['Candidate Sourcing', 'Interview', 'Onboarding'],
        management: ['Team Meeting', 'Training', 'Performance Review'],
      },
      // Add other roles as needed
    };

    return workflows[userRole]?.[formData.category] || [];
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.title.trim()) {
      newErrors.title = 'Title is required';
    }
    if (!formData.sub_task) {
      newErrors.sub_task = 'Sub-task is required';
    }
    if (!formData.description?.trim()) {
      newErrors.description = 'Description is required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) {
      Alert.alert('Validation Error', 'Please fill in all required fields');
      return;
    }

    try {
      setLoading(true);
      const response = await activityService.createActivity(formData, userId);

      if (response.success) {
        Alert.alert(
          'Success',
          formData.requires_approval
            ? 'Activity created and submitted for approval'
            : 'Activity created successfully',
          [
            {
              text: 'OK',
              onPress: () => {
                // Reset form
                setFormData({
                  category: 'new_business' as ActivityCategory,
                  sub_task: '',
                  title: '',
                  description: '',
                  notes: '',
                  requires_approval: true,
                });
                onActivityCreated?.();
              },
            },
          ]
        );
      } else {
        Alert.alert('Error', response.error || 'Failed to create activity');
      }
    } catch (error) {
      console.error('Failed to create activity:', error);
      Alert.alert('Error', 'Failed to create activity');
    } finally {
      setLoading(false);
    }
  };

  const categories: ActivityCategory[] = ['new_business', 'recruitment', 'management'];

  return (
    <ScrollView style={styles.container}>
      <View style={styles.formContainer}>
        <Text style={styles.title}>Create New Activity</Text>

        {/* Category */}
        <View style={styles.fieldContainer}>
          <Text style={styles.label}>
            Category <Text style={styles.required}>*</Text>
          </Text>
          <View style={styles.pickerContainer}>
            <Picker
              selectedValue={formData.category}
              onValueChange={(value) => {
                setFormData({ ...formData, category: value as ActivityCategory, sub_task: '' });
                setErrors({ ...errors, category: '' });
              }}
              style={styles.picker}
            >
              {categories.map((cat) => (
                <Picker.Item
                  key={cat}
                  label={cat.replace('_', ' ').toUpperCase()}
                  value={cat}
                />
              ))}
            </Picker>
          </View>
        </View>

        {/* Sub-task */}
        <View style={styles.fieldContainer}>
          <Text style={styles.label}>
            Sub-task <Text style={styles.required}>*</Text>
          </Text>
          <View style={styles.pickerContainer}>
            <Picker
              selectedValue={formData.sub_task}
              onValueChange={(value) => {
                setFormData({ ...formData, sub_task: value });
                setErrors({ ...errors, sub_task: '' });
              }}
              style={styles.picker}
            >
              <Picker.Item label="Select sub-task..." value="" />
              {getAvailableSubTasks().map((task) => (
                <Picker.Item key={task} label={task} value={task} />
              ))}
            </Picker>
          </View>
          {errors.sub_task && <Text style={styles.errorText}>{errors.sub_task}</Text>}
        </View>

        {/* Title */}
        <View style={styles.fieldContainer}>
          <Text style={styles.label}>
            Title <Text style={styles.required}>*</Text>
          </Text>
          <TextInput
            style={[styles.input, errors.title && styles.inputError]}
            placeholder="Enter activity title"
            value={formData.title}
            onChangeText={(text) => {
              setFormData({ ...formData, title: text });
              setErrors({ ...errors, title: '' });
            }}
          />
          {errors.title && <Text style={styles.errorText}>{errors.title}</Text>}
        </View>

        {/* Description */}
        <View style={styles.fieldContainer}>
          <Text style={styles.label}>
            Description <Text style={styles.required}>*</Text>
          </Text>
          <TextInput
            style={[styles.textArea, errors.description && styles.inputError]}
            placeholder="Describe the activity in detail"
            value={formData.description}
            onChangeText={(text) => {
              setFormData({ ...formData, description: text });
              setErrors({ ...errors, description: '' });
            }}
            multiline
            numberOfLines={4}
            textAlignVertical="top"
          />
          {errors.description && <Text style={styles.errorText}>{errors.description}</Text>}
        </View>

        {/* Notes */}
        <View style={styles.fieldContainer}>
          <Text style={styles.label}>Notes (Optional)</Text>
          <TextInput
            style={styles.textArea}
            placeholder="Add any additional notes"
            value={formData.notes}
            onChangeText={(text) => setFormData({ ...formData, notes: text })}
            multiline
            numberOfLines={3}
            textAlignVertical="top"
          />
        </View>

        {/* Requires Approval Switch */}
        <View style={styles.switchContainer}>
          <View style={styles.switchLabel}>
            <Text style={styles.label}>Requires Approval</Text>
            <Text style={styles.switchDescription}>
              {formData.requires_approval
                ? 'Will be sent to your manager for approval'
                : 'Will be submitted directly without approval'}
            </Text>
          </View>
          <Switch
            value={formData.requires_approval}
            onValueChange={(value) => setFormData({ ...formData, requires_approval: value })}
            trackColor={{ false: '#d1d5db', true: '#93c5fd' }}
            thumbColor={formData.requires_approval ? '#3b82f6' : '#f3f4f6'}
          />
        </View>

        {/* Submit Button */}
        <TouchableOpacity
          style={[styles.submitButton, loading && styles.submitButtonDisabled]}
          onPress={handleSubmit}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#ffffff" />
          ) : (
            <Text style={styles.submitButtonText}>
              {formData.requires_approval ? 'Submit for Approval' : 'Create Activity'}
            </Text>
          )}
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f3f4f6',
  },
  formContainer: {
    padding: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 24,
  },
  fieldContainer: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  required: {
    color: '#ef4444',
  },
  input: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    backgroundColor: '#ffffff',
  },
  inputError: {
    borderColor: '#ef4444',
  },
  textArea: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    backgroundColor: '#ffffff',
    minHeight: 100,
  },
  pickerContainer: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    backgroundColor: '#ffffff',
    overflow: 'hidden',
  },
  picker: {
    height: 50,
  },
  errorText: {
    color: '#ef4444',
    fontSize: 12,
    marginTop: 4,
  },
  switchContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    padding: 16,
    borderRadius: 8,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#d1d5db',
  },
  switchLabel: {
    flex: 1,
    marginRight: 12,
  },
  switchDescription: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 4,
  },
  submitButton: {
    backgroundColor: '#3b82f6',
    paddingVertical: 16,
    borderRadius: 8,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  submitButtonDisabled: {
    backgroundColor: '#9ca3af',
  },
  submitButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default CreateActivityForm;










