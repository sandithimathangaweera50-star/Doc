/**
 * Report Service
 * Handles report generation, filtering, and export operations
 */

import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

export interface ReportFilters {
  team_ids?: string[];
  branch_ids?: string[];
  zone_ids?: string[];
  advisor_ids?: string[];
  category?: 'new_business' | 'recruitment' | 'management';
  status?: 'draft' | 'pending' | 'approved' | 'rejected';
  date_from?: string;
  date_to?: string;
  period_type?: 'today' | 'yesterday' | 'this_week' | 'last_week' | 'this_month' | 'last_month' | 'this_year' | 'last_year' | 'custom';
}

export interface ReportStatistics {
  total_activities: number;
  by_status: Record<string, number>;
  by_category: Record<string, number>;
  by_team: Record<string, number>;
  by_branch: Record<string, number>;
  by_zone: Record<string, number>;
  by_user: Record<string, { count: number; email: string; employee_code: string }>;
  approved_count: number;
  pending_count: number;
  rejected_count: number;
  draft_count: number;
}

export interface Report {
  id: string;
  title: string;
  description?: string;
  report_type: 'activity_summary' | 'team_performance' | 'branch_performance' | 'zone_performance' | 'advisor_performance' | 'custom';
  filters: ReportFilters;
  generated_by: string;
  generated_by_name?: string;
  generated_by_email?: string;
  generated_at: string;
  exported_as: 'pdf' | 'excel' | 'both' | 'none';
  export_count: number;
  last_exported_at?: string;
  report_data?: {
    activities: any[];
    statistics: ReportStatistics;
    filters: ReportFilters;
    generated_at: string;
  };
  status: 'generating' | 'completed' | 'failed' | 'expired';
  is_public: boolean;
  shared_with?: string[];
  pdf_file_path?: string;
  excel_file_path?: string;
  created_at: string;
  updated_at: string;
  expires_at?: string;
}

export interface ReportTemplate {
  id: string;
  name: string;
  description?: string;
  report_type: Report['report_type'];
  default_filters: ReportFilters;
  columns: string[];
  created_by: string;
  is_system_template: boolean;
  is_public: boolean;
  created_at: string;
  updated_at: string;
}

export interface ReportListResponse {
  reports: Report[];
  total: number;
  limit: number;
  offset: number;
}

class ReportService {
  private getAuthHeaders() {
    const token = localStorage.getItem('token');
    return {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    };
  }

  /**
   * Get list of reports with optional filtering
   */
  async getReports(params?: {
    report_type?: Report['report_type'];
    status?: Report['status'];
    date_from?: string;
    date_to?: string;
    limit?: number;
    offset?: number;
  }): Promise<ReportListResponse> {
    try {
      const response = await axios.get(`${API_URL}/api/reports`, {
        ...this.getAuthHeaders(),
        params,
      });
      return response.data;
    } catch (error: any) {
      console.error('Error fetching reports:', error);
      throw new Error(error.response?.data?.error || 'Failed to fetch reports');
    }
  }

  /**
   * Get specific report by ID
   */
  async getReport(reportId: string): Promise<Report> {
    try {
      const response = await axios.get(`${API_URL}/api/reports/${reportId}`, this.getAuthHeaders());
      return response.data;
    } catch (error: any) {
      console.error('Error fetching report:', error);
      throw new Error(error.response?.data?.error || 'Failed to fetch report');
    }
  }

  /**
   * Generate a new report
   */
  async generateReport(data: {
    title: string;
    description?: string;
    report_type: Report['report_type'];
    filters: ReportFilters;
    auto_export?: 'pdf' | 'excel' | 'both';
  }): Promise<{ message: string; report: Report }> {
    try {
      const response = await axios.post(`${API_URL}/api/reports/generate`, data, this.getAuthHeaders());
      return response.data;
    } catch (error: any) {
      console.error('Error generating report:', error);
      throw new Error(error.response?.data?.error || 'Failed to generate report');
    }
  }

  /**
   * Export report as PDF or Excel
   */
  async exportReport(reportId: string, format: 'pdf' | 'excel'): Promise<{
    message: string;
    download_url: string;
    file_path: string;
  }> {
    try {
      const response = await axios.post(
        `${API_URL}/api/reports/${reportId}/export`,
        { format },
        this.getAuthHeaders()
      );
      return response.data;
    } catch (error: any) {
      console.error('Error exporting report:', error);
      throw new Error(error.response?.data?.error || 'Failed to export report');
    }
  }

  /**
   * Delete a report
   */
  async deleteReport(reportId: string): Promise<{ message: string }> {
    try {
      const response = await axios.delete(`${API_URL}/api/reports/${reportId}`, this.getAuthHeaders());
      return response.data;
    } catch (error: any) {
      console.error('Error deleting report:', error);
      throw new Error(error.response?.data?.error || 'Failed to delete report');
    }
  }

  /**
   * Get report analytics summary
   */
  async getAnalyticsSummary(params?: {
    date_from?: string;
    date_to?: string;
  }): Promise<any[]> {
    try {
      const response = await axios.get(`${API_URL}/api/reports/analytics/summary`, {
        ...this.getAuthHeaders(),
        params,
      });
      return response.data;
    } catch (error: any) {
      console.error('Error fetching analytics:', error);
      throw new Error(error.response?.data?.error || 'Failed to fetch analytics');
    }
  }

  /**
   * Get available teams for filtering
   */
  async getAvailableTeams(): Promise<any[]> {
    try {
      const response = await axios.get(`${API_URL}/api/hierarchy/teams`, this.getAuthHeaders());
      return response.data.teams || response.data;
    } catch (error: any) {
      console.error('Error fetching teams:', error);
      return [];
    }
  }

  /**
   * Get available branches for filtering
   */
  async getAvailableBranches(): Promise<any[]> {
    try {
      const response = await axios.get(`${API_URL}/api/hierarchy/branches`, this.getAuthHeaders());
      return response.data.branches || response.data;
    } catch (error: any) {
      console.error('Error fetching branches:', error);
      return [];
    }
  }

  /**
   * Get available zones for filtering
   */
  async getAvailableZones(): Promise<any[]> {
    try {
      const response = await axios.get(`${API_URL}/api/hierarchy/zones`, this.getAuthHeaders());
      return response.data.zones || response.data;
    } catch (error: any) {
      console.error('Error fetching zones:', error);
      return [];
    }
  }

  /**
   * Get available advisors/users for filtering
   */
  async getAvailableAdvisors(): Promise<any[]> {
    try {
      const response = await axios.get(`${API_URL}/api/hierarchy/users`, this.getAuthHeaders());
      return response.data.users || response.data;
    } catch (error: any) {
      console.error('Error fetching advisors:', error);
      return [];
    }
  }

  /**
   * Get predefined date ranges
   */
  getPredefinedDateRanges(): {
    label: string;
    value: string;
    getDates: () => { date_from: string; date_to: string };
  }[] {
    const today = new Date();
    const formatDate = (date: Date) => date.toISOString().split('T')[0];

    return [
      {
        label: 'Today',
        value: 'today',
        getDates: () => ({
          date_from: formatDate(today),
          date_to: formatDate(today),
        }),
      },
      {
        label: 'Yesterday',
        value: 'yesterday',
        getDates: () => {
          const yesterday = new Date(today);
          yesterday.setDate(yesterday.getDate() - 1);
          return {
            date_from: formatDate(yesterday),
            date_to: formatDate(yesterday),
          };
        },
      },
      {
        label: 'This Week',
        value: 'this_week',
        getDates: () => {
          const startOfWeek = new Date(today);
          startOfWeek.setDate(today.getDate() - today.getDay());
          return {
            date_from: formatDate(startOfWeek),
            date_to: formatDate(today),
          };
        },
      },
      {
        label: 'Last Week',
        value: 'last_week',
        getDates: () => {
          const startOfLastWeek = new Date(today);
          startOfLastWeek.setDate(today.getDate() - today.getDay() - 7);
          const endOfLastWeek = new Date(startOfLastWeek);
          endOfLastWeek.setDate(startOfLastWeek.getDate() + 6);
          return {
            date_from: formatDate(startOfLastWeek),
            date_to: formatDate(endOfLastWeek),
          };
        },
      },
      {
        label: 'This Month',
        value: 'this_month',
        getDates: () => {
          const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
          return {
            date_from: formatDate(startOfMonth),
            date_to: formatDate(today),
          };
        },
      },
      {
        label: 'Last Month',
        value: 'last_month',
        getDates: () => {
          const startOfLastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);
          const endOfLastMonth = new Date(today.getFullYear(), today.getMonth(), 0);
          return {
            date_from: formatDate(startOfLastMonth),
            date_to: formatDate(endOfLastMonth),
          };
        },
      },
      {
        label: 'This Year',
        value: 'this_year',
        getDates: () => {
          const startOfYear = new Date(today.getFullYear(), 0, 1);
          return {
            date_from: formatDate(startOfYear),
            date_to: formatDate(today),
          };
        },
      },
      {
        label: 'Last Year',
        value: 'last_year',
        getDates: () => {
          const startOfLastYear = new Date(today.getFullYear() - 1, 0, 1);
          const endOfLastYear = new Date(today.getFullYear() - 1, 11, 31);
          return {
            date_from: formatDate(startOfLastYear),
            date_to: formatDate(endOfLastYear),
          };
        },
      },
    ];
  }

  /**
   * Download exported report file
   */
  downloadFile(downloadUrl: string) {
    const fullUrl = `${API_URL}${downloadUrl}`;
    window.open(fullUrl, '_blank');
  }
}

export const reportService = new ReportService();
