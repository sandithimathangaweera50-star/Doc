// Attendance Records - View and Filter Attendance Records
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select-new';
import { Badge } from '@/components/ui/Badge';
import { 
  Search, 
  Filter, 
  RefreshCw, 
  Edit,
  Calendar,
  Users,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { toast } from 'react-hot-toast';

const AttendanceRecords = ({ 
  permissions, 
  filters, 
  onFilterChange, 
  onUpdateAttendance, 
  getStatusColor, 
  getStatusIcon 
}) => {
  const [records, setRecords] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0
  });
  const [localFilters, setLocalFilters] = useState({
    userFilter: '',
    status: '',
    selectedUser: ''
  });

  useEffect(() => {
    fetchRecords();
    fetchUsers();
  }, [filters, pagination.page]);

  useEffect(() => {
    const handleAttendanceUpdate = () => {
      fetchRecords();
    };

    window.addEventListener('attendanceUpdated', handleAttendanceUpdate);
    return () => window.removeEventListener('attendanceUpdated', handleAttendanceUpdate);
  }, []);

  const fetchRecords = async () => {
    try {
      setLoading(true);
      const queryParams = new URLSearchParams({
        ...filters,
        ...localFilters,
        page: pagination.page,
        limit: pagination.limit
      });

      const response = await fetch(`/api/attendance/records?${queryParams}`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('auth_token')}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        setRecords(data.data.records);
        setPagination(data.data.pagination);
      } else {
        toast.error('Failed to load attendance records');
      }
    } catch (error) {
      console.error('Error fetching records:', error);
      toast.error('Failed to load attendance records');
    } finally {
      setLoading(false);
    }
  };

  const fetchUsers = async () => {
    try {
      const response = await fetch('/api/attendance/users', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('auth_token')}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        setUsers(data.data);
      }
    } catch (error) {
      console.error('Error fetching users:', error);
    }
  };

  const generateFromActivities = async () => {
    try {
      console.log('🔄 Updating attendance from activities...');
      setLoading(true);
      const response = await fetch('/api/attendance/generate-from-activities', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('auth_token')}`
        }
      });

      console.log('📡 Response status:', response.status);

      if (response.ok) {
        const data = await response.json();
        console.log('✅ Success:', data);
        toast.success(`${data.data.recordsProcessed} attendance records updated from activities`);
        fetchRecords(); // Refresh the records
      } else {
        const errorData = await response.json().catch(() => ({}));
        console.error('❌ Error response:', errorData);
        toast.error('Failed to update attendance from activities');
      }
    } catch (error) {
      console.error('❌ Error generating attendance:', error);
      toast.error('Failed to update attendance from activities');
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (key, value) => {
    setLocalFilters(prev => ({
      ...prev,
      [key]: value
    }));
    
    // Reset to first page when filtering
    setPagination(prev => ({
      ...prev,
      page: 1
    }));
  };

  const applyFilters = () => {
    onFilterChange(localFilters);
    fetchRecords();
  };

  const clearFilters = () => {
    setLocalFilters({
      userFilter: '',
      status: '',
      selectedUser: ''
    });
    onFilterChange({});
    setPagination(prev => ({
      ...prev,
      page: 1
    }));
  };

  const handlePageChange = (newPage) => {
    setPagination(prev => ({
      ...prev,
      page: newPage
    }));
  };

  const formatTime = (timeString) => {
    if (!timeString) return '-';
    return new Date(`2000-01-01T${timeString}`).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
  };

  const formatDateTime = (dateTimeString) => {
    if (!dateTimeString) return '-';
    return new Date(dateTimeString).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
  };

  return (
    <div className="space-y-6">
      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Filter className="h-5 w-5" />
            <span>Filter Attendance Records</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Search User</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Search by name or email..."
                  value={localFilters.userFilter}
                  onChange={(e) => handleFilterChange('userFilter', e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Status</label>
              <Select 
                value={localFilters.status} 
                onValueChange={(value) => handleFilterChange('status', value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="All statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All statuses</SelectItem>
                  <SelectItem value="present">Present</SelectItem>
                  <SelectItem value="absent">Absent</SelectItem>
                  <SelectItem value="late">Late</SelectItem>
                  <SelectItem value="half_day">Half Day</SelectItem>
                  <SelectItem value="leave">Leave</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {permissions.attendance_scope !== 'own' && (
              <div className="space-y-2">
                <label className="text-sm font-medium">Specific User</label>
                <Select 
                  value={localFilters.selectedUser} 
                  onValueChange={(value) => handleFilterChange('selectedUser', value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="All users" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">All users</SelectItem>
                    {users.map(user => (
                      <SelectItem key={user.id} value={user.id}>
                        {user.full_name} ({user.organizational_level})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="flex items-end space-x-2">
              <Button onClick={applyFilters} className="flex-1">
                <Filter className="h-4 w-4 mr-2" />
                Apply
              </Button>
              <Button variant="outline" onClick={clearFilters}>
                Clear
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Records Table */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="flex items-center space-x-2">
            <Users className="h-5 w-5" />
            <span>Attendance Records</span>
          </CardTitle>
          <div className="flex items-center space-x-2">
            <Badge variant="outline">
              {pagination.total} total records
            </Badge>
            <Button variant="default" size="sm" onClick={generateFromActivities}>
              <RefreshCw className="h-4 w-4 mr-2" />
              Update from Activities
            </Button>
            <Button variant="outline" size="sm" onClick={fetchRecords}>
              <RefreshCw className="h-4 w-4 mr-2" />
              Refresh
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-3">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="animate-pulse">
                  <div className="h-16 bg-gray-200 rounded-lg"></div>
                </div>
              ))}
            </div>
          ) : records.length === 0 ? (
            <div className="text-center py-8">
              <Calendar className="h-12 w-12 mx-auto text-gray-400 mb-4" />
              <p className="text-gray-500">No attendance records found</p>
              <p className="text-sm text-gray-400">Try adjusting your filters</p>
            </div>
          ) : (
            <div className="space-y-3">
              {records.map((record) => (
                <div key={record.id} className="border rounded-lg p-4 hover:bg-gray-50">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      <div className="flex items-center space-x-2">
                        {getStatusIcon(record.status)}
                        <Badge className={getStatusColor(record.status)}>
                          {record.status}
                        </Badge>
                      </div>
                      
                      <div>
                        <p className="font-medium text-gray-900">{record.user_name}</p>
                        <p className="text-sm text-gray-500">{record.user_email}</p>
                      </div>
                      
                      <div>
                        <p className="text-sm font-medium text-gray-900">
                          {new Date(record.attendance_date).toLocaleDateString('en-US', {
                            weekday: 'short',
                            month: 'short',
                            day: 'numeric'
                          })}
                        </p>
                        <p className="text-xs text-gray-500">{record.day_name}</p>
                      </div>
                    </div>

                    <div className="flex items-center space-x-6">
                      <div className="text-right">
                        <p className="text-sm font-medium text-gray-900">
                          Check In: {formatTime(record.check_in_time)}
                        </p>
                        <p className="text-sm text-gray-500">
                          Check Out: {formatTime(record.check_out_time)}
                        </p>
                      </div>

                      <div className="text-right">
                        <p className="text-sm font-medium text-gray-900">
                          First Activity: {formatDateTime(record.first_activity_time)}
                        </p>
                        <p className="text-sm text-gray-500">
                          Total Activities: {record.total_activities}
                        </p>
                      </div>

                      <div className="text-right">
                        <p className="text-sm text-gray-500">
                          {record.organizational_level?.replace('_', ' ')}
                        </p>
                        <p className="text-sm text-gray-500">
                          {record.team_name || record.branch_name || 'No team'}
                        </p>
                      </div>

                      {permissions.can_update_attendance && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => onUpdateAttendance(record)}
                        >
                          <Edit className="h-4 w-4 mr-2" />
                          Update
                        </Button>
                      )}
                    </div>
                  </div>

                  {record.notes && (
                    <div className="mt-3 pt-3 border-t">
                      <p className="text-sm text-gray-600">
                        <strong>Notes:</strong> {record.notes}
                      </p>
                    </div>
                  )}

                  {record.is_manually_updated && (
                    <div className="mt-2">
                      <Badge variant="outline" className="text-xs">
                        Manually Updated
                      </Badge>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Pagination */}
          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-between mt-6">
              <p className="text-sm text-gray-500">
                Showing {((pagination.page - 1) * pagination.limit) + 1} to {Math.min(pagination.page * pagination.limit, pagination.total)} of {pagination.total} records
              </p>
              
              <div className="flex items-center space-x-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handlePageChange(pagination.page - 1)}
                  disabled={pagination.page === 1}
                >
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </Button>
                
                <span className="text-sm text-gray-500">
                  Page {pagination.page} of {pagination.totalPages}
                </span>
                
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handlePageChange(pagination.page + 1)}
                  disabled={pagination.page === pagination.totalPages}
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default AttendanceRecords;
