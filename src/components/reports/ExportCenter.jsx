// Export Center - PDF and Excel Export Management
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select-new';
import { 
  Download, 
  FileText, 
  FileSpreadsheet, 
  Clock, 
  CheckCircle, 
  XCircle,
  Calendar,
  Filter,
  RefreshCw
} from 'lucide-react';
import { toast } from 'react-hot-toast';

const ExportCenter = ({ permissions, filters }) => {
  const [exportHistory, setExportHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportForm, setExportForm] = useState({
    reportType: 'activity_summary',
    exportType: 'excel',
    title: 'Activity Report',
    includeFilters: true
  });

  useEffect(() => {
    fetchExportHistory();
  }, []);

  const fetchExportHistory = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/reports/exports', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        setExportHistory(data.data.exports);
      } else {
        toast.error('Failed to load export history');
      }
    } catch (error) {
      console.error('Error fetching export history:', error);
      toast.error('Failed to load export history');
    } finally {
      setLoading(false);
    }
  };

  const handleExport = async () => {
    try {
      setExporting(true);
      
      const exportData = {
        reportType: exportForm.reportType,
        title: exportForm.title,
        filters: exportForm.includeFilters ? filters : {}
      };

      const endpoint = exportForm.exportType === 'pdf' 
        ? '/api/reports/export/pdf'
        : '/api/reports/export/excel';

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify(exportData)
      });

      if (response.ok) {
        const data = await response.json();
        toast.success(data.data.message);
        
        // Refresh export history
        fetchExportHistory();
        
        // Auto-download if available
        if (data.data.downloadUrl) {
          window.open(data.data.downloadUrl, '_blank');
        }
      } else {
        const errorData = await response.json();
        toast.error(errorData.message || 'Export failed');
      }
    } catch (error) {
      console.error('Error exporting report:', error);
      toast.error('Export failed');
    } finally {
      setExporting(false);
    }
  };

  const handleDownload = async (exportId) => {
    try {
      const response = await fetch(`/api/reports/download/${exportId}`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });

      if (response.ok) {
        // Create blob and download
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `report_${exportId}`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      } else {
        toast.error('Download failed');
      }
    } catch (error) {
      console.error('Error downloading file:', error);
      toast.error('Download failed');
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'pending':
        return <Clock className="h-4 w-4 text-yellow-500" />;
      case 'failed':
        return <XCircle className="h-4 w-4 text-red-500" />;
      default:
        return <Clock className="h-4 w-4 text-gray-500" />;
    }
  };

  const getStatusBadge = (status) => {
    const variants = {
      completed: 'default',
      pending: 'secondary',
      failed: 'destructive'
    };
    return (
      <Badge variant={variants[status] || 'outline'}>
        {status}
      </Badge>
    );
  };

  const reportTypes = [
    { value: 'activity_summary', label: 'Activity Summary' },
    { value: 'zone_performance', label: 'Zone Performance' },
    { value: 'branch_performance', label: 'Branch Performance' },
    { value: 'team_performance', label: 'Team Performance' },
    { value: 'advisor_performance', label: 'Advisor Performance' }
  ];

  return (
    <div className="space-y-6">
      {/* Export Form */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Download className="h-5 w-5" />
            <span>Create New Export</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="reportType">Report Type</Label>
              <Select 
                value={exportForm.reportType} 
                onValueChange={(value) => setExportForm(prev => ({ ...prev, reportType: value }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select report type" />
                </SelectTrigger>
                <SelectContent>
                  {reportTypes.map(type => (
                    <SelectItem key={type.value} value={type.value}>
                      {type.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="exportType">Export Format</Label>
              <Select 
                value={exportForm.exportType} 
                onValueChange={(value) => setExportForm(prev => ({ ...prev, exportType: value }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select format" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="excel">
                    <div className="flex items-center space-x-2">
                      <FileSpreadsheet className="h-4 w-4" />
                      <span>Excel (.xlsx)</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="pdf">
                    <div className="flex items-center space-x-2">
                      <FileText className="h-4 w-4" />
                      <span>PDF (.pdf)</span>
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="title">Report Title</Label>
            <Input
              id="title"
              value={exportForm.title}
              onChange={(e) => setExportForm(prev => ({ ...prev, title: e.target.value }))}
              placeholder="Enter report title"
            />
          </div>

          <div className="flex items-center space-x-2">
            <input
              type="checkbox"
              id="includeFilters"
              checked={exportForm.includeFilters}
              onChange={(e) => setExportForm(prev => ({ ...prev, includeFilters: e.target.checked }))}
              className="rounded border-gray-300"
            />
            <Label htmlFor="includeFilters">Include current filters in export</Label>
          </div>

          {exportForm.includeFilters && Object.keys(filters).length > 0 && (
            <div className="p-3 bg-blue-50 rounded-lg">
              <div className="flex items-center space-x-2 mb-2">
                <Filter className="h-4 w-4 text-blue-500" />
                <span className="text-sm font-medium text-blue-700">Active Filters:</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {Object.entries(filters).map(([key, value]) => (
                  <Badge key={key} variant="outline" className="text-xs">
                    {key}: {value}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          <Button 
            onClick={handleExport} 
            disabled={exporting}
            className="w-full"
          >
            {exporting ? (
              <>
                <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                Exporting...
              </>
            ) : (
              <>
                <Download className="h-4 w-4 mr-2" />
                Export Report
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      {/* Export History */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="flex items-center space-x-2">
            <Clock className="h-5 w-5" />
            <span>Export History</span>
          </CardTitle>
          <Button variant="outline" size="sm" onClick={fetchExportHistory}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-3">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="animate-pulse">
                  <div className="h-16 bg-gray-200 rounded-lg"></div>
                </div>
              ))}
            </div>
          ) : exportHistory.length === 0 ? (
            <div className="text-center py-8">
              <FileText className="h-12 w-12 mx-auto text-gray-400 mb-4" />
              <p className="text-gray-500">No exports yet</p>
              <p className="text-sm text-gray-400">Create your first export above</p>
            </div>
          ) : (
            <div className="space-y-3">
              {exportHistory.map((exportItem) => (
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
                        <span>•</span>
                        <span>{exportItem.exported_by_name}</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-3">
                    <div className="flex items-center space-x-2">
                      {getStatusIcon(exportItem.export_status)}
                      {getStatusBadge(exportItem.export_status)}
                    </div>
                    
                    {exportItem.export_status === 'completed' && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDownload(exportItem.id)}
                      >
                        <Download className="h-4 w-4 mr-2" />
                        Download
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Export Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-6 text-center">
            <FileSpreadsheet className="h-8 w-8 mx-auto text-green-500 mb-2" />
            <p className="text-2xl font-bold text-gray-900">
              {exportHistory.filter(e => e.export_type === 'excel').length}
            </p>
            <p className="text-sm text-gray-500">Excel Exports</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6 text-center">
            <FileText className="h-8 w-8 mx-auto text-red-500 mb-2" />
            <p className="text-2xl font-bold text-gray-900">
              {exportHistory.filter(e => e.export_type === 'pdf').length}
            </p>
            <p className="text-sm text-gray-500">PDF Exports</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6 text-center">
            <CheckCircle className="h-8 w-8 mx-auto text-blue-500 mb-2" />
            <p className="text-2xl font-bold text-gray-900">
              {exportHistory.filter(e => e.export_status === 'completed').length}
            </p>
            <p className="text-sm text-gray-500">Successful Exports</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default ExportCenter;
