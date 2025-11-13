-- Migration: Add Reports System
-- Description: Creates tables and permissions for comprehensive activity reporting module
-- Date: 2025-11-13

-- Create reports table to track generated reports
CREATE TABLE IF NOT EXISTS reports (
  id VARCHAR(36) PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  report_type ENUM('activity_summary', 'team_performance', 'branch_performance', 'zone_performance', 'advisor_performance', 'custom') NOT NULL,
  
  -- Filtering criteria stored as JSON
  filters JSON NOT NULL COMMENT 'Contains: team_ids, branch_ids, zone_ids, advisor_ids, date_from, date_to, period_type, category',
  
  -- Report metadata
  generated_by VARCHAR(36) NOT NULL,
  generated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  -- Export tracking
  exported_as ENUM('pdf', 'excel', 'both', 'none') DEFAULT 'none',
  export_count INT DEFAULT 0,
  last_exported_at TIMESTAMP NULL,
  
  -- Report data cached as JSON for quick access
  report_data JSON COMMENT 'Cached report results for quick retrieval',
  
  -- Status and sharing
  status ENUM('generating', 'completed', 'failed', 'expired') DEFAULT 'generating',
  is_public BOOLEAN DEFAULT FALSE,
  shared_with JSON COMMENT 'Array of user IDs who can access this report',
  
  -- File references for exported reports
  pdf_file_path VARCHAR(500),
  excel_file_path VARCHAR(500),
  
  -- Audit fields
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  expires_at TIMESTAMP NULL COMMENT 'Reports can expire after certain period',
  
  FOREIGN KEY (generated_by) REFERENCES user_profiles(id) ON DELETE CASCADE,
  INDEX idx_reports_generated_by (generated_by),
  INDEX idx_reports_report_type (report_type),
  INDEX idx_reports_status (status),
  INDEX idx_reports_generated_at (generated_at),
  INDEX idx_reports_expires_at (expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Create report templates table for saved report configurations
CREATE TABLE IF NOT EXISTS report_templates (
  id VARCHAR(36) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  report_type ENUM('activity_summary', 'team_performance', 'branch_performance', 'zone_performance', 'advisor_performance', 'custom') NOT NULL,
  
  -- Template configuration
  default_filters JSON COMMENT 'Default filter values for this template',
  columns JSON COMMENT 'Columns to include in report',
  
  -- Template ownership and sharing
  created_by VARCHAR(36) NOT NULL,
  is_system_template BOOLEAN DEFAULT FALSE,
  is_public BOOLEAN DEFAULT FALSE,
  
  -- Audit fields
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  FOREIGN KEY (created_by) REFERENCES user_profiles(id) ON DELETE CASCADE,
  INDEX idx_report_templates_created_by (created_by),
  INDEX idx_report_templates_type (report_type),
  INDEX idx_report_templates_public (is_public)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Create report schedules table for automated report generation
CREATE TABLE IF NOT EXISTS report_schedules (
  id VARCHAR(36) PRIMARY KEY,
  template_id VARCHAR(36),
  name VARCHAR(255) NOT NULL,
  description TEXT,
  
  -- Schedule configuration
  frequency ENUM('daily', 'weekly', 'monthly', 'quarterly', 'yearly') NOT NULL,
  schedule_config JSON COMMENT 'Day of week, day of month, time, etc.',
  
  -- Report configuration
  report_type ENUM('activity_summary', 'team_performance', 'branch_performance', 'zone_performance', 'advisor_performance', 'custom') NOT NULL,
  filters JSON,
  
  -- Recipients
  recipients JSON COMMENT 'Array of user IDs or email addresses',
  auto_export ENUM('pdf', 'excel', 'both') DEFAULT 'pdf',
  
  -- Schedule status
  is_active BOOLEAN DEFAULT TRUE,
  last_run_at TIMESTAMP NULL,
  next_run_at TIMESTAMP NULL,
  
  -- Ownership
  created_by VARCHAR(36) NOT NULL,
  
  -- Audit fields
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  FOREIGN KEY (template_id) REFERENCES report_templates(id) ON DELETE SET NULL,
  FOREIGN KEY (created_by) REFERENCES user_profiles(id) ON DELETE CASCADE,
  INDEX idx_report_schedules_active (is_active),
  INDEX idx_report_schedules_next_run (next_run_at),
  INDEX idx_report_schedules_created_by (created_by)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Create report access logs for tracking report views and exports
CREATE TABLE IF NOT EXISTS report_access_logs (
  id VARCHAR(36) PRIMARY KEY,
  report_id VARCHAR(36) NOT NULL,
  user_id VARCHAR(36) NOT NULL,
  action ENUM('view', 'export_pdf', 'export_excel', 'share', 'delete') NOT NULL,
  ip_address VARCHAR(45),
  user_agent TEXT,
  accessed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  FOREIGN KEY (report_id) REFERENCES reports(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES user_profiles(id) ON DELETE CASCADE,
  INDEX idx_report_access_logs_report (report_id),
  INDEX idx_report_access_logs_user (user_id),
  INDEX idx_report_access_logs_action (action),
  INDEX idx_report_access_logs_accessed_at (accessed_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Insert report-related permissions
INSERT INTO permissions (id, name, description, category) VALUES
-- View permissions
('perm_report_view_own', 'reports.view_own', 'View own generated reports', 'reports'),
('perm_report_view_team', 'reports.view_team', 'View team reports', 'reports'),
('perm_report_view_branch', 'reports.view_branch', 'View branch reports', 'reports'),
('perm_report_view_zone', 'reports.view_zone', 'View zone reports', 'reports'),
('perm_report_view_all', 'reports.view_all', 'View all reports in system', 'reports'),

-- Generate permissions
('perm_report_generate_own', 'reports.generate_own', 'Generate reports for own activities', 'reports'),
('perm_report_generate_team', 'reports.generate_team', 'Generate reports for team', 'reports'),
('perm_report_generate_branch', 'reports.generate_branch', 'Generate reports for branch', 'reports'),
('perm_report_generate_zone', 'reports.generate_zone', 'Generate reports for zone', 'reports'),
('perm_report_generate_all', 'reports.generate_all', 'Generate reports for entire organization', 'reports'),

-- Export permissions
('perm_report_export_pdf', 'reports.export_pdf', 'Export reports as PDF', 'reports'),
('perm_report_export_excel', 'reports.export_excel', 'Export reports as Excel', 'reports'),

-- Template permissions
('perm_report_template_create', 'reports.template_create', 'Create report templates', 'reports'),
('perm_report_template_edit', 'reports.template_edit', 'Edit report templates', 'reports'),
('perm_report_template_delete', 'reports.template_delete', 'Delete report templates', 'reports'),
('perm_report_template_share', 'reports.template_share', 'Share report templates', 'reports'),

-- Schedule permissions
('perm_report_schedule_create', 'reports.schedule_create', 'Create scheduled reports', 'reports'),
('perm_report_schedule_edit', 'reports.schedule_edit', 'Edit scheduled reports', 'reports'),
('perm_report_schedule_delete', 'reports.schedule_delete', 'Delete scheduled reports', 'reports'),

-- Advanced permissions
('perm_report_share', 'reports.share', 'Share reports with other users', 'reports'),
('perm_report_delete_own', 'reports.delete_own', 'Delete own reports', 'reports'),
('perm_report_delete_any', 'reports.delete_any', 'Delete any report', 'reports'),
('perm_report_manage_all', 'reports.manage_all', 'Full report management access', 'reports')

ON DUPLICATE KEY UPDATE 
  description = VALUES(description),
  category = VALUES(category);

-- Create view for report analytics
CREATE OR REPLACE VIEW report_analytics_view AS
SELECT 
  DATE(r.generated_at) as report_date,
  r.report_type,
  COUNT(DISTINCT r.id) as total_reports,
  COUNT(DISTINCT r.generated_by) as unique_users,
  SUM(r.export_count) as total_exports,
  SUM(CASE WHEN r.exported_as IN ('pdf', 'both') THEN 1 ELSE 0 END) as pdf_exports,
  SUM(CASE WHEN r.exported_as IN ('excel', 'both') THEN 1 ELSE 0 END) as excel_exports,
  AVG(TIMESTAMPDIFF(SECOND, r.created_at, r.generated_at)) as avg_generation_time_seconds
FROM reports r
WHERE r.status = 'completed'
GROUP BY DATE(r.generated_at), r.report_type;

-- Create view for user report activity
CREATE OR REPLACE VIEW user_report_activity_view AS
SELECT 
  u.id as user_id,
  u.full_name,
  u.email,
  COUNT(DISTINCT r.id) as reports_generated,
  SUM(r.export_count) as total_exports,
  MAX(r.generated_at) as last_report_generated,
  COUNT(DISTINCT ral.id) as report_accesses
FROM user_profiles u
LEFT JOIN reports r ON u.id = r.generated_by
LEFT JOIN report_access_logs ral ON u.id = ral.user_id
GROUP BY u.id, u.full_name, u.email;
