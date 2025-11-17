-- Migration: Reports Module System
-- Date: 2025-11-13
-- Description: Implements comprehensive reporting system with role-based access and export capabilities

-- 1. Create reports table to store saved reports and templates
CREATE TABLE IF NOT EXISTS reports (
    id VARCHAR(36) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    report_type ENUM('activity_summary', 'zone_performance', 'branch_performance', 'team_performance', 'advisor_performance', 'custom') NOT NULL,
    parameters JSON,
    created_by VARCHAR(36) NOT NULL,
    is_template BOOLEAN DEFAULT FALSE,
    is_scheduled BOOLEAN DEFAULT FALSE,
    schedule_frequency ENUM('daily', 'weekly', 'monthly', 'quarterly') NULL,
    last_generated TIMESTAMP NULL,
    status ENUM('active', 'inactive') DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (created_by) REFERENCES user_profiles(id) ON DELETE CASCADE,
    INDEX idx_reports_type (report_type),
    INDEX idx_reports_created_by (created_by),
    INDEX idx_reports_status (status)
);

-- 2. Create report_exports table to track export history
CREATE TABLE IF NOT EXISTS report_exports (
    id VARCHAR(36) PRIMARY KEY,
    report_id VARCHAR(36),
    export_type ENUM('pdf', 'excel', 'csv') NOT NULL,
    file_name VARCHAR(255) NOT NULL,
    file_path VARCHAR(500),
    file_size BIGINT,
    parameters JSON,
    exported_by VARCHAR(36) NOT NULL,
    export_status ENUM('pending', 'completed', 'failed') DEFAULT 'pending',
    error_message TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (report_id) REFERENCES reports(id) ON DELETE CASCADE,
    FOREIGN KEY (exported_by) REFERENCES user_profiles(id) ON DELETE CASCADE,
    INDEX idx_report_exports_report (report_id),
    INDEX idx_report_exports_user (exported_by),
    INDEX idx_report_exports_status (export_status),
    INDEX idx_report_exports_date (created_at)
);

-- 3. Create report_permissions for fine-grained access control
CREATE TABLE IF NOT EXISTS report_permissions (
    id VARCHAR(36) PRIMARY KEY,
    user_id VARCHAR(36) NOT NULL,
    report_scope ENUM('own', 'team', 'branch', 'region', 'zone', 'all') NOT NULL,
    can_view_activities BOOLEAN DEFAULT TRUE,
    can_view_performance BOOLEAN DEFAULT FALSE,
    can_view_financial BOOLEAN DEFAULT FALSE,
    can_export BOOLEAN DEFAULT TRUE,
    can_schedule BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES user_profiles(id) ON DELETE CASCADE,
    UNIQUE KEY unique_user_permission (user_id),
    INDEX idx_report_permissions_user (user_id),
    INDEX idx_report_permissions_scope (report_scope)
);

-- 4. Add report permissions to the permissions table
INSERT IGNORE INTO permissions (id, name, description, category) VALUES
('p051', 'reports.view_own', 'View own reports and activities', 'Reports'),
('p052', 'reports.view_team', 'View team-level reports', 'Reports'),
('p053', 'reports.view_branch', 'View branch-level reports', 'Reports'),
('p054', 'reports.view_region', 'View regional reports', 'Reports'),
('p055', 'reports.view_zone', 'View zonal reports', 'Reports'),
('p056', 'reports.view_all', 'View all organizational reports', 'Reports'),
('p057', 'reports.create', 'Create and save custom reports', 'Reports'),
('p058', 'reports.export_pdf', 'Export reports as PDF', 'Reports'),
('p059', 'reports.export_excel', 'Export reports as Excel', 'Reports'),
('p060', 'reports.schedule', 'Schedule automated reports', 'Reports'),
('p061', 'reports.manage_templates', 'Manage report templates', 'Reports'),
('p062', 'reports.view_performance', 'View performance metrics', 'Reports'),
('p063', 'reports.view_financial', 'View financial reports', 'Reports'),
('p064', 'reports.admin', 'Full reports administration', 'Reports');

-- 5. Assign report permissions to existing roles

-- Super Admin - All report permissions
INSERT IGNORE INTO role_permissions (id, role_id, permission_id) VALUES
('rp080', 'r001', 'p051'), ('rp081', 'r001', 'p052'), ('rp082', 'r001', 'p053'),
('rp083', 'r001', 'p054'), ('rp084', 'r001', 'p055'), ('rp085', 'r001', 'p056'),
('rp086', 'r001', 'p057'), ('rp087', 'r001', 'p058'), ('rp088', 'r001', 'p059'),
('rp089', 'r001', 'p060'), ('rp090', 'r001', 'p061'), ('rp091', 'r001', 'p062'),
('rp092', 'r001', 'p063'), ('rp093', 'r001', 'p064');

-- General Manager - All permissions except admin
INSERT IGNORE INTO role_permissions (id, role_id, permission_id) VALUES
('rp094', 'r007', 'p051'), ('rp095', 'r007', 'p052'), ('rp096', 'r007', 'p053'),
('rp097', 'r007', 'p054'), ('rp098', 'r007', 'p055'), ('rp099', 'r007', 'p056'),
('rp100', 'r007', 'p057'), ('rp101', 'r007', 'p058'), ('rp102', 'r007', 'p059'),
('rp103', 'r007', 'p060'), ('rp104', 'r007', 'p061'), ('rp105', 'r007', 'p062'),
('rp106', 'r007', 'p063');

-- Zonal Manager - Zone level reports
INSERT IGNORE INTO role_permissions (id, role_id, permission_id) VALUES
('rp107', 'r008', 'p051'), ('rp108', 'r008', 'p052'), ('rp109', 'r008', 'p053'),
('rp110', 'r008', 'p054'), ('rp111', 'r008', 'p055'), ('rp112', 'r008', 'p057'),
('rp113', 'r008', 'p058'), ('rp114', 'r008', 'p059'), ('rp115', 'r008', 'p062');

-- Regional Manager - Regional level reports
INSERT IGNORE INTO role_permissions (id, role_id, permission_id) VALUES
('rp116', 'r009', 'p051'), ('rp117', 'r009', 'p052'), ('rp118', 'r009', 'p053'),
('rp119', 'r009', 'p054'), ('rp120', 'r009', 'p057'), ('rp121', 'r009', 'p058'),
('rp122', 'r009', 'p059'), ('rp123', 'r009', 'p062');

-- Branch Manager - Branch level reports
INSERT IGNORE INTO role_permissions (id, role_id, permission_id) VALUES
('rp124', 'r010', 'p051'), ('rp125', 'r010', 'p052'), ('rp126', 'r010', 'p053'),
('rp127', 'r010', 'p057'), ('rp128', 'r010', 'p058'), ('rp129', 'r010', 'p059');

-- Team Leader - Team level reports
INSERT IGNORE INTO role_permissions (id, role_id, permission_id) VALUES
('rp130', 'r011', 'p051'), ('rp131', 'r011', 'p052'), ('rp132', 'r011', 'p057'),
('rp133', 'r011', 'p058'), ('rp134', 'r011', 'p059');

-- ARSM - Team level reports (limited)
INSERT IGNORE INTO role_permissions (id, role_id, permission_id) VALUES
('rp135', 'r012', 'p051'), ('rp136', 'r012', 'p052'), ('rp137', 'r012', 'p058');

-- Advisor - Own reports only
INSERT IGNORE INTO role_permissions (id, role_id, permission_id) VALUES
('rp138', 'r013', 'p051'), ('rp139', 'r013', 'p058');

-- 6. Create default report templates
INSERT IGNORE INTO reports (id, name, description, report_type, parameters, created_by, is_template) VALUES
('rpt_template_001', 'Daily Activity Summary', 'Daily summary of all activities by zone and branch', 'activity_summary', 
 '{"date_range": "daily", "group_by": ["zone", "branch"], "metrics": ["count", "status_distribution"]}', 
 'admin', TRUE),

('rpt_template_002', 'Weekly Team Performance', 'Weekly performance report for teams', 'team_performance', 
 '{"date_range": "weekly", "group_by": ["team"], "metrics": ["activity_count", "completion_rate", "avg_time"]}', 
 'admin', TRUE),

('rpt_template_003', 'Monthly Branch Analysis', 'Monthly analysis of branch performance', 'branch_performance', 
 '{"date_range": "monthly", "group_by": ["branch"], "metrics": ["activity_count", "team_count", "user_count"]}', 
 'admin', TRUE),

('rpt_template_004', 'Zone Comparison Report', 'Comparative analysis across zones', 'zone_performance', 
 '{"date_range": "monthly", "group_by": ["zone"], "metrics": ["activity_count", "branch_count", "performance_score"]}', 
 'admin', TRUE),

('rpt_template_005', 'Advisor Performance Dashboard', 'Individual advisor performance metrics', 'advisor_performance', 
 '{"date_range": "monthly", "group_by": ["user"], "metrics": ["activity_count", "completion_rate", "quality_score"]}', 
 'admin', TRUE);

-- 7. Create indexes for better performance
CREATE INDEX idx_activity_logs_reporting ON activity_logs(created_at, status, zone_id, branch_id, team_id);
CREATE INDEX idx_user_profiles_reporting ON user_profiles(organizational_level, zone_id, branch_id, team_id, status);
CREATE INDEX idx_reports_template ON reports(is_template, report_type);

-- 8. Create a view for report data aggregation
CREATE OR REPLACE VIEW report_activity_summary AS
SELECT 
    al.id,
    al.title,
    al.description,
    al.status,
    al.created_at,
    al.updated_at,
    al.user_id as created_by,
    up.full_name as creator_name,
    up.organizational_level,
    t.id as team_id,
    t.name as team_name,
    b.id as branch_id,
    b.name as branch_name,
    b.code as branch_code,
    z.id as zone_id,
    z.name as zone_name,
    ac.name as category_name,
    DATE(al.created_at) as activity_date,
    YEAR(al.created_at) as activity_year,
    MONTH(al.created_at) as activity_month,
    WEEK(al.created_at) as activity_week,
    DAYOFWEEK(al.created_at) as activity_day_of_week
FROM activity_logs al
LEFT JOIN user_profiles up ON al.user_id = up.id
LEFT JOIN teams t ON al.team_id = t.id
LEFT JOIN branches b ON al.branch_id = b.id
LEFT JOIN zones z ON al.zone_id = z.id
LEFT JOIN activity_categories ac ON al.category = ac.id
WHERE al.status != 'rejected';

-- Note: This migration creates a comprehensive reporting system with role-based access control
-- and export capabilities for both web and Android platforms.
