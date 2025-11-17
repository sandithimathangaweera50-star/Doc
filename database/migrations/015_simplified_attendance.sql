-- Migration: Simplified Attendance System
-- Date: 2025-11-15
-- Description: Simplified attendance with two exclusive permissions - has_attendance and see_attendance

-- 1. Drop existing attendance tables and triggers to start fresh
DROP TRIGGER IF EXISTS auto_mark_attendance_on_activity;
DROP VIEW IF EXISTS attendance_summary;
DROP TABLE IF EXISTS attendance_permissions;
DROP TABLE IF EXISTS attendance_records;

-- 2. Create simplified attendance_records table
CREATE TABLE attendance_records (
    id VARCHAR(36) PRIMARY KEY,
    user_id VARCHAR(36) NOT NULL,
    attendance_date DATE NOT NULL,
    status ENUM('present', 'absent') NOT NULL DEFAULT 'present',
    first_activity_time TIMESTAMP NULL,
    last_activity_time TIMESTAMP NULL,
    total_activities INT DEFAULT 0,
    notes TEXT NULL,
    updated_by VARCHAR(36) NULL,
    updated_at_custom TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES user_profiles(id) ON DELETE CASCADE,
    FOREIGN KEY (updated_by) REFERENCES user_profiles(id) ON DELETE SET NULL,
    UNIQUE KEY unique_user_date (user_id, attendance_date),
    INDEX idx_attendance_date (attendance_date),
    INDEX idx_attendance_user_date (user_id, attendance_date),
    INDEX idx_attendance_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Remove old attendance permissions
DELETE FROM role_permissions WHERE permission_id IN (
    'p065', 'p066', 'p067', 'p068', 'p069', 'p070', 
    'p071', 'p072', 'p073', 'p074', 'p075', 'p076', 'p077'
);

DELETE FROM permissions WHERE id IN (
    'p065', 'p066', 'p067', 'p068', 'p069', 'p070', 
    'p071', 'p072', 'p073', 'p074', 'p075', 'p076', 'p077'
);

-- 4. Add simplified attendance permissions
INSERT INTO permissions (id, name, description, category) VALUES
('p065', 'has_attendance', 'User has attendance tracked - auto-marked on first activity', 'Attendance'),
('p066', 'see_attendance', 'User can view and update attendance records', 'Attendance');

-- 5. Assign has_attendance to regular users (they get marked present)
-- Advisors, ARSM, Team Leaders get has_attendance
INSERT IGNORE INTO role_permissions (id, role_id, permission_id) VALUES
('rp200', 'r013', 'p065'), -- Advisor
('rp201', 'r012', 'p065'), -- ARSM
('rp202', 'r011', 'p065'); -- Team Leader

-- 6. Assign see_attendance to managers (they can view/update attendance)
-- Branch Manager, Regional Manager, Zonal Manager, General Manager, Super Admin
INSERT IGNORE INTO role_permissions (id, role_id, permission_id) VALUES
('rp203', 'r010', 'p066'), -- Branch Manager
('rp204', 'r009', 'p066'), -- Regional Manager
('rp205', 'r008', 'p066'), -- Zonal Manager
('rp206', 'r007', 'p066'), -- General Manager
('rp207', 'r001', 'p066'); -- Super Admin

-- 7. Create trigger for automatic attendance marking on first activity
DELIMITER //

CREATE TRIGGER auto_mark_attendance_on_first_activity
AFTER INSERT ON activity_logs
FOR EACH ROW
BEGIN
    DECLARE has_attendance_perm INT DEFAULT 0;
    DECLARE existing_attendance INT DEFAULT 0;
    
    -- Check if user has 'has_attendance' permission
    SELECT COUNT(*) INTO has_attendance_perm
    FROM user_roles ur
    JOIN role_permissions rp ON ur.role_id = rp.role_id
    WHERE ur.user_id = NEW.user_id 
    AND rp.permission_id = 'p065'
    AND ur.status = 'active';
    
    -- Only proceed if user has 'has_attendance' permission
    IF has_attendance_perm > 0 THEN
        -- Check if attendance already exists for this user and date
        SELECT COUNT(*) INTO existing_attendance
        FROM attendance_records 
        WHERE user_id = NEW.user_id 
        AND attendance_date = DATE(NEW.created_at);
        
        -- If no attendance record exists, create one (first activity of the day)
        IF existing_attendance = 0 THEN
            INSERT INTO attendance_records (
                id, 
                user_id, 
                attendance_date, 
                status, 
                first_activity_time, 
                last_activity_time, 
                total_activities
            ) VALUES (
                CONCAT('att_', UNIX_TIMESTAMP(), '_', SUBSTRING(MD5(RAND()), 1, 8)),
                NEW.user_id,
                DATE(NEW.created_at),
                'present',
                NEW.created_at,
                NEW.created_at,
                1
            );
        ELSE
            -- Update existing attendance record with latest activity
            UPDATE attendance_records 
            SET 
                last_activity_time = NEW.created_at,
                total_activities = total_activities + 1
            WHERE user_id = NEW.user_id 
            AND attendance_date = DATE(NEW.created_at);
        END IF;
    END IF;
END//

DELIMITER ;

-- 8. Create view for attendance reporting
CREATE OR REPLACE VIEW attendance_summary AS
SELECT 
    ar.id,
    ar.user_id,
    ar.attendance_date,
    ar.status,
    ar.first_activity_time,
    ar.last_activity_time,
    ar.total_activities,
    ar.notes,
    ar.updated_by,
    ar.updated_at_custom,
    ar.created_at,
    up.full_name as user_name,
    up.email as user_email,
    up.organizational_level,
    up.team_id,
    t.name as team_name,
    up.branch_id,
    b.name as branch_name,
    b.code as branch_code,
    up.zone_id,
    z.name as zone_name,
    updater.full_name as updated_by_name,
    DAYNAME(ar.attendance_date) as day_name,
    DATE_FORMAT(ar.attendance_date, '%Y-%m') as month_year
FROM attendance_records ar
INNER JOIN user_profiles up ON ar.user_id = up.id
LEFT JOIN teams t ON up.team_id = t.id
LEFT JOIN branches b ON up.branch_id = b.id
LEFT JOIN zones z ON up.zone_id = z.id
LEFT JOIN user_profiles updater ON ar.updated_by = updater.id
WHERE up.status = 'active';

-- 9. Insert sample attendance data for last 7 days
INSERT IGNORE INTO attendance_records (id, user_id, attendance_date, status, first_activity_time, last_activity_time, total_activities)
SELECT 
    CONCAT('att_', up.id, '_', DATE_FORMAT(date_seq.attendance_date, '%Y%m%d')) as id,
    up.id as user_id,
    date_seq.attendance_date,
    CASE 
        WHEN DAYOFWEEK(date_seq.attendance_date) IN (1, 7) THEN 'absent'
        WHEN RAND() < 0.1 THEN 'absent'
        ELSE 'present'
    END as status,
    CASE 
        WHEN DAYOFWEEK(date_seq.attendance_date) NOT IN (1, 7) AND RAND() >= 0.1
        THEN TIMESTAMP(date_seq.attendance_date, TIME(ADDTIME('08:00:00', SEC_TO_TIME(FLOOR(RAND() * 3600)))))
        ELSE NULL
    END as first_activity_time,
    CASE 
        WHEN DAYOFWEEK(date_seq.attendance_date) NOT IN (1, 7) AND RAND() >= 0.1
        THEN TIMESTAMP(date_seq.attendance_date, TIME(ADDTIME('17:00:00', SEC_TO_TIME(FLOOR(RAND() * 3600)))))
        ELSE NULL
    END as last_activity_time,
    CASE 
        WHEN DAYOFWEEK(date_seq.attendance_date) NOT IN (1, 7) AND RAND() >= 0.1
        THEN FLOOR(RAND() * 15) + 1
        ELSE 0
    END as total_activities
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
AND up.id IN (
    SELECT DISTINCT ur.user_id 
    FROM user_roles ur
    JOIN role_permissions rp ON ur.role_id = rp.role_id
    WHERE rp.permission_id = 'p065'
    AND ur.status = 'active'
);

-- Note: This migration creates a simplified attendance system with two exclusive permissions:
-- 1. has_attendance: Users are automatically marked present on first activity
-- 2. see_attendance: Users can view and update attendance records
