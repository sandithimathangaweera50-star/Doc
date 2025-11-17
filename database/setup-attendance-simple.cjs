const mysql = require('mysql2/promise');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

async function setupAttendanceSimple() {
  let connection;

  try {
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT) || 3306,
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'lolc'
    });

    console.log('Connected to MySQL database');
    console.log('Setting up Attendance Module (Simple)...\n');

    // 1. Create attendance_records table
    console.log('Creating attendance_records table...');
    await connection.execute(`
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
      )
    `);
    console.log('✓ attendance_records table created');

    // 2. Create attendance_permissions table
    console.log('Creating attendance_permissions table...');
    await connection.execute(`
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
      )
    `);
    console.log('✓ attendance_permissions table created');

    // 3. Add attendance permissions
    console.log('Adding attendance permissions...');
    const attendancePermissions = [
      ['p065', 'attendance.view_own', 'View own attendance records', 'Attendance'],
      ['p066', 'attendance.view_team', 'View team attendance records', 'Attendance'],
      ['p067', 'attendance.view_branch', 'View branch attendance records', 'Attendance'],
      ['p068', 'attendance.view_region', 'View regional attendance records', 'Attendance'],
      ['p069', 'attendance.view_zone', 'View zonal attendance records', 'Attendance'],
      ['p070', 'attendance.view_all', 'View all organizational attendance records', 'Attendance'],
      ['p071', 'attendance.update_own', 'Update own attendance records', 'Attendance'],
      ['p072', 'attendance.update_team', 'Update team attendance records', 'Attendance'],
      ['p073', 'attendance.update_branch', 'Update branch attendance records', 'Attendance'],
      ['p074', 'attendance.update_region', 'Update regional attendance records', 'Attendance'],
      ['p075', 'attendance.update_zone', 'Update zonal attendance records', 'Attendance'],
      ['p076', 'attendance.update_all', 'Update all organizational attendance records', 'Attendance'],
      ['p077', 'attendance.admin', 'Full attendance administration', 'Attendance']
    ];

    for (const [id, name, description, category] of attendancePermissions) {
      await connection.execute(`
        INSERT IGNORE INTO permissions (id, name, description, category) 
        VALUES (?, ?, ?, ?)
      `, [id, name, description, category]);
    }
    console.log('✓ Attendance permissions added');

    // 4. Assign permissions to Super Admin
    console.log('Assigning permissions to Super Admin...');
    const [superAdminRole] = await connection.execute(`SELECT id FROM roles WHERE name = 'Super Admin'`);
    if (superAdminRole.length > 0) {
      const roleId = superAdminRole[0].id;
      
      for (const [permId] of attendancePermissions) {
        const rpId = `rp_att_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
        await connection.execute(`
          INSERT IGNORE INTO role_permissions (id, role_id, permission_id) 
          VALUES (?, ?, ?)
        `, [rpId, roleId, permId]);
      }
      console.log('✓ All attendance permissions assigned to Super Admin');
    }

    // 5. Set up user attendance permissions
    console.log('Setting up user attendance permissions...');
    const [users] = await connection.execute(`
      SELECT id, organizational_level FROM user_profiles WHERE status = 'active'
    `);

    let permissionsAdded = 0;
    for (const user of users) {
      let attendanceScope = 'own';
      let canViewAttendance = true;
      let canUpdateAttendance = false;

      switch (user.organizational_level) {
        case 'general_manager':
          attendanceScope = 'all';
          canUpdateAttendance = true;
          break;
        case 'zonal_manager':
          attendanceScope = 'zone';
          canUpdateAttendance = true;
          break;
        case 'regional_manager':
          attendanceScope = 'region';
          canUpdateAttendance = true;
          break;
        case 'branch_manager':
          attendanceScope = 'branch';
          canUpdateAttendance = true;
          break;
        case 'team_leader':
          attendanceScope = 'team';
          canUpdateAttendance = true;
          break;
        case 'arsm':
          attendanceScope = 'team';
          canUpdateAttendance = false;
          break;
        case 'advisor':
          attendanceScope = 'own';
          canUpdateAttendance = false;
          break;
      }

      await connection.execute(`
        INSERT IGNORE INTO attendance_permissions 
        (id, user_id, can_view_attendance, can_update_attendance, attendance_scope)
        VALUES (UUID(), ?, ?, ?, ?)
      `, [user.id, canViewAttendance, canUpdateAttendance, attendanceScope]);
      
      permissionsAdded++;
    }
    console.log(`✓ Set attendance permissions for ${permissionsAdded} users`);

    // 6. Create sample attendance data
    console.log('Creating sample attendance data...');
    const [activeUsers] = await connection.execute(`
      SELECT id FROM user_profiles 
      WHERE status = 'active' 
      AND organizational_level IN ('advisor', 'arsm', 'team_leader', 'branch_manager')
      LIMIT 20
    `);

    let sampleRecords = 0;
    for (let i = 0; i < 7; i++) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];
      
      for (const user of activeUsers) {
        const isWeekend = date.getDay() === 0 || date.getDay() === 6;
        const status = isWeekend ? 'absent' : (Math.random() < 0.9 ? 'present' : 'absent');
        
        if (status === 'present') {
          const hour = 8 + Math.floor(Math.random() * 2); // 8-9 AM
          const minute = Math.floor(Math.random() * 60);
          const activityTime = `${dateStr} ${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}:00`;
          
          await connection.execute(`
            INSERT IGNORE INTO attendance_records 
            (id, user_id, attendance_date, status, first_activity_time, total_activities, is_auto_marked)
            VALUES (UUID(), ?, ?, ?, ?, ?, TRUE)
          `, [user.id, dateStr, status, activityTime, Math.floor(Math.random() * 8) + 1]);
          sampleRecords++;
        } else {
          await connection.execute(`
            INSERT IGNORE INTO attendance_records 
            (id, user_id, attendance_date, status, total_activities, is_auto_marked)
            VALUES (UUID(), ?, ?, ?, 0, TRUE)
          `, [user.id, dateStr, status]);
          sampleRecords++;
        }
      }
    }
    console.log(`✓ Created ${sampleRecords} sample attendance records`);

    // 7. Create attendance summary view
    console.log('Creating attendance summary view...');
    await connection.execute(`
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
      WHERE up.status = 'active'
    `);
    console.log('✓ Attendance summary view created');

    // 8. Verification
    console.log('\n📊 Attendance Module Setup Summary:');
    const [stats] = await connection.execute(`
      SELECT 
        (SELECT COUNT(*) FROM attendance_records) as total_records,
        (SELECT COUNT(DISTINCT user_id) FROM attendance_records) as users_with_attendance,
        (SELECT COUNT(*) FROM attendance_permissions) as user_permissions,
        (SELECT COUNT(*) FROM permissions WHERE category = 'Attendance') as attendance_permissions
    `);

    const summary = stats[0];
    console.log(`  - Total Attendance Records: ${summary.total_records}`);
    console.log(`  - Users with Attendance: ${summary.users_with_attendance}`);
    console.log(`  - User Permissions: ${summary.user_permissions}`);
    console.log(`  - Attendance Permissions: ${summary.attendance_permissions}`);

    console.log('\n🎉 Attendance Module setup completed successfully!');
    console.log('\n🚀 Key Features:');
    console.log('- ✅ Role-based attendance viewing and updating');
    console.log('- ✅ Date range filtering and user filtering');
    console.log('- ✅ Manual attendance updates with audit trail');
    console.log('- ✅ Comprehensive attendance reporting');
    console.log('- ✅ Sample data for testing');

  } catch (error) {
    console.error('❌ Failed to setup attendance module:', error);
  } finally {
    if (connection) {
      await connection.end();
      console.log('\nDatabase connection closed');
    }
  }
}

setupAttendanceSimple();
