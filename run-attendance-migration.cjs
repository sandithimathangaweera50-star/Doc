// Simple script to run attendance migration line by line
const mysql = require('mysql2/promise');
require('dotenv').config();

async function runMigration() {
  let connection;
  
  try {
    console.log('🔌 Connecting to database...');
    
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'lolc'
    });

    console.log('✅ Connected\n');

    // Step 1: Drop existing structures
    console.log('Step 1: Cleaning up old structures...');
    try { await connection.query('DROP TRIGGER IF EXISTS auto_mark_attendance_on_activity'); } catch(e) {}
    try { await connection.query('DROP TRIGGER IF EXISTS auto_mark_attendance_on_first_activity'); } catch(e) {}
    try { await connection.query('DROP VIEW IF EXISTS attendance_summary'); } catch(e) {}
    try { await connection.query('DROP TABLE IF EXISTS attendance_permissions'); } catch(e) {}
    try { await connection.query('DROP TABLE IF EXISTS attendance_records'); } catch(e) {}
    console.log('✓ Cleaned up\n');

    // Step 2: Create attendance_records table
    console.log('Step 2: Creating attendance_records table...');
    await connection.query(`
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
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci
    `);
    console.log('✓ Table created\n');

    // Step 3: Remove old permissions
    console.log('Step 3: Updating permissions...');
    await connection.query(`
      DELETE FROM role_permissions WHERE permission_id IN (
        'p065', 'p066', 'p067', 'p068', 'p069', 'p070', 
        'p071', 'p072', 'p073', 'p074', 'p075', 'p076', 'p077'
      )
    `);
    await connection.query(`
      DELETE FROM permissions WHERE id IN (
        'p065', 'p066', 'p067', 'p068', 'p069', 'p070', 
        'p071', 'p072', 'p073', 'p074', 'p075', 'p076', 'p077'
      )
    `);
    
    // Add new simplified permissions
    await connection.query(`
      INSERT INTO permissions (id, name, description, category) VALUES
      ('p065', 'has_attendance', 'User has attendance tracked - auto-marked on first activity', 'Attendance'),
      ('p066', 'see_attendance', 'User can view and update attendance records', 'Attendance')
    `);
    console.log('✓ Permissions updated\n');

    // Step 4: Assign permissions to roles
    console.log('Step 4: Assigning permissions to roles...');
    
    // has_attendance for Advisors, ARSM, Team Leaders
    await connection.query(`
      INSERT IGNORE INTO role_permissions (id, role_id, permission_id) VALUES
      ('rp200', 'r013', 'p065'),
      ('rp201', 'r012', 'p065'),
      ('rp202', 'r011', 'p065')
    `);
    
    // see_attendance for Managers
    await connection.query(`
      INSERT IGNORE INTO role_permissions (id, role_id, permission_id) VALUES
      ('rp203', 'r010', 'p066'),
      ('rp204', 'r009', 'p066'),
      ('rp205', 'r008', 'p066'),
      ('rp206', 'r007', 'p066'),
      ('rp207', 'r001', 'p066')
    `);
    console.log('✓ Permissions assigned\n');

    // Step 5: Create trigger
    console.log('Step 5: Creating attendance trigger...');
    await connection.query(`
      CREATE TRIGGER auto_mark_attendance_on_first_activity
      AFTER INSERT ON activity_logs
      FOR EACH ROW
      BEGIN
          DECLARE has_attendance_perm INT DEFAULT 0;
          DECLARE existing_attendance INT DEFAULT 0;
          
          SELECT COUNT(*) INTO has_attendance_perm
          FROM user_roles ur
          JOIN role_permissions rp ON ur.role_id = rp.role_id
          WHERE ur.user_id = NEW.user_id 
          AND rp.permission_id = 'p065'
          AND ur.status = 'active';
          
          IF has_attendance_perm > 0 THEN
              SELECT COUNT(*) INTO existing_attendance
              FROM attendance_records 
              WHERE user_id = NEW.user_id 
              AND attendance_date = DATE(NEW.created_at);
              
              IF existing_attendance = 0 THEN
                  INSERT INTO attendance_records (
                      id, user_id, attendance_date, status, 
                      first_activity_time, last_activity_time, total_activities
                  ) VALUES (
                      CONCAT('att_', UNIX_TIMESTAMP(), '_', SUBSTRING(MD5(RAND()), 1, 8)),
                      NEW.user_id, DATE(NEW.created_at), 'present',
                      NEW.created_at, NEW.created_at, 1
                  );
              ELSE
                  UPDATE attendance_records 
                  SET last_activity_time = NEW.created_at,
                      total_activities = total_activities + 1
                  WHERE user_id = NEW.user_id 
                  AND attendance_date = DATE(NEW.created_at);
              END IF;
          END IF;
      END
    `);
    console.log('✓ Trigger created\n');

    // Step 6: Create view
    console.log('Step 6: Creating attendance_summary view...');
    await connection.query(`
      CREATE OR REPLACE VIEW attendance_summary AS
      SELECT 
        ar.id, ar.user_id, ar.attendance_date, ar.status,
        ar.first_activity_time, ar.last_activity_time, ar.total_activities,
        ar.notes, ar.updated_by, ar.updated_at_custom, ar.created_at,
        up.full_name as user_name, up.email as user_email,
        up.organizational_level, up.team_id, t.name as team_name,
        up.branch_id, b.name as branch_name, b.code as branch_code,
        up.zone_id, z.name as zone_name,
        updater.full_name as updated_by_name,
        DAYNAME(ar.attendance_date) as day_name,
        DATE_FORMAT(ar.attendance_date, '%Y-%m') as month_year
      FROM attendance_records ar
      INNER JOIN user_profiles up ON ar.user_id = up.id
      LEFT JOIN teams t ON up.team_id = t.id
      LEFT JOIN branches b ON up.branch_id = b.id
      LEFT JOIN zones z ON up.zone_id = z.id
      LEFT JOIN user_profiles updater ON ar.updated_by = updater.id
      WHERE up.status = 'active'
    `);
    console.log('✓ View created\n');

    // Step 7: Insert sample data
    console.log('Step 7: Inserting sample attendance data...');
    await connection.query(`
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
      )
    `);
    console.log('✓ Sample data inserted\n');

    // Verification
    const [permissions] = await connection.execute(`SELECT * FROM permissions WHERE id IN ('p065', 'p066')`);
    const [rolePerms] = await connection.execute(`
      SELECT r.name as role_name, p.name as permission_name
      FROM role_permissions rp
      JOIN roles r ON rp.role_id = r.id
      JOIN permissions p ON rp.permission_id = p.id
      WHERE p.id IN ('p065', 'p066')
      ORDER BY p.id, r.name
    `);
    const [recordCount] = await connection.execute(`SELECT COUNT(*) as count FROM attendance_records`);

    console.log('✅ Migration completed successfully!\n');
    console.log('📋 Permissions:');
    permissions.forEach(p => console.log(`  - ${p.id}: ${p.name}`));
    console.log('\n🔐 Role Assignments:');
    rolePerms.forEach(rp => console.log(`  - ${rp.role_name}: ${rp.permission_name}`));
    console.log(`\n📊 Sample records: ${recordCount[0].count}`);
    console.log('\n✨ Simplified attendance system is ready!');

  } catch (error) {
    console.error('\n❌ Error:', error.message);
    throw error;
  } finally {
    if (connection) await connection.end();
  }
}

runMigration().catch(console.error);
