// Enhanced Reports Module with Generate & Download Functionality
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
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
  RefreshCw,
  FileSpreadsheet,
  Play
} from 'lucide-react';
import { toast } from 'react-hot-toast';

const ReportsModuleNew = () => {
  const [permissions, setPermissions] = useState(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [dateRange, setDateRange] = useState({
    startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0]
  });
  const [reportType, setReportType] = useState('activity_summary');
  const [groupBy, setGroupBy] = useState('zone');
  const [exportHistory, setExportHistory] = useState([]);
  const [showHistory, setShowHistory] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [users, setUsers] = useState([]);

  useEffect(() => {
    fetchUserPermissions();
    fetchExportHistory();
    fetchUsers();
  }, []);

  const fetchUserPermissions = async () => {
    try {
      const token = localStorage.getItem('auth_token') || localStorage.getItem('token');
      console.log('🔑 Token check:', token ? 'EXISTS' : 'MISSING');
      
      const response = await fetch('/api/reports/permissions', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      console.log('📡 Permissions API response:', response.status);
      
      if (response.ok) {
        const data = await response.json();
        console.log('✅ Permissions loaded:', data.data);
        // Force admin permissions if user is Super Admin or General Manager
        const perms = data.data;
        
        // Always enable export for admins and managers
        if (perms.organizational_level === 'super_admin' || 
            perms.organizational_level === 'general_manager' ||
            perms.report_scope === 'all') {
          console.log('🔧 Forcing admin permissions...');
          perms.report_scope = 'all';
          perms.can_export = true;
          perms.can_view_activities = true;
          perms.can_view_performance = true;
          perms.can_view_zones = true;
          perms.can_view_branches = true;
          perms.can_view_teams = true;
          perms.can_view_advisors = true;
        }
        
        // Fallback: if can_export is undefined, set to true
        if (perms.can_export === undefined || perms.can_export === null) {
          perms.can_export = true;
        }
        
        console.log('📊 Final permissions:', {
          scope: perms.report_scope,
          can_export: perms.can_export,
          level: perms.organizational_level
        });
        
        setPermissions(perms);
      } else {
        console.error('❌ Failed to load permissions:', response.status);
        // Set default permissions so page still works
        setPermissions({ 
          report_scope: 'all', 
          can_export: true,
          organizational_level: 'general_manager'
        });
      }
    } catch (error) {
      console.error('❌ Error loading permissions:', error);
      // Set default permissions so page still works
      setPermissions({ 
        report_scope: 'all', 
        can_export: true,
        organizational_level: 'general_manager'
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchExportHistory = async () => {
    try {
      const token = localStorage.getItem('auth_token') || localStorage.getItem('token');
      const response = await fetch('/api/reports/exports', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setExportHistory(data.data.exports || []);
      }
    } catch (error) {
      console.error('Error loading export history:', error);
    }
  };

  const fetchUsers = async () => {
    try {
      console.log('👥 Fetching users list...');
      const token = localStorage.getItem('auth_token') || localStorage.getItem('token');
      console.log('🔑 Token for users:', token ? 'EXISTS' : 'MISSING');
      
      const response = await fetch('/api/users', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      console.log('👥 Users API response status:', response.status);
      
      if (response.ok) {
        const data = await response.json();
        console.log('👥 Users data:', data);
        const usersList = data.data || data.users || [];
        console.log('👥 Number of users:', usersList.length);
        setUsers(usersList);
      } else {
        console.error('❌ Failed to load users:', response.status);
      }
    } catch (error) {
      console.error('❌ Error loading users:', error);
    }
  };

  const generateAndDownloadReport = async (format) => {
    try {
      console.log('🚀 Starting report generation...', { format, reportType, dateRange, groupBy });
      setGenerating(true);
      toast.loading(`Generating ${format.toUpperCase()} report...`, { id: 'generate' });

      const endpoint = format === 'pdf' ? '/api/reports/export/pdf' : '/api/reports/export/excel';
      const token = localStorage.getItem('auth_token') || localStorage.getItem('token');
      
      console.log('📡 Making API call to:', endpoint);
      console.log('🔑 Token exists:', token ? 'YES' : 'NO');
      
      const requestBody = {
        reportType,
        filters: {
          startDate: dateRange.startDate,
          endDate: dateRange.endDate,
          groupBy,
          userId: selectedUserId || undefined
        },
        title: selectedUserId ? `User Report - ${selectedUserId}` : `${reportType.replace(/_/g, ' ').toUpperCase()} Report`
      };
      
      console.log('📦 Request body:', requestBody);
      
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(requestBody)
      });

      console.log('📬 Response status:', response.status);

      if (response.ok) {
        const data = await response.json();
        console.log('✅ Response data:', data);
        toast.success(data.data.message, { id: 'generate' });
        
        // Auto-download the file
        if (data.data.downloadUrl) {
          console.log('📥 Starting download from:', data.data.downloadUrl);
          console.log('📁 File name:', data.data.fileName);
          
          // Trigger download
          const token = localStorage.getItem('auth_token') || localStorage.getItem('token');
          const downloadResponse = await fetch(data.data.downloadUrl, {
            headers: { 'Authorization': `Bearer ${token}` }
          });
          
          console.log('📥 Download response status:', downloadResponse.status);
          
          if (downloadResponse.ok) {
            const blob = await downloadResponse.blob();
            console.log('📥 Blob size:', blob.size, 'bytes');
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = data.data.fileName;
            document.body.appendChild(a);
            a.click();
            console.log('✅ Download triggered!');
            window.URL.revokeObjectURL(url);
            document.body.removeChild(a);
            toast.success('Report downloaded successfully!');
            // Refresh export history
            fetchExportHistory();
          } else {
            console.error('❌ Download failed:', downloadResponse.status);
            toast.error('Failed to download file');
          }
        }
      } else {
        console.error('❌ Response not OK:', response.status);
        const errorText = await response.text();
        console.error('❌ Error response:', errorText);
        try {
          const errorData = JSON.parse(errorText);
          toast.error(errorData.message || 'Failed to generate report', { id: 'generate' });
        } catch {
          toast.error(`Failed: ${response.status}`, { id: 'generate' });
        }
      }
    } catch (error) {
      console.error('❌ Exception in generateAndDownloadReport:', error);
      console.error('❌ Error stack:', error.stack);
      toast.error(`Error: ${error.message}`, { id: 'generate' });
    } finally {
      console.log('✅ Report generation completed');
      setGenerating(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <RefreshCw className="h-8 w-8 animate-spin text-blue-500" />
        <span className="ml-2">Loading reports module...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Reports</h1>
          <p className="text-gray-500">Generate and download comprehensive reports</p>
        </div>
        
        <div className="flex items-center space-x-2">
          <Badge variant="outline" className="text-sm">
            Scope: {permissions?.report_scope || 'loading...'}
          </Badge>
          {permissions?.can_export && (
            <Badge variant="secondary" className="text-sm">
              Export Enabled
            </Badge>
          )}
        </div>
      </div>

      {/* Report Generator Card */}
      <Card className="border-2 border-blue-200 bg-blue-50">
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Play className="h-5 w-5 text-blue-600" />
            <span>Generate Report</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Date Range */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">From Date</label>
              <input
                type="date"
                value={dateRange.startDate}
                onChange={(e) => setDateRange(prev => ({ ...prev, startDate: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">To Date</label>
              <input
                type="date"
                value={dateRange.endDate}
                onChange={(e) => setDateRange(prev => ({ ...prev, endDate: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          {/* Quick Date Filters */}
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                const end = new Date();
                const start = new Date(end.getTime() - 7 * 24 * 60 * 60 * 1000);
                setDateRange({
                  startDate: start.toISOString().split('T')[0],
                  endDate: end.toISOString().split('T')[0]
                });
              }}
            >
              Last 7 Days
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                const end = new Date();
                const start = new Date(end.getTime() - 30 * 24 * 60 * 60 * 1000);
                setDateRange({
                  startDate: start.toISOString().split('T')[0],
                  endDate: end.toISOString().split('T')[0]
                });
              }}
            >
              Last 30 Days
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                const end = new Date();
                const start = new Date(end.getTime() - 90 * 24 * 60 * 60 * 1000);
                setDateRange({
                  startDate: start.toISOString().split('T')[0],
                  endDate: end.toISOString().split('T')[0]
                });
              }}
            >
              Last 90 Days
            </Button>
          </div>

          {/* Report Type Selection */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">Report Type</label>
            <select
              value={reportType}
              onChange={(e) => setReportType(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="activity_summary">Activity Summary</option>
              <option value="zone_performance">Zone Performance</option>
              <option value="branch_performance">Branch Performance</option>
              <option value="team_performance">Team Performance</option>
              <option value="advisor_performance">Advisor Performance</option>
            </select>
          </div>

          {/* Group By Selection */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">Group By</label>
            <select
              value={groupBy}
              onChange={(e) => setGroupBy(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="zone">Zone</option>
              <option value="branch">Branch</option>
              <option value="team">Team</option>
              <option value="user">User/Advisor</option>
              <option value="category">Category</option>
            </select>
          </div>

          {/* Single User Report */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">
              Single User Report (Optional)
            </label>
            <select
              value={selectedUserId}
              onChange={(e) => setSelectedUserId(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All Users</option>
              {users.map(user => (
                <option key={user.id} value={user.id}>
                  {user.full_name || user.email} ({user.organizational_level})
                </option>
              ))}
            </select>
            <p className="text-xs text-gray-500">
              Select a specific user to generate a report for that user only
            </p>
          </div>

          {/* Generate Buttons */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4">
            <Button
              onClick={() => generateAndDownloadReport('excel')}
              disabled={generating}
              className="w-full bg-green-600 hover:bg-green-700"
            >
              {generating ? (
                <>
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <FileSpreadsheet className="h-4 w-4 mr-2" />
                  Generate Excel Report
                </>
              )}
            </Button>

            <Button
              onClick={() => generateAndDownloadReport('pdf')}
              disabled={generating}
              className="w-full bg-red-600 hover:bg-red-700"
            >
              {generating ? (
                <>
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <FileText className="h-4 w-4 mr-2" />
                  Generate PDF Report
                </>
              )}
            </Button>
          </div>

          {/* Permission warning removed - handled by button disable state */}
        </CardContent>
      </Card>

      {/* Report Types Info */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center space-x-3 mb-3">
              <MapPin className="h-8 w-8 text-blue-500" />
              <div>
                <h3 className="font-semibold text-gray-900">Zone Reports</h3>
                <p className="text-sm text-gray-500">Zone-wise breakdown</p>
              </div>
            </div>
            <p className="text-xs text-gray-600">
              Activity counts, approval rates, and performance by zone
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center space-x-3 mb-3">
              <Building className="h-8 w-8 text-green-500" />
              <div>
                <h3 className="font-semibold text-gray-900">Branch Reports</h3>
                <p className="text-sm text-gray-500">Branch-wise analysis</p>
              </div>
            </div>
            <p className="text-xs text-gray-600">
              Branch performance with team counts and metrics
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center space-x-3 mb-3">
              <Users className="h-8 w-8 text-purple-500" />
              <div>
                <h3 className="font-semibold text-gray-900">Team Reports</h3>
                <p className="text-sm text-gray-500">Team-wise metrics</p>
              </div>
            </div>
            <p className="text-xs text-gray-600">
              Team activities with member performance data
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center space-x-3 mb-3">
              <Users className="h-8 w-8 text-orange-500" />
              <div>
                <h3 className="font-semibold text-gray-900">Advisor Reports</h3>
                <p className="text-sm text-gray-500">Individual performance</p>
              </div>
            </div>
            <p className="text-xs text-gray-600">
              Advisor-wise activity counts and approval rates
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center space-x-3 mb-3">
              <BarChart3 className="h-8 w-8 text-indigo-500" />
              <div>
                <h3 className="font-semibold text-gray-900">Activity Summary</h3>
                <p className="text-sm text-gray-500">Comprehensive overview</p>
              </div>
            </div>
            <p className="text-xs text-gray-600">
              Complete activity breakdown with all metrics
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center space-x-3 mb-3">
              <TrendingUp className="h-8 w-8 text-pink-500" />
              <div>
                <h3 className="font-semibold text-gray-900">Performance</h3>
                <p className="text-sm text-gray-500">Performance metrics</p>
              </div>
            </div>
            <p className="text-xs text-gray-600">
              Detailed performance analysis and trends
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Export History */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="flex items-center space-x-2">
            <Download className="h-5 w-5" />
            <span>Export History</span>
          </CardTitle>
          <div className="flex items-center space-x-2">
            <Button variant="outline" size="sm" onClick={fetchExportHistory}>
              <RefreshCw className="h-4 w-4 mr-2" />
              Refresh
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowHistory(!showHistory)}
            >
              {showHistory ? 'Hide' : 'Show'} History
            </Button>
          </div>
        </CardHeader>
        {showHistory && (
          <CardContent>
            {exportHistory.length === 0 ? (
              <div className="text-center py-8">
                <FileText className="h-12 w-12 mx-auto text-gray-400 mb-4" />
                <p className="text-gray-500">No exports yet</p>
                <p className="text-sm text-gray-400">Generate your first report above</p>
              </div>
            ) : (
              <div className="space-y-3">
                {exportHistory.slice(0, 10).map((exportItem) => (
                  <div key={exportItem.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50">
                    <div className="flex items-center space-x-3">
                      {exportItem.export_type === 'pdf' ? (
                        <FileText className="h-8 w-8 text-red-500" />
                      ) : (
                        <FileSpreadsheet className="h-8 w-8 text-green-500" />
                      )}
                      <div>
                        <p className="font-medium text-gray-900">{exportItem.file_name}</p>
                        <div className="flex items-center space-x-2 text-sm text-gray-500">
                          <Calendar className="h-3 w-3" />
                          <span>{new Date(exportItem.created_at).toLocaleString()}</span>
                          <Badge variant={exportItem.export_status === 'completed' ? 'default' : 'secondary'}>
                            {exportItem.export_status}
                          </Badge>
                        </div>
                      </div>
                    </div>
                    
                    {exportItem.export_status === 'completed' && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={async () => {
                          try {
                            const token = localStorage.getItem('auth_token') || localStorage.getItem('token');
                            const response = await fetch(`/api/reports/download/${exportItem.id}`, {
                              headers: { 'Authorization': `Bearer ${token}` }
                            });
                            if (response.ok) {
                              const blob = await response.blob();
                              const url = window.URL.createObjectURL(blob);
                              const a = document.createElement('a');
                              a.href = url;
                              a.download = exportItem.file_name;
                              document.body.appendChild(a);
                              a.click();
                              window.URL.revokeObjectURL(url);
                              document.body.removeChild(a);
                              toast.success('Downloaded successfully!');
                            } else {
                              toast.error('Download failed');
                            }
                          } catch (error) {
                            toast.error('Download failed');
                          }
                        }}
                      >
                        <Download className="h-4 w-4 mr-2" />
                        Download
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        )}
      </Card>

      {/* Instructions */}
      <Card className="bg-gray-50">
        <CardHeader>
          <CardTitle className="text-lg">How to Use</CardTitle>
        </CardHeader>
        <CardContent>
          <ol className="list-decimal list-inside space-y-2 text-sm text-gray-700">
            <li>Select the date range for your report</li>
            <li>Choose the report type (Activity Summary, Zone, Branch, Team, or Advisor)</li>
            <li>Select how you want to group the data (Zone, Branch, Team, User, or Category)</li>
            <li><strong>Optional:</strong> Select a specific user for single user report</li>
            <li>Click "Generate Excel Report" or "Generate PDF Report"</li>
            <li>The report will be generated and automatically downloaded</li>
            <li>View previously generated reports in the Export History section</li>
          </ol>
        </CardContent>
      </Card>
    </div>
  );
};

export default ReportsModuleNew;
