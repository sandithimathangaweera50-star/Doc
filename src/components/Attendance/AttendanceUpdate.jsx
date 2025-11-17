// Attendance Update - Modal for updating attendance records
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select-new';
import { Badge } from '@/components/ui/Badge';
import { 
  X, 
  Save, 
  User, 
  Calendar,
  Clock,
  AlertCircle
} from 'lucide-react';
import { toast } from 'react-hot-toast';

const AttendanceUpdate = ({ 
  record, 
  permissions, 
  onClose, 
  onSuccess, 
  getStatusColor, 
  getStatusIcon 
}) => {
  const [formData, setFormData] = useState({
    status: record.status,
    checkInTime: record.check_in_time || '',
    checkOutTime: record.check_out_time || '',
    notes: record.notes || ''
  });
  const [loading, setLoading] = useState(false);

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      setLoading(true);
      
      const response = await fetch(`/api/attendance/records/${record.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('auth_token')}`
        },
        body: JSON.stringify({
          status: formData.status,
          checkInTime: formData.checkInTime || null,
          checkOutTime: formData.checkOutTime || null,
          notes: formData.notes || null
        })
      });

      if (response.ok) {
        const data = await response.json();
        toast.success(data.message || 'Attendance updated successfully');
        onSuccess();
      } else {
        const errorData = await response.json();
        toast.error(errorData.message || 'Failed to update attendance');
      }
    } catch (error) {
      console.error('Error updating attendance:', error);
      toast.error('Failed to update attendance');
    } finally {
      setLoading(false);
    }
  };

  const statusOptions = [
    { value: 'present', label: 'Present', description: 'User was present' },
    { value: 'absent', label: 'Absent', description: 'User was absent' },
    { value: 'late', label: 'Late', description: 'User arrived late' },
    { value: 'half_day', label: 'Half Day', description: 'User worked half day' },
    { value: 'leave', label: 'Leave', description: 'User was on leave' }
  ];

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <Card className="w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="flex items-center space-x-2">
            <User className="h-5 w-5" />
            <span>Update Attendance</span>
          </CardTitle>
          <Button variant="ghost" size="sm" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </CardHeader>
        
        <CardContent className="space-y-6">
          {/* Record Information */}
          <div className="bg-gray-50 p-4 rounded-lg">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <p className="text-sm font-medium text-gray-600">User</p>
                <p className="text-lg font-semibold text-gray-900">{record.user_name}</p>
                <p className="text-sm text-gray-500">{record.user_email}</p>
              </div>
              
              <div>
                <p className="text-sm font-medium text-gray-600">Date</p>
                <div className="flex items-center space-x-2">
                  <Calendar className="h-4 w-4 text-gray-400" />
                  <p className="text-lg font-semibold text-gray-900">
                    {new Date(record.attendance_date).toLocaleDateString('en-US', {
                      weekday: 'long',
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric'
                    })}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <p className="text-sm font-medium text-gray-600">Current Status</p>
                <div className="flex items-center space-x-2 mt-1">
                  {getStatusIcon(record.status)}
                  <Badge className={getStatusColor(record.status)}>
                    {record.status}
                  </Badge>
                </div>
              </div>
              
              <div>
                <p className="text-sm font-medium text-gray-600">Total Activities</p>
                <p className="text-lg font-semibold text-gray-900">{record.total_activities}</p>
              </div>
              
              <div>
                <p className="text-sm font-medium text-gray-600">Auto Marked</p>
                <Badge variant={record.is_auto_marked ? "secondary" : "outline"}>
                  {record.is_auto_marked ? "Yes" : "No"}
                </Badge>
              </div>
            </div>
          </div>

          {/* Update Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="status">Attendance Status *</Label>
              <Select 
                value={formData.status} 
                onValueChange={(value) => handleInputChange('status', value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  {statusOptions.map(option => (
                    <SelectItem key={option.value} value={option.value}>
                      <div className="flex items-center space-x-2">
                        {getStatusIcon(option.value)}
                        <div>
                          <p className="font-medium">{option.label}</p>
                          <p className="text-xs text-gray-500">{option.description}</p>
                        </div>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="checkInTime">Check In Time</Label>
                <div className="relative">
                  <Clock className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    id="checkInTime"
                    type="time"
                    value={formData.checkInTime}
                    onChange={(e) => handleInputChange('checkInTime', e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="checkOutTime">Check Out Time</Label>
                <div className="relative">
                  <Clock className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    id="checkOutTime"
                    type="time"
                    value={formData.checkOutTime}
                    onChange={(e) => handleInputChange('checkOutTime', e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="notes">Notes</Label>
              <Textarea
                id="notes"
                placeholder="Add any notes about this attendance record..."
                value={formData.notes}
                onChange={(e) => handleInputChange('notes', e.target.value)}
                rows={3}
              />
            </div>

            {/* Warning for manual updates */}
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
              <div className="flex items-start space-x-2">
                <AlertCircle className="h-5 w-5 text-yellow-600 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-yellow-800">Manual Update</p>
                  <p className="text-sm text-yellow-700">
                    This attendance record will be marked as manually updated. 
                    The system will track who made the change and when.
                  </p>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex justify-end space-x-3 pt-4">
              <Button type="button" variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit" disabled={loading}>
                {loading ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Updating...
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4 mr-2" />
                    Update Attendance
                  </>
                )}
              </Button>
            </div>
          </form>

          {/* Activity History */}
          {record.first_activity_time && (
            <div className="border-t pt-4">
              <h4 className="font-medium text-gray-900 mb-2">Activity Information</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-gray-600">First Activity</p>
                  <p className="font-medium">
                    {new Date(record.first_activity_time).toLocaleString()}
                  </p>
                </div>
                {record.last_activity_time && (
                  <div>
                    <p className="text-gray-600">Last Activity</p>
                    <p className="font-medium">
                      {new Date(record.last_activity_time).toLocaleString()}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default AttendanceUpdate;
