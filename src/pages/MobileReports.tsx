/**
 * Mobile Reports - Android Optimized Interface
 * Touch-friendly reporting module for mobile devices
 */

import React, { useState, useEffect } from 'react';
import {
  FileText,
  Filter,
  BarChart3,
  FileSpreadsheet,
  RefreshCw,
  Trash2,
  ChevronRight,
  X,
  TrendingUp,
  CheckCircle,
} from 'lucide-react';
import { reportService, Report, ReportFilters } from '../lib/report.service';

export const MobileReports: React.FC = () => {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [selectedReport, setSelectedReport] = useState<Report | null>(null);
  const [showNewReport, setShowNewReport] = useState(false);
  const [showFilters, setShowFilters] = useState(false);

  // Report generation form
  const [reportForm, setReportForm] = useState({
    title: '',
    description: '',
    report_type: 'activity_summary' as Report['report_type'],
    filters: {
      period_type: 'this_month' as ReportFilters['period_type'],
      category: undefined as ReportFilters['category'],
      status: undefined as ReportFilters['status'],
      date_from: '',
      date_to: '',
    },
  });

  useEffect(() => {
    loadReports();
  }, []);

  const loadReports = async () => {
    setLoading(true);
    try {
      const response = await reportService.getReports({ limit: 50 });
      setReports(response.reports);
    } catch (error) {
      console.error('Error loading reports:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateReport = async () => {
    if (!reportForm.title.trim()) {
      alert('Please enter a report title');
      return;
    }

    setGenerating(true);
    try {
      // Apply predefined date range
      let filters = { ...reportForm.filters };
      if (filters.period_type && filters.period_type !== 'custom') {
        const predefinedRange = reportService
          .getPredefinedDateRanges()
          .find((r) => r.value === filters.period_type);
        if (predefinedRange) {
          const dates = predefinedRange.getDates();
          filters.date_from = dates.date_from;
          filters.date_to = dates.date_to;
        }
      }

      const result = await reportService.generateReport({
        title: reportForm.title,
        description: reportForm.description,
        report_type: reportForm.report_type,
        filters,
      });

      setReports([result.report, ...reports]);
      setShowNewReport(false);
      setSelectedReport(result.report);
      alert('Report generated successfully!');

      // Reset form
      setReportForm({
        title: '',
        description: '',
        report_type: 'activity_summary',
        filters: {
          period_type: 'this_month',
          category: undefined,
          status: undefined,
          date_from: '',
          date_to: '',
        },
      });
    } catch (error: any) {
      alert(error.message);
    } finally {
      setGenerating(false);
    }
  };

  const handleExportReport = async (reportId: string, format: 'pdf' | 'excel') => {
    try {
      await reportService.exportReport(reportId, format);
      alert(`Report exported as ${format.toUpperCase()}!`);
      loadReports();
    } catch (error: any) {
      alert(error.message);
    }
  };

  const handleDeleteReport = async (reportId: string) => {
    if (!confirm('Delete this report?')) return;

    try {
      await reportService.deleteReport(reportId);
      setReports(reports.filter((r) => r.id !== reportId));
      if (selectedReport?.id === reportId) {
        setSelectedReport(null);
      }
      alert('Report deleted successfully');
    } catch (error: any) {
      alert(error.message);
    }
  };

  const handleViewReport = async (reportId: string) => {
    try {
      const report = await reportService.getReport(reportId);
      setSelectedReport(report);
    } catch (error: any) {
      alert(error.message);
    }
  };

  // Report Types for quick selection
  const quickReportTypes = [
    { value: 'activity_summary', label: 'Activity Summary', icon: FileText },
    { value: 'team_performance', label: 'Team Performance', icon: TrendingUp },
    { value: 'advisor_performance', label: 'My Performance', icon: BarChart3 },
  ];

  // Quick date ranges
  const quickDateRanges = [
    { label: 'Today', value: 'today' },
    { label: 'This Week', value: 'this_week' },
    { label: 'This Month', value: 'this_month' },
    { label: 'Custom', value: 'custom' },
  ];

  // Render Report List View
  if (!selectedReport && !showNewReport) {
    return (
      <div className="min-h-screen bg-gray-50">
        {/* Mobile Header */}
        <div className="bg-blue-600 text-white p-4 sticky top-0 z-10 shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-bold">Reports</h1>
              <p className="text-sm text-blue-100">Activity Analytics</p>
            </div>
            <button
              onClick={loadReports}
              className="p-2 hover:bg-blue-700 rounded-lg transition-colors"
            >
              <RefreshCw className={`w-6 h-6 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* New Report Button */}
        <div className="p-4">
          <button
            onClick={() => setShowNewReport(true)}
            className="w-full bg-blue-600 text-white py-4 rounded-xl font-semibold flex items-center justify-center gap-2 active:bg-blue-700 transition-colors shadow-lg"
          >
            <FileText className="w-6 h-6" />
            Generate New Report
          </button>
        </div>

        {/* Reports List */}
        <div className="p-4 space-y-3">
          {loading ? (
            <div className="text-center py-12 text-gray-500">
              <RefreshCw className="w-12 h-12 mx-auto mb-4 animate-spin text-blue-600" />
              <p>Loading reports...</p>
            </div>
          ) : reports.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              <BarChart3 className="w-16 h-16 mx-auto mb-4 text-gray-300" />
              <p>No reports yet</p>
              <p className="text-sm mt-1">Generate your first report to get started</p>
            </div>
          ) : (
            reports.map((report) => (
              <div
                key={report.id}
                onClick={() => handleViewReport(report.id)}
                className="bg-white rounded-xl p-4 shadow-sm active:shadow-md transition-shadow"
              >
                <div className="flex items-start justify-between mb-2">
                  <div className="flex-1">
                    <h3 className="font-semibold text-gray-900 mb-1">{report.title}</h3>
                    <p className="text-sm text-gray-600">
                      {new Date(report.generated_at).toLocaleDateString()}
                    </p>
                  </div>
                  <ChevronRight className="w-5 h-5 text-gray-400 flex-shrink-0 mt-1" />
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs px-2 py-1 bg-blue-100 text-blue-700 rounded-full">
                    {report.report_type.replace('_', ' ')}
                  </span>
                  {report.status === 'completed' && (
                    <span className="text-xs px-2 py-1 bg-green-100 text-green-700 rounded-full flex items-center gap-1">
                      <CheckCircle className="w-3 h-3" />
                      Completed
                    </span>
                  )}
                  {report.export_count > 0 && (
                    <span className="text-xs px-2 py-1 bg-gray-100 text-gray-700 rounded-full">
                      Exported {report.export_count}x
                    </span>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    );
  }

  // Render New Report Form
  if (showNewReport) {
    return (
      <div className="min-h-screen bg-gray-50">
        {/* Header */}
        <div className="bg-blue-600 text-white p-4 sticky top-0 z-10 shadow-lg">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setShowNewReport(false)}
                className="p-2 hover:bg-blue-700 rounded-lg"
              >
                <X className="w-6 h-6" />
              </button>
              <h1 className="text-xl font-bold">New Report</h1>
            </div>
          </div>
        </div>

        <div className="p-4 space-y-4">
          {/* Report Title */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Report Title *
            </label>
            <input
              type="text"
              value={reportForm.title}
              onChange={(e) => setReportForm({ ...reportForm, title: e.target.value })}
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent text-base"
              placeholder="e.g., Monthly Performance Report"
            />
          </div>

          {/* Quick Report Type Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Report Type</label>
            <div className="grid grid-cols-1 gap-2">
              {quickReportTypes.map((type) => {
                const Icon = type.icon;
                return (
                  <button
                    key={type.value}
                    onClick={() =>
                      setReportForm({
                        ...reportForm,
                        report_type: type.value as Report['report_type'],
                      })
                    }
                    className={`p-4 rounded-xl border-2 transition-all flex items-center gap-3 ${
                      reportForm.report_type === type.value
                        ? 'border-blue-500 bg-blue-50'
                        : 'border-gray-200 bg-white'
                    }`}
                  >
                    <Icon className={`w-6 h-6 ${reportForm.report_type === type.value ? 'text-blue-600' : 'text-gray-400'}`} />
                    <span className={`font-medium ${reportForm.report_type === type.value ? 'text-blue-900' : 'text-gray-700'}`}>
                      {type.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quick Date Range */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Date Range</label>
            <div className="grid grid-cols-2 gap-2">
              {quickDateRanges.map((range) => (
                <button
                  key={range.value}
                  onClick={() =>
                    setReportForm({
                      ...reportForm,
                      filters: {
                        ...reportForm.filters,
                        period_type: range.value as ReportFilters['period_type'],
                      },
                    })
                  }
                  className={`py-3 rounded-xl border-2 transition-all font-medium ${
                    reportForm.filters.period_type === range.value
                      ? 'border-blue-500 bg-blue-50 text-blue-900'
                      : 'border-gray-200 bg-white text-gray-700'
                  }`}
                >
                  {range.label}
                </button>
              ))}
            </div>

            {reportForm.filters.period_type === 'custom' && (
              <div className="mt-3 space-y-2">
                <div>
                  <label className="block text-xs text-gray-600 mb-1">From Date</label>
                  <input
                    type="date"
                    value={reportForm.filters.date_from}
                    onChange={(e) =>
                      setReportForm({
                        ...reportForm,
                        filters: { ...reportForm.filters, date_from: e.target.value },
                      })
                    }
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl text-base"
                  />
                </div>
                <div>
                  <label className="block text-xs text-gray-600 mb-1">To Date</label>
                  <input
                    type="date"
                    value={reportForm.filters.date_to}
                    onChange={(e) =>
                      setReportForm({
                        ...reportForm,
                        filters: { ...reportForm.filters, date_to: e.target.value },
                      })
                    }
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl text-base"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Optional Filters */}
          <div>
            <button
              onClick={() => setShowFilters(!showFilters)}
              className="w-full py-3 px-4 bg-gray-100 rounded-xl font-medium text-gray-700 flex items-center justify-between"
            >
              <span>Additional Filters</span>
              <Filter className="w-5 h-5" />
            </button>

            {showFilters && (
              <div className="mt-3 space-y-3 p-4 bg-white rounded-xl border border-gray-200">
                {/* Category */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Category
                  </label>
                  <select
                    value={reportForm.filters.category || ''}
                    onChange={(e) =>
                      setReportForm({
                        ...reportForm,
                        filters: {
                          ...reportForm.filters,
                          category: e.target.value as ReportFilters['category'],
                        },
                      })
                    }
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl text-base"
                  >
                    <option value="">All Categories</option>
                    <option value="new_business">New Business</option>
                    <option value="recruitment">Recruitment</option>
                    <option value="management">Management</option>
                  </select>
                </div>

                {/* Status */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Status</label>
                  <select
                    value={reportForm.filters.status || ''}
                    onChange={(e) =>
                      setReportForm({
                        ...reportForm,
                        filters: {
                          ...reportForm.filters,
                          status: e.target.value as ReportFilters['status'],
                        },
                      })
                    }
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl text-base"
                  >
                    <option value="">All Statuses</option>
                    <option value="draft">Draft</option>
                    <option value="pending">Pending</option>
                    <option value="approved">Approved</option>
                    <option value="rejected">Rejected</option>
                  </select>
                </div>
              </div>
            )}
          </div>

          {/* Generate Button */}
          <div className="sticky bottom-0 pt-4 pb-4 bg-gray-50">
            <button
              onClick={handleGenerateReport}
              disabled={!reportForm.title || generating}
              className="w-full bg-blue-600 text-white py-4 rounded-xl font-semibold disabled:bg-gray-300 disabled:cursor-not-allowed active:bg-blue-700 transition-colors shadow-lg"
            >
              {generating ? 'Generating Report...' : 'Generate Report'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Render Report Details View
  if (selectedReport) {
    const stats = selectedReport.report_data?.statistics;

    return (
      <div className="min-h-screen bg-gray-50">
        {/* Header */}
        <div className="bg-blue-600 text-white p-4 sticky top-0 z-10 shadow-lg">
          <div className="flex items-center gap-3 mb-3">
            <button
              onClick={() => setSelectedReport(null)}
              className="p-2 hover:bg-blue-700 rounded-lg"
            >
              <X className="w-6 h-6" />
            </button>
            <div className="flex-1">
              <h1 className="text-lg font-bold">{selectedReport.title}</h1>
              <p className="text-sm text-blue-100">
                {new Date(selectedReport.generated_at).toLocaleDateString()}
              </p>
            </div>
            <button
              onClick={() => handleDeleteReport(selectedReport.id)}
              className="p-2 hover:bg-blue-700 rounded-lg"
            >
              <Trash2 className="w-5 h-5" />
            </button>
          </div>

          {/* Export Buttons */}
          <div className="flex gap-2">
            <button
              onClick={() => handleExportReport(selectedReport.id, 'pdf')}
              className="flex-1 bg-red-600 hover:bg-red-700 text-white py-3 rounded-lg font-medium flex items-center justify-center gap-2 active:bg-red-700 transition-colors"
            >
              <FileText className="w-5 h-5" />
              PDF
            </button>
            <button
              onClick={() => handleExportReport(selectedReport.id, 'excel')}
              className="flex-1 bg-green-600 hover:bg-green-700 text-white py-3 rounded-lg font-medium flex items-center justify-center gap-2 active:bg-green-700 transition-colors"
            >
              <FileSpreadsheet className="w-5 h-5" />
              Excel
            </button>
          </div>
        </div>

        {/* Statistics Cards */}
        {stats && (
          <div className="p-4 space-y-4">
            {/* Summary Stats */}
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-blue-50 p-4 rounded-xl">
                <div className="text-sm text-gray-600 mb-1">Total</div>
                <div className="text-2xl font-bold text-blue-600">{stats.total_activities}</div>
              </div>
              <div className="bg-green-50 p-4 rounded-xl">
                <div className="text-sm text-gray-600 mb-1">Approved</div>
                <div className="text-2xl font-bold text-green-600">{stats.approved_count}</div>
              </div>
              <div className="bg-yellow-50 p-4 rounded-xl">
                <div className="text-sm text-gray-600 mb-1">Pending</div>
                <div className="text-2xl font-bold text-yellow-600">{stats.pending_count}</div>
              </div>
              <div className="bg-red-50 p-4 rounded-xl">
                <div className="text-sm text-gray-600 mb-1">Rejected</div>
                <div className="text-2xl font-bold text-red-600">{stats.rejected_count}</div>
              </div>
            </div>

            {/* Detailed Breakdowns */}
            {Object.keys(stats.by_category).length > 0 && (
              <div className="bg-white rounded-xl p-4 shadow-sm">
                <h3 className="font-semibold text-gray-900 mb-3">By Category</h3>
                <div className="space-y-2">
                  {Object.entries(stats.by_category).map(([category, count]) => (
                    <div key={category} className="flex justify-between items-center">
                      <span className="text-gray-700 capitalize">
                        {category.replace('_', ' ')}
                      </span>
                      <span className="font-semibold text-blue-600">{count}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {Object.keys(stats.by_team).length > 0 && (
              <div className="bg-white rounded-xl p-4 shadow-sm">
                <h3 className="font-semibold text-gray-900 mb-3">By Team</h3>
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {Object.entries(stats.by_team).map(([team, count]) => (
                    <div key={team} className="flex justify-between items-center">
                      <span className="text-gray-700">{team}</span>
                      <span className="font-semibold text-blue-600">{count}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Activities List */}
            {selectedReport.report_data && selectedReport.report_data.activities.length > 0 && (
              <div className="bg-white rounded-xl p-4 shadow-sm">
                <h3 className="font-semibold text-gray-900 mb-3">Recent Activities</h3>
                <div className="space-y-3">
                  {selectedReport.report_data.activities.slice(0, 20).map((activity: any, index: number) => (
                    <div key={index} className="border-b border-gray-100 pb-3 last:border-0">
                      <div className="flex justify-between items-start mb-1">
                        <h4 className="font-medium text-gray-900 text-sm flex-1">
                          {activity.title}
                        </h4>
                        <span
                          className={`text-xs px-2 py-1 rounded-full flex-shrink-0 ml-2 ${
                            activity.status === 'approved'
                              ? 'bg-green-100 text-green-800'
                              : activity.status === 'pending'
                              ? 'bg-yellow-100 text-yellow-800'
                              : activity.status === 'rejected'
                              ? 'bg-red-100 text-red-800'
                              : 'bg-gray-100 text-gray-800'
                          }`}
                        >
                          {activity.status}
                        </span>
                      </div>
                      <div className="text-xs text-gray-600">
                        <div>{activity.user_name}</div>
                        <div>{new Date(activity.created_at).toLocaleDateString()}</div>
                      </div>
                    </div>
                  ))}
                </div>
                {selectedReport.report_data.activities.length > 20 && (
                  <div className="text-center text-sm text-gray-600 mt-3 pt-3 border-t">
                    Showing first 20 of {selectedReport.report_data.activities.length} activities
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  return null;
};
