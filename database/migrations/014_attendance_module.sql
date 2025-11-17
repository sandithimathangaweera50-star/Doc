-- Migration: Attendance Module System
-- Date: 2025-11-14
-- Description: Implements comprehensive attendance tracking system with role-based access

-- 1. Create attendance_records table to track daily attendance
CREATE TABLE IF NOT EXISTS attendance_records (
    id VARCHAR(36) PRIMARY KEY,
    user_id VARCHAR(36) NOT NULL,
    attendance_date DATE NOT NULL,
    status ENUM('present', 'absent', 'late', 'half_day', 'leave') NOT NULL DEFAULT 'present',
    check_in_time TIME NULL,
    check_out_time TIME NULL,
    first_activity_time TIMESTAMP NULL,
    last_activity_time TIMESTAMP NULL,
    total_activities INT DEFAULT 0,
    is_auto_marked BOOLEAN DEFAULT TRUE,
    is_manually_updated BOOLEAN DEFAULT FALSE,
    updated_by VARCHAR(36) NULL,
    notes TEXT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES user_profiles(id) ON DELETE CASCADE,
    FOREIGN KEY (updated_by) REFERENCES user_profiles(id) ON DELETE SET NULL,
    UNIQUE KEY unique_user_date (user_id, attendance_date),
    INDEX idx_attendance_date (attendance_date),
    INDEX idx_attendance_user (user_id),
    INDEX idx_attendance_status (status),
    INDEX idx_attendance_user_date (user_id, attendance_date)
);

-- 2. Create attendance_permissions table for fine-grained access control
CREATE TABLE IF NOT EXISTS attendance_permissions (
    id VARCHAR(36) PRIMARY KEY,
    user_id VARCHAR(36) NOT NULL,
    can_view_attendance BOOLEAN DEFAULT FALSE,
    can_update_attendance BOOLEAN DEFAULT FALSE,
    attendance_scope ENUM('own', 'team', 'branch', 'region', 'zone', 'all') NOT NULL DEFAULT 'own',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES user_profiles(id) ON DELETE CASCADE,
    UNIQUE KEY unique_user_attendance_permission (user_id),
    INDEX idx_attendance_permissions_user (user_id),
    INDEX idx_attendance_permissions_scope (attendance_scope)
);

-- 3. Create attendance_summary view for reporting
CREATE OR REPLACE VIEW attendance_summary AS
SELECT 
    ar.id,
    ar.user_id,
    ar.attendance_date,
    ar.status,
    ar.check_in_time,
    ar.check_out_time,
    ar.first_activity_time,
    ar.last_activity_time,
    ar.total_activities,
    ar.is_auto_marked,
    ar.is_manually_updated,
    ar.notes,
    up.full_name as user_name,
    up.email as user_email,
    up.organizational_level,
    t.id as team_id,
    t.name as team_name,
    b.id as branch_id,
    b.name as branch_name,
    b.code as branch_code,
    z.id as zone_id,
    z.name as zone_name,
    DAYNAME(ar.attendance_date) as day_name,
    WEEK(ar.attendance_date) as week_number,
    MONTH(ar.attendance_date) as month_number,
    YEAR(ar.attendance_date) as year_number
FROM attendance_records ar
LEFT JOIN user_profiles up ON ar.user_id = up.id
LEFT JOIN teams t ON up.team_id = t.id
LEFT JOIN branches b ON up.branch_id = b.id
LEFT JOIN zones z ON up.zone_id = z.id
WHERE up.status = 'active';

-- 4. Add attendance permissions to the permissions table
INSERT IGNORE INTO permissions (id, name, description, category) VALUES
('p065', 'attendance.view_own', 'View own attendance records', 'Attendance'),
('p066', 'attendance.view_team', 'View team attendance records', 'Attendance'),
('p067', 'attendance.view_branch', 'View branch attendance records', 'Attendance'),
('p068', 'attendance.view_region', 'View regional attendance records', 'Attendance'),
('p069', 'attendance.view_zone', 'View zonal attendance records', 'Attendance'),
('p070', 'attendance.view_all', 'View all organizational attendance records', 'Attendance'),
('p071', 'attendance.update_own', 'Update own attendance records', 'Attendance'),
('p072', 'attendance.update_team', 'Update team attendance records', 'Attendance'),
('p073', 'attendance.update_branch', 'Update branch attendance records', 'Attendance'),
('p074', 'attendance.update_region', 'Update regional attendance records', 'Attendance'),
('p075', 'attendance.update_zone', 'Update zonal attendance records', 'Attendance'),
('p076', 'attendance.update_all', 'Update all organizational attendance records', 'Attendance'),
('p077', 'attendance.admin', 'Full attendance administration', 'Attendance');

-- 5. Assign attendance permissions to existing roles

-- Super Admin - All attendance permissions
INSERT IGNORE INTO role_permissions (id, role_id, permission_id) VALUES
('rp200', 'r001', 'p065'), ('rp201', 'r001', 'p066'), ('rp202', 'r001', 'p067'),
('rp203', 'r001', 'p068'), ('rp204', 'r001', 'p069'), ('rp205', 'r001', 'p070'),
('rp206', 'r001', 'p071'), ('rp207', 'r001', 'p072'), ('rp208', 'r001', 'p073'),
('rp209', 'r001', 'p074'), ('rp210', 'r001', 'p075'), ('rp211', 'r001', 'p076'),
('rp212', 'r001', 'p077');

-- General Manager - All permissions except admin
INSERT IGNORE INTO role_permissions (id, role_id, permission_id) VALUES
('rp213', 'r007', 'p065'), ('rp214', 'r007', 'p066'), ('rp215', 'r007', 'p067'),
('rp216', 'r007', 'p068'), ('rp217', 'r007', 'p069'), ('rp218', 'r007', 'p070'),
('rp219', 'r007', 'p071'), ('rp220', 'r007', 'p072'), ('rp221', 'r007', 'p073'),
('rp222', 'r007', 'p074'), ('rp223', 'r007', 'p075'), ('rp224', 'r007', 'p076');

-- Zonal Manager - Zone level attendance
INSERT IGNORE INTO role_permissions (id, role_id, permission_id) VALUES
('rp225', 'r008', 'p065'), ('rp226', 'r008', 'p066'), ('rp227', 'r008', 'p067'),
('rp228', 'r008', 'p068'), ('rp229', 'r008', 'p069'), ('rp230', 'r008', 'p071'),
('rp231', 'r008', 'p072'), ('rp232', 'r008', 'p073'), ('rp233', 'r008', 'p074'),
('rp234', 'r008', 'p075');

-- Regional Manager - Regional level attendance
INSERT IGNORE INTO role_permissions (id, role_id, permission_id) VALUES
('rp235', 'r009', 'p065'), ('rp236', 'r009', 'p066'), ('rp237', 'r009', 'p067'),
('rp238', 'r009', 'p068'), ('rp239', 'r009', 'p071'), ('rp240', 'r009', 'p072'),
('rp241', 'r009', 'p073'), ('rp242', 'r009', 'p074');

-- Branch Manager - Branch level attendance
INSERT IGNORE INTO role_permissions (id, role_id, permission_id) VALUES
('rp243', 'r010', 'p065'), ('rp244', 'r010', 'p066'), ('rp245', 'r010', 'p067'),
('rp246', 'r010', 'p071'), ('rp247', 'r010', 'p072'), ('rp248', 'r010', 'p073');

-- Team Leader - Team level attendance
INSERT IGNORE INTO role_permissions (id, role_id, permission_id) VALUES
('rp249', 'r011', 'p065'), ('rp250', 'r011', 'p066'), ('rp251', 'r011', 'p071'),
('rp252', 'r011', 'p072');

-- ARSM - Team level attendance (view only)
INSERT IGNORE INTO role_permissions (id, role_id, permission_id) VALUES
('rp253', 'r012', 'p065'), ('rp254', 'r012', 'p066');

-- Advisor - Own attendance only
INSERT IGNORE INTO role_permissions (id, role_id, permission_id) VALUES
('rp255', 'r013', 'p065'), ('rp256', 'r013', 'p071');

-- 6. Create trigger to automatically mark attendance on first activity
DELIMITER //

CREATE TRIGGER auto_mark_attendance_on_activity
AFTER INSERT ON activity_logs
FOR EACH ROW
BEGIN
    DECLARE existing_attendance INT DEFAULT 0;
    
    -- Check if attendance already exists for this user and date
    SELECT COUNT(*) INTO existing_attendance
    FROM attendance_records 
    WHERE user_id = NEW.user_id 
    AND attendance_date = DATE(NEW.created_at);
    
    -- If no attendance record exists, create one
    IF existing_attendance = 0 THEN
        INSERT INTO attendance_records (
            id, 
            user_id, 
            attendance_date, 
            status, 
            first_activity_time, 
            last_activity_time, 
            total_activities,
            is_auto_marked
        ) VALUES (
            CONCAT('att_', UNIX_TIMESTAMP(), '_', SUBSTRING(MD5(RAND()), 1, 8)),
            NEW.user_id,
            DATE(NEW.created_at),
            'present',
            NEW.created_at,
            NEW.created_at,
            1,
            TRUE
        );
    ELSE
        -- Update existing attendance record
        UPDATE attendance_records 
        SET 
            last_activity_time = NEW.created_at,
            total_activities = total_activities + 1,
            updated_at = CURRENT_TIMESTAMP
        WHERE user_id = NEW.user_id 
        AND attendance_date = DATE(NEW.created_at);
    END IF;
END//

DELIMITER ;

-- 7. Create indexes for better performance
CREATE INDEX idx_attendance_records_date_status ON attendance_records(attendance_date, status);
CREATE INDEX idx_attendance_records_user_month ON attendance_records(user_id, attendance_date);
CREATE INDEX idx_attendance_auto_marked ON attendance_records(is_auto_marked);

-- 8. Insert sample attendance data for testing (last 7 days)
INSERT IGNORE INTO attendance_records (id, user_id, attendance_date, status, first_activity_time, total_activities, is_auto_marked)
SELECT 
    CONCAT('att_sample_', up.id, '_', DATE_FORMAT(date_seq.attendance_date, '%Y%m%d')) as id,
    up.id as user_id,
    date_seq.attendance_date,
    CASE 
        WHEN DAYOFWEEK(date_seq.attendance_date) IN (1, 7) THEN 'absent'  -- Weekend
        WHEN RAND() < 0.05 THEN 'absent'  -- 5% random absence
        WHEN RAND() < 0.1 THEN 'late'     -- 10% late
        ELSE 'present'
    END as status,
    CASE 
        WHEN DAYOFWEEK(date_seq.attendance_date) NOT IN (1, 7) AND RAND() >= 0.05 
        THEN TIMESTAMP(date_seq.attendance_date, TIME(ADDTIME('08:00:00', SEC_TO_TIME(RAND() * 3600))))
        ELSE NULL
    END as first_activity_time,
    CASE 
        WHEN DAYOFWEEK(date_seq.attendance_date) NOT IN (1, 7) AND RAND() >= 0.05 
        THEN FLOOR(RAND() * 10) + 1
        ELSE 0
    END as total_activities,
    TRUE as is_auto_marked
FROM user_profiles up
CROSS JOIN (
    SELECT DATE_SUB(CURDATE(), INTERVAL 6 DAY) as attendance_date
    UNION SELECT DATE_SUB(CURDATE(), INTERVAL 5 DAY)
    UNION SELECT DATE_SUB(CURDATE(), INTERVAL 4 DAY)
    UNION SELECT DATE_SUB(CURDATE(), INTERVAL 3 DAY)
    UNION SELECT DATE_SUB(CURDATE(), INTERVAL 2 DAY)
    UNION SELECT DATE_SUB(CURDATE(), INTERVAL 1 DAY)
    UNION SELECT CURDATE()
) date_seq
WHERE up.status = 'active'
AND up.organizational_level IN ('advisor', 'arsm', 'team_leader', 'branch_manager');

-- Note: This migration creates a comprehensive attendance system with automatic tracking
-- based on first daily activity and role-based access control for viewing and updating attendance.
