// Reports Module - Main Component
// Comprehensive reporting system with role-based access and export capabilities

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/Badge';
import { 
  BarChart3, 
  FileText, 
  Download, 
  Calendar, 
  Users, 
  Building, 
  MapPin,
  TrendingUp,
  Filter,
  RefreshCw
} from 'lucide-react';
import ReportsDashboard from './ReportsDashboard';
import ActivitySummaryReport from './ActivitySummaryReport';
import PerformanceReport from './PerformanceReport';
import ZoneReport from './ZoneReport';
import BranchReport from './BranchReport';
import TeamReport from './TeamReport';
import AdvisorReport from './AdvisorReport';
import ExportCenter from './ExportCenter';
import DateRangeFilter from './DateRangeFilter';
import { useAuth } from '../../contexts/AuthContext';
import { toast } from 'react-hot-toast';

const ReportsModule = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [permissions, setPermissions] = useState(null);
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState({
    startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0]
  });
  const [filters, setFilters] = useState({});

  useEffect(() => {
    fetchUserPermissions();
  }, []);

  const fetchUserPermissions = async () => {
    try {
      const token = localStorage.getItem('token');
      console.log('🔍 Fetching report permissions...', { token: token ? 'exists' : 'missing' });
      
      const response = await fetch('/api/reports/permissions', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      console.log('📡 API Response:', { status: response.status, ok: response.ok });
      
      if (response.ok) {
        const data = await response.json();
        console.log('✅ Permissions data:', data);
        console.log('🔍 Detailed permissions:', {
          can_view_activities: data.data.can_view_activities,
          can_view_performance: data.data.can_view_performance,
          can_view_zones: data.data.can_view_zones,
          can_view_branches: data.data.can_view_branches,
          can_view_teams: data.data.can_view_teams,
          can_view_advisors: data.data.can_view_advisors,
          can_export: data.data.can_export,
          report_scope: data.data.report_scope
        });
        setPermissions(data.data);
      } else {
        const errorText = await response.text();
        console.error('❌ API Error:', { status: response.status, error: errorText });
        toast.error(`Failed to load report permissions: ${response.status}`);
        // Set empty permissions to prevent access denied screen
        setPermissions({});
      }
    } catch (error) {
      console.error('❌ Network Error:', error);
      toast.error('Network error loading report permissions');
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

  const getAvailableTabs = () => {
    if (!permissions) return [];

    const tabs = [
      { id: 'dashboard', label: 'Dashboard', icon: BarChart3, available: true }
    ];

    // Activity Summary - available to all with basic permissions
    if (permissions.can_view_activities) {
      tabs.push({ id: 'activities', label: 'Activity Summary', icon: FileText, available: true });
    }

    // Performance reports - requires specific permission
    if (permissions.can_view_performance) {
      tabs.push({ id: 'performance', label: 'Performance', icon: TrendingUp, available: true });
    }

    // Scope-based reports
    if (permissions.can_view_zones || permissions.report_scope === 'all' || permissions.report_scope === 'zone') {
      tabs.push({ id: 'zones', label: 'Zone Reports', icon: MapPin, available: true });
    }

    if (permissions.can_view_branches || ['all', 'zone', 'region', 'branch'].includes(permissions.report_scope)) {
      tabs.push({ id: 'branches', label: 'Branch Reports', icon: Building, available: true });
    }

    if (permissions.can_view_teams || ['all', 'zone', 'region', 'branch', 'team'].includes(permissions.report_scope)) {
      tabs.push({ id: 'teams', label: 'Team Reports', icon: Users, available: true });
    }

    // Advisor reports - available based on scope
    if (permissions.can_view_advisors || permissions.report_scope !== 'own' || permissions.organizational_level === 'advisor') {
      tabs.push({ id: 'advisors', label: 'Advisor Reports', icon: Users, available: true });
    }

    // Export center - available if user can export
    if (permissions.can_export) {
      tabs.push({ id: 'exports', label: 'Export Center', icon: Download, available: true });
    }

    return tabs.filter(tab => tab.available);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <RefreshCw className="h-8 w-8 animate-spin" />
        <span className="ml-2">Loading reports module...</span>
      </div>
    );
  }

  if (!permissions) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="text-center">
            <FileText className="h-12 w-12 mx-auto text-gray-400 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">Loading Error</h3>
            <p className="text-gray-500">Failed to load report permissions. Please check the console for details.</p>
            <Button onClick={fetchUserPermissions} className="mt-4">
              <RefreshCw className="h-4 w-4 mr-2" />
              Retry
            </Button>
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
          <h1 className="text-3xl font-bold text-gray-900">Reports</h1>
          <p className="text-gray-500">
            Comprehensive reporting and analytics dashboard
          </p>
        </div>
        
        <div className="flex items-center space-x-2">
          <Badge variant="outline" className="text-sm">
            Scope: {permissions.report_scope}
          </Badge>
          {permissions.can_export && (
            <Badge variant="secondary" className="text-sm">
              Export Enabled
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
                Showing data for: {permissions.report_scope}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Reports Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="grid w-full grid-cols-3 lg:grid-cols-6">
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
          <ReportsDashboard 
            permissions={permissions}
            filters={filters}
            dateRange={dateRange}
          />
        </TabsContent>

        {/* Activity Summary Tab */}
        {permissions.can_view_activities && (
          <TabsContent value="activities">
            <ActivitySummaryReport 
              permissions={permissions}
              filters={filters}
              onFilterChange={handleFilterChange}
            />
          </TabsContent>
        )}

        {/* Performance Tab */}
        {permissions.can_view_performance && (
          <TabsContent value="performance">
            <PerformanceReport 
              permissions={permissions}
              filters={filters}
              onFilterChange={handleFilterChange}
            />
          </TabsContent>
        )}

        {/* Zone Reports Tab */}
        {(permissions.report_scope === 'all' || permissions.report_scope === 'zone') && (
          <TabsContent value="zones">
            <ZoneReport 
              permissions={permissions}
              filters={filters}
              onFilterChange={handleFilterChange}
            />
          </TabsContent>
        )}

        {/* Branch Reports Tab */}
        {['all', 'zone', 'region', 'branch'].includes(permissions.report_scope) && (
          <TabsContent value="branches">
            <BranchReport 
              permissions={permissions}
              filters={filters}
              onFilterChange={handleFilterChange}
            />
          </TabsContent>
        )}

        {/* Team Reports Tab */}
        {['all', 'zone', 'region', 'branch', 'team'].includes(permissions.report_scope) && (
          <TabsContent value="teams">
            <TeamReport 
              permissions={permissions}
              filters={filters}
              onFilterChange={handleFilterChange}
            />
          </TabsContent>
        )}

        {/* Advisor Reports Tab */}
        {(permissions.report_scope !== 'own' || permissions.organizational_level === 'advisor') && (
          <TabsContent value="advisors">
            <AdvisorReport 
              permissions={permissions}
              filters={filters}
              onFilterChange={handleFilterChange}
            />
          </TabsContent>
        )}

        {/* Export Center Tab */}
        {permissions.can_export && (
          <TabsContent value="exports">
            <ExportCenter 
              permissions={permissions}
              filters={filters}
            />
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
};

export default ReportsModule;
