/**
 * Reports Page - Web Interface
 * Comprehensive reporting module for activity analysis with export capabilities
 */

import React, { useState, useEffect } from 'react';
import {
  FileText,
  Download,
  Filter,
  Calendar,
  Users,
  Building2,
  MapPin,
  UserCheck,
  TrendingUp,
  BarChart3,
  FileSpreadsheet,
  RefreshCw,
  Trash2,
  Eye,
  Share2,
  ChevronDown,
  X,
} from 'lucide-react';
import { reportService, Report, ReportFilters, ReportStatistics } from '../lib/report.service';
import { useAuth } from '../contexts/AuthContext';

export const Reports: React.FC = () => {
  const { user } = useAuth();
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [selectedReport, setSelectedReport] = useState<Report | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);

  // Filter options
  const [teams, setTeams] = useState<any[]>([]);
  const [branches, setBranches] = useState<any[]>([]);
  const [zones, setZones] = useState<any[]>([]);
  const [advisors, setAdvisors] = useState<any[]>([]);

  // Report generation form
  const [reportForm, setReportForm] = useState({
    title: '',
    description: '',
    report_type: 'activity_summary' as Report['report_type'],
    filters: {
      team_ids: [] as string[],
      branch_ids: [] as string[],
      zone_ids: [] as string[],
      advisor_ids: [] as string[],
      category: undefined as ReportFilters['category'],
      status: undefined as ReportFilters['status'],
      period_type: 'this_month' as ReportFilters['period_type'],
      date_from: '',
      date_to: '',
    },
  });

  useEffect(() => {
    loadReports();
    loadFilterOptions();
  }, []);

  const loadReports = async () => {
    setLoading(true);
    try {
      const response = await reportService.getReports({ limit: 100 });
      setReports(response.reports);
    } catch (error) {
      console.error('Error loading reports:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadFilterOptions = async () => {
    try {
      const [teamsData, branchesData, zonesData, advisorsData] = await Promise.all([
        reportService.getAvailableTeams(),
        reportService.getAvailableBranches(),
        reportService.getAvailableZones(),
        reportService.getAvailableAdvisors(),
      ]);
      setTeams(teamsData);
      setBranches(branchesData);
      setZones(zonesData);
      setAdvisors(advisorsData);
    } catch (error) {
      console.error('Error loading filter options:', error);
    }
  };

  const handleGenerateReport = async () => {
    setGenerating(true);
    try {
      // Apply predefined date range if period_type is set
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
      setShowReportModal(false);
      setSelectedReport(result.report);

      // Reset form
      setReportForm({
        title: '',
        description: '',
        report_type: 'activity_summary',
        filters: {
          team_ids: [],
          branch_ids: [],
          zone_ids: [],
          advisor_ids: [],
          category: undefined,
          status: undefined,
          period_type: 'this_month',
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
      const result = await reportService.exportReport(reportId, format);
      alert(result.message);
      // Optionally trigger download
      reportService.downloadFile(result.download_url);
      loadReports(); // Refresh to update export count
    } catch (error: any) {
      alert(error.message);
    }
  };

  const handleDeleteReport = async (reportId: string) => {
    if (!confirm('Are you sure you want to delete this report?')) return;

    try {
      await reportService.deleteReport(reportId);
      setReports(reports.filter((r) => r.id !== reportId));
      if (selectedReport?.id === reportId) {
        setSelectedReport(null);
      }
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

  const reportTypes = [
    { value: 'activity_summary', label: 'Activity Summary' },
    { value: 'team_performance', label: 'Team Performance' },
    { value: 'branch_performance', label: 'Branch Performance' },
    { value: 'zone_performance', label: 'Zone Performance' },
    { value: 'advisor_performance', label: 'Advisor Performance' },
    { value: 'custom', label: 'Custom Report' },
  ];

  const renderStatistics = (stats: ReportStatistics) => {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-blue-50 p-4 rounded-lg">
          <div className="text-sm text-gray-600">Total Activities</div>
          <div className="text-2xl font-bold text-blue-600">{stats.total_activities}</div>
        </div>
        <div className="bg-green-50 p-4 rounded-lg">
          <div className="text-sm text-gray-600">Approved</div>
          <div className="text-2xl font-bold text-green-600">{stats.approved_count}</div>
        </div>
        <div className="bg-yellow-50 p-4 rounded-lg">
          <div className="text-sm text-gray-600">Pending</div>
          <div className="text-2xl font-bold text-yellow-600">{stats.pending_count}</div>
        </div>
        <div className="bg-red-50 p-4 rounded-lg">
          <div className="text-sm text-gray-600">Rejected</div>
          <div className="text-2xl font-bold text-red-600">{stats.rejected_count}</div>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                <BarChart3 className="w-8 h-8 text-blue-600" />
                Reports & Analytics
              </h1>
              <p className="text-gray-600 mt-1">
                Generate comprehensive activity reports with advanced filtering
              </p>
            </div>
            <button
              onClick={() => setShowReportModal(true)}
              className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-medium flex items-center gap-2 transition-colors"
            >
              <FileText className="w-5 h-5" />
              Generate New Report
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Reports List */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg shadow-sm p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-gray-900">Recent Reports</h2>
                <button
                  onClick={loadReports}
                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                  title="Refresh"
                >
                  <RefreshCw className="w-4 h-4 text-gray-600" />
                </button>
              </div>

              {loading ? (
                <div className="text-center py-8 text-gray-500">Loading reports...</div>
              ) : reports.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  No reports generated yet
                </div>
              ) : (
                <div className="space-y-2 max-h-[600px] overflow-y-auto">
                  {reports.map((report) => (
                    <div
                      key={report.id}
                      onClick={() => handleViewReport(report.id)}
                      className={`p-4 rounded-lg border cursor-pointer transition-all ${
                        selectedReport?.id === report.id
                          ? 'border-blue-500 bg-blue-50'
                          : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <h3 className="font-medium text-gray-900 text-sm">{report.title}</h3>
                          <p className="text-xs text-gray-500 mt-1">
                            {new Date(report.generated_at).toLocaleDateString()}
                          </p>
                          <div className="flex items-center gap-2 mt-2">
                            <span className="text-xs px-2 py-1 bg-gray-100 text-gray-700 rounded">
                              {report.report_type.replace('_', ' ')}
                            </span>
                            {report.status === 'completed' && (
                              <span className="text-xs px-2 py-1 bg-green-100 text-green-700 rounded">
                                Completed
                              </span>
                            )}
                          </div>
                        </div>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteReport(report.id);
                          }}
                          className="p-1 hover:bg-red-100 rounded transition-colors"
                        >
                          <Trash2 className="w-4 h-4 text-red-600" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Report Details/Preview */}
          <div className="lg:col-span-2">
            {selectedReport ? (
              <div className="bg-white rounded-lg shadow-sm p-6">
                {/* Report Header */}
                <div className="border-b pb-4 mb-6">
                  <div className="flex justify-between items-start">
                    <div>
                      <h2 className="text-xl font-bold text-gray-900">{selectedReport.title}</h2>
                      {selectedReport.description && (
                        <p className="text-gray-600 mt-1">{selectedReport.description}</p>
                      )}
                      <div className="flex items-center gap-4 mt-3 text-sm text-gray-500">
                        <span>Generated: {new Date(selectedReport.generated_at).toLocaleString()}</span>
                        <span>By: {selectedReport.generated_by_name}</span>
                        {selectedReport.export_count > 0 && (
                          <span>Exported: {selectedReport.export_count} times</span>
                        )}
                      </div>
                    </div>
                    <button
                      onClick={() => setSelectedReport(null)}
                      className="p-2 hover:bg-gray-100 rounded-lg"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  {/* Export Buttons */}
                  <div className="flex gap-2 mt-4">
                    <button
                      onClick={() => handleExportReport(selectedReport.id, 'pdf')}
                      className="flex items-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors"
                    >
                      <FileText className="w-4 h-4" />
                      Export as PDF
                    </button>
                    <button
                      onClick={() => handleExportReport(selectedReport.id, 'excel')}
                      className="flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors"
                    >
                      <FileSpreadsheet className="w-4 h-4" />
                      Export as Excel
                    </button>
                  </div>
                </div>

                {/* Report Data */}
                {selectedReport.report_data && (
                  <div>
                    {/* Statistics */}
                    {renderStatistics(selectedReport.report_data.statistics)}

                    {/* Detailed Breakdowns */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                      {/* By Status */}
                      {Object.keys(selectedReport.report_data.statistics.by_status).length > 0 && (
                        <div className="border rounded-lg p-4">
                          <h3 className="font-semibold text-gray-900 mb-3">By Status</h3>
                          <div className="space-y-2">
                            {Object.entries(selectedReport.report_data.statistics.by_status).map(
                              ([status, count]) => (
                                <div key={status} className="flex justify-between items-center">
                                  <span className="text-gray-700 capitalize">{status}</span>
                                  <span className="font-semibold">{count}</span>
                                </div>
                              )
                            )}
                          </div>
                        </div>
                      )}

                      {/* By Category */}
                      {Object.keys(selectedReport.report_data.statistics.by_category).length > 0 && (
                        <div className="border rounded-lg p-4">
                          <h3 className="font-semibold text-gray-900 mb-3">By Category</h3>
                          <div className="space-y-2">
                            {Object.entries(selectedReport.report_data.statistics.by_category).map(
                              ([category, count]) => (
                                <div key={category} className="flex justify-between items-center">
                                  <span className="text-gray-700 capitalize">
                                    {category.replace('_', ' ')}
                                  </span>
                                  <span className="font-semibold">{count}</span>
                                </div>
                              )
                            )}
                          </div>
                        </div>
                      )}

                      {/* By Team */}
                      {Object.keys(selectedReport.report_data.statistics.by_team).length > 0 && (
                        <div className="border rounded-lg p-4">
                          <h3 className="font-semibold text-gray-900 mb-3">By Team</h3>
                          <div className="space-y-2 max-h-60 overflow-y-auto">
                            {Object.entries(selectedReport.report_data.statistics.by_team).map(
                              ([team, count]) => (
                                <div key={team} className="flex justify-between items-center">
                                  <span className="text-gray-700">{team}</span>
                                  <span className="font-semibold">{count}</span>
                                </div>
                              )
                            )}
                          </div>
                        </div>
                      )}

                      {/* By Branch */}
                      {Object.keys(selectedReport.report_data.statistics.by_branch).length > 0 && (
                        <div className="border rounded-lg p-4">
                          <h3 className="font-semibold text-gray-900 mb-3">By Branch</h3>
                          <div className="space-y-2 max-h-60 overflow-y-auto">
                            {Object.entries(selectedReport.report_data.statistics.by_branch).map(
                              ([branch, count]) => (
                                <div key={branch} className="flex justify-between items-center">
                                  <span className="text-gray-700">{branch}</span>
                                  <span className="font-semibold">{count}</span>
                                </div>
                              )
                            )}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Activities Table */}
                    <div className="border rounded-lg overflow-hidden">
                      <div className="bg-gray-50 px-4 py-3 border-b">
                        <h3 className="font-semibold text-gray-900">Activity Details</h3>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full">
                          <thead className="bg-gray-50 border-b">
                            <tr>
                              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                                Date
                              </th>
                              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                                User
                              </th>
                              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                                Category
                              </th>
                              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                                Title
                              </th>
                              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                                Status
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-200">
                            {selectedReport.report_data.activities
                              .slice(0, 50)
                              .map((activity: any, index: number) => (
                                <tr key={index} className="hover:bg-gray-50">
                                  <td className="px-4 py-3 text-sm text-gray-900">
                                    {new Date(activity.created_at).toLocaleDateString()}
                                  </td>
                                  <td className="px-4 py-3 text-sm text-gray-900">
                                    {activity.user_name}
                                  </td>
                                  <td className="px-4 py-3 text-sm text-gray-700 capitalize">
                                    {activity.category?.replace('_', ' ')}
                                  </td>
                                  <td className="px-4 py-3 text-sm text-gray-900">
                                    {activity.title}
                                  </td>
                                  <td className="px-4 py-3 text-sm">
                                    <span
                                      className={`px-2 py-1 rounded text-xs font-medium ${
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
                                  </td>
                                </tr>
                              ))}
                          </tbody>
                        </table>
                      </div>
                      {selectedReport.report_data.activities.length > 50 && (
                        <div className="bg-gray-50 px-4 py-3 text-sm text-gray-600 text-center">
                          Showing first 50 of {selectedReport.report_data.activities.length}{' '}
                          activities
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="bg-white rounded-lg shadow-sm p-12 text-center">
                <BarChart3 className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No Report Selected</h3>
                <p className="text-gray-600">
                  Select a report from the list or generate a new one to view details
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Generate Report Modal */}
      {showReportModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-gray-900">Generate New Report</h2>
              <button
                onClick={() => setShowReportModal(false)}
                className="p-2 hover:bg-gray-100 rounded-lg"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="space-y-4">
              {/* Report Title */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Report Title *
                </label>
                <input
                  type="text"
                  value={reportForm.title}
                  onChange={(e) => setReportForm({ ...reportForm, title: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="e.g., Monthly Team Performance Report"
                />
              </div>

              {/* Report Description */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Description
                </label>
                <textarea
                  value={reportForm.description}
                  onChange={(e) => setReportForm({ ...reportForm, description: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  rows={3}
                  placeholder="Optional description..."
                />
              </div>

              {/* Report Type */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Report Type *
                </label>
                <select
                  value={reportForm.report_type}
                  onChange={(e) =>
                    setReportForm({
                      ...reportForm,
                      report_type: e.target.value as Report['report_type'],
                    })
                  }
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  {reportTypes.map((type) => (
                    <option key={type.value} value={type.value}>
                      {type.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Date Range */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Date Range *
                </label>
                <select
                  value={reportForm.filters.period_type}
                  onChange={(e) =>
                    setReportForm({
                      ...reportForm,
                      filters: {
                        ...reportForm.filters,
                        period_type: e.target.value as ReportFilters['period_type'],
                      },
                    })
                  }
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent mb-2"
                >
                  {reportService.getPredefinedDateRanges().map((range) => (
                    <option key={range.value} value={range.value}>
                      {range.label}
                    </option>
                  ))}
                  <option value="custom">Custom Range</option>
                </select>

                {reportForm.filters.period_type === 'custom' && (
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs text-gray-600 mb-1">From</label>
                      <input
                        type="date"
                        value={reportForm.filters.date_from}
                        onChange={(e) =>
                          setReportForm({
                            ...reportForm,
                            filters: { ...reportForm.filters, date_from: e.target.value },
                          })
                        }
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-gray-600 mb-1">To</label>
                      <input
                        type="date"
                        value={reportForm.filters.date_to}
                        onChange={(e) =>
                          setReportForm({
                            ...reportForm,
                            filters: { ...reportForm.filters, date_to: e.target.value },
                          })
                        }
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Filters */}
              <div className="border-t pt-4">
                <h3 className="font-medium text-gray-900 mb-4">Filters (Optional)</h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Category Filter */}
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
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      <option value="">All Categories</option>
                      <option value="new_business">New Business</option>
                      <option value="recruitment">Recruitment</option>
                      <option value="management">Management</option>
                    </select>
                  </div>

                  {/* Status Filter */}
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
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      <option value="">All Statuses</option>
                      <option value="draft">Draft</option>
                      <option value="pending">Pending</option>
                      <option value="approved">Approved</option>
                      <option value="rejected">Rejected</option>
                    </select>
                  </div>
                </div>

                <div className="mt-4 text-sm text-gray-600">
                  <p>
                    Note: Team, Branch, Zone, and Advisor filters will be available based on your
                    permissions
                  </p>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-4 pt-4">
                <button
                  onClick={handleGenerateReport}
                  disabled={!reportForm.title || generating}
                  className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white px-6 py-3 rounded-lg font-medium transition-colors"
                >
                  {generating ? 'Generating...' : 'Generate Report'}
                </button>
                <button
                  onClick={() => setShowReportModal(false)}
                  className="px-6 py-3 border border-gray-300 rounded-lg font-medium hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
