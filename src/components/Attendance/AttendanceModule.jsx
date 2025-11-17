// Attendance Module - Main Component
// Comprehensive attendance tracking system with role-based access

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/Badge';
import { 
  Users, 
  Calendar, 
  Clock, 
  CheckCircle, 
  XCircle,
  AlertCircle,
  Filter,
  RefreshCw,
  Edit,
  Eye
} from 'lucide-react';
import AttendanceDashboard from './AttendanceDashboard';
import AttendanceRecords from './AttendanceRecords';
import AttendanceUpdate from './AttendanceUpdate';
import DateRangeFilter from '../Reports/DateRangeFilter';
import { useAuth } from '../../contexts/AuthContext';
import { toast } from 'react-hot-toast';

const AttendanceModule = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [permissions, setPermissions] = useState(null);
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState({
    startDate: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0]
  });
  const [filters, setFilters] = useState({});
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [showUpdateModal, setShowUpdateModal] = useState(false);

  useEffect(() => {
    fetchUserPermissions();
  }, []);

  const fetchUserPermissions = async () => {
    try {
      const token = localStorage.getItem('auth_token');
      console.log('🔍 Fetching attendance permissions...', { token: token ? 'exists' : 'missing' });
      
      const response = await fetch('/api/attendance/permissions', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      console.log('📡 Attendance API Response:', { status: response.status, ok: response.ok });
      
      if (response.ok) {
        const data = await response.json();
        console.log('✅ Attendance permissions data:', data);
        setPermissions(data.data);
      } else {
        const errorText = await response.text();
        console.error('❌ Attendance API Error:', { status: response.status, error: errorText });
        toast.error(`Failed to load attendance permissions: ${response.status}`);
        // Set empty permissions to prevent access denied screen
        setPermissions({});
      }
    } catch (error) {
      console.error('❌ Attendance Network Error:', error);
      toast.error('Network error loading attendance permissions');
      // Set empty permissions to prevent access denied screen
      setPermissions({});
    } finally {
      setLoading(false);
    }
  };

  const handleDateRangeChange = (newDateRange) => {
    setDateRange(newDateRange);
    setFilters(prev => ({
      ...prev,
      ...newDateRange
    }));
  };

  const handleFilterChange = (newFilters) => {
    setFilters(prev => ({
      ...prev,
      ...newFilters
    }));
  };

  const handleUpdateAttendance = (record) => {
    setSelectedRecord(record);
    setShowUpdateModal(true);
  };

  const handleUpdateSuccess = () => {
    setShowUpdateModal(false);
    setSelectedRecord(null);
    // Refresh data by triggering a re-fetch in child components
    window.dispatchEvent(new CustomEvent('attendanceUpdated'));
    toast.success('Attendance updated successfully');
  };

  const getAvailableTabs = () => {
    if (!permissions) return [];

    const tabs = [
      { id: 'dashboard', label: 'Dashboard', icon: Calendar, available: true }
    ];

    // Records view - available to all with view permissions
    if (permissions.can_view_attendance !== false) {
      tabs.push({ id: 'records', label: 'Attendance Records', icon: Users, available: true });
    }

    return tabs.filter(tab => tab.available);
  };

  const getScopeDescription = (scope) => {
    switch (scope) {
      case 'own': return 'Your attendance only';
      case 'team': return 'Your team\'s attendance';
      case 'branch': return 'Your branch\'s attendance';
      case 'region': return 'Regional attendance';
      case 'zone': return 'Zonal attendance';
      case 'all': return 'All organizational attendance';
      default: return 'Attendance access';
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'present': return 'bg-green-100 text-green-800';
      case 'absent': return 'bg-red-100 text-red-800';
      case 'late': return 'bg-yellow-100 text-yellow-800';
      case 'half_day': return 'bg-blue-100 text-blue-800';
      case 'leave': return 'bg-purple-100 text-purple-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'present': return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'absent': return <XCircle className="h-4 w-4 text-red-500" />;
      case 'late': return <AlertCircle className="h-4 w-4 text-yellow-500" />;
      case 'half_day': return <Clock className="h-4 w-4 text-blue-500" />;
      case 'leave': return <Calendar className="h-4 w-4 text-purple-500" />;
      default: return <Clock className="h-4 w-4 text-gray-500" />;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <RefreshCw className="h-8 w-8 animate-spin" />
        <span className="ml-2">Loading attendance module...</span>
      </div>
    );
  }

  if (!permissions) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="text-center">
            <Users className="h-12 w-12 mx-auto text-gray-400 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">Loading Error</h3>
            <p className="text-gray-500">Failed to load attendance permissions. Please check the console for details.</p>
            <Button onClick={fetchUserPermissions} className="mt-4">
              <RefreshCw className="h-4 w-4 mr-2" />
              Retry
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (permissions.can_view_attendance === false) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="text-center">
            <Users className="h-12 w-12 mx-auto text-gray-400 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">Access Denied</h3>
            <p className="text-gray-500">You don't have permission to access the attendance module.</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const availableTabs = getAvailableTabs();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Attendance</h1>
          <p className="text-gray-500">
            Track and manage attendance records
          </p>
        </div>
        
        <div className="flex items-center space-x-2">
          <Badge variant="outline" className="text-sm">
            {getScopeDescription(permissions.attendance_scope)}
          </Badge>
          {permissions.can_update_attendance && (
            <Badge variant="secondary" className="text-sm flex items-center space-x-1">
              <Edit className="h-3 w-3" />
              <span>Can Update</span>
            </Badge>
          )}
          {!permissions.can_update_attendance && (
            <Badge variant="outline" className="text-sm flex items-center space-x-1">
              <Eye className="h-3 w-3" />
              <span>View Only</span>
            </Badge>
          )}
        </div>
      </div>

      {/* Date Range Filter */}
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Calendar className="h-5 w-5 text-gray-500" />
              <DateRangeFilter
                dateRange={dateRange}
                onChange={handleDateRangeChange}
              />
            </div>
            
            <div className="flex items-center space-x-2">
              <Filter className="h-4 w-4 text-gray-500" />
              <span className="text-sm text-gray-500">
                Scope: {permissions.attendance_scope}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Attendance Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="grid w-full grid-cols-2">
          {availableTabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <TabsTrigger 
                key={tab.id} 
                value={tab.id}
                className="flex items-center space-x-2"
              >
                <Icon className="h-4 w-4" />
                <span className="hidden sm:inline">{tab.label}</span>
              </TabsTrigger>
            );
          })}
        </TabsList>

        {/* Dashboard Tab */}
        <TabsContent value="dashboard">
          <AttendanceDashboard 
            permissions={permissions}
            filters={filters}
            dateRange={dateRange}
            getStatusColor={getStatusColor}
            getStatusIcon={getStatusIcon}
          />
        </TabsContent>

        {/* Records Tab */}
        {permissions.can_view_attendance !== false && (
          <TabsContent value="records">
            <AttendanceRecords 
              permissions={permissions}
              filters={filters}
              onFilterChange={handleFilterChange}
              onUpdateAttendance={handleUpdateAttendance}
              getStatusColor={getStatusColor}
              getStatusIcon={getStatusIcon}
            />
          </TabsContent>
        )}
      </Tabs>

      {/* Update Modal */}
      {showUpdateModal && selectedRecord && (
        <AttendanceUpdate
          record={selectedRecord}
          permissions={permissions}
          onClose={() => setShowUpdateModal(false)}
          onSuccess={handleUpdateSuccess}
          getStatusColor={getStatusColor}
          getStatusIcon={getStatusIcon}
        />
      )}
    </div>
  );
};

export default AttendanceModule;
