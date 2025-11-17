const mysql = require('mysql2/promise');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

async function setupAttendanceModule() {
  let connection;

  try {
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT) || 3306,
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'lolc',
      multipleStatements: true
    });

    console.log('Connected to MySQL database');
    console.log('Setting up Attendance Module...\n');

    // Run the attendance migration
    const migrationPath = path.join(__dirname, 'migrations', '014_attendance_module.sql');
    const fs = require('fs');
    const migrationSQL = fs.readFileSync(migrationPath, 'utf8');

    console.log('Executing attendance module migration...');
    await connection.query(migrationSQL);
    console.log('✓ Attendance module migration completed');

    // Set up default attendance permissions for existing users
    console.log('\nSetting up default attendance permissions...');
    
    // Get all users with their organizational levels
    const [users] = await connection.execute(`
      SELECT up.id, up.email, up.organizational_level, up.full_name,
             r.name as role_name
      FROM user_profiles up
      LEFT JOIN user_roles ur ON up.id = ur.user_id
      LEFT JOIN roles r ON ur.role_id = r.id
      WHERE up.status = 'active'
    `);

    let permissionsAdded = 0;
    for (const user of users) {
      let attendanceScope = 'own';
      let canViewAttendance = true;
      let canUpdateAttendance = false;

      // Set permissions based on organizational level
      switch (user.organizational_level) {
        case 'general_manager':
          attendanceScope = 'all';
          canViewAttendance = true;
          canUpdateAttendance = true;
          break;
        case 'zonal_manager':
          attendanceScope = 'zone';
          canViewAttendance = true;
          canUpdateAttendance = true;
          break;
        case 'regional_manager':
          attendanceScope = 'region';
          canViewAttendance = true;
          canUpdateAttendance = true;
          break;
        case 'branch_manager':
          attendanceScope = 'branch';
          canViewAttendance = true;
          canUpdateAttendance = true;
          break;
        case 'team_leader':
          attendanceScope = 'team';
          canViewAttendance = true;
          canUpdateAttendance = true;
          break;
        case 'arsm':
          attendanceScope = 'team';
          canViewAttendance = true;
          canUpdateAttendance = false;
          break;
        case 'advisor':
          attendanceScope = 'own';
          canViewAttendance = true;
          canUpdateAttendance = false;
          break;
      }

      // Insert attendance permissions
      try {
        await connection.execute(`
          INSERT IGNORE INTO attendance_permissions 
          (id, user_id, can_view_attendance, can_update_attendance, attendance_scope)
          VALUES (UUID(), ?, ?, ?, ?)
        `, [user.id, canViewAttendance, canUpdateAttendance, attendanceScope]);
        
        permissionsAdded++;
      } catch (error) {
        console.log(`  - Could not set attendance permissions for ${user.email}: ${error.message}`);
      }
    }

    console.log(`✓ Set attendance permissions for ${permissionsAdded} users`);

    // Verify the setup
    console.log('\n📊 Attendance Module Setup Summary:');
    
    const [attendanceStats] = await connection.execute(`
      SELECT 
        (SELECT COUNT(*) FROM attendance_records) as total_records,
        (SELECT COUNT(DISTINCT user_id) FROM attendance_records) as users_with_attendance,
        (SELECT COUNT(*) FROM attendance_permissions) as user_permissions,
        (SELECT COUNT(*) FROM permissions WHERE category = 'Attendance') as attendance_permissions,
        (SELECT COUNT(*) FROM attendance_records WHERE status = 'present') as present_records,
        (SELECT COUNT(*) FROM attendance_records WHERE is_auto_marked = TRUE) as auto_marked_records
    `);

    const stats = attendanceStats[0];
    console.log(`  - Total Attendance Records: ${stats.total_records}`);
    console.log(`  - Users with Attendance: ${stats.users_with_attendance}`);
    console.log(`  - User Permissions: ${stats.user_permissions}`);
    console.log(`  - Attendance Permissions: ${stats.attendance_permissions}`);
    console.log(`  - Present Records: ${stats.present_records}`);
    console.log(`  - Auto-marked Records: ${stats.auto_marked_records}`);

    // Show attendance summary for today
    console.log('\n📅 Today\'s Attendance Summary:');
    const [todayStats] = await connection.execute(`
      SELECT 
        status,
        COUNT(*) as count
      FROM attendance_records 
      WHERE attendance_date = CURDATE()
      GROUP BY status
      ORDER BY count DESC
    `);

    if (todayStats.length > 0) {
      todayStats.forEach(stat => {
        console.log(`  - ${stat.status}: ${stat.count} users`);
      });
    } else {
      console.log('  - No attendance records for today yet');
    }

    // Show recent attendance activity
    console.log('\n📈 Recent Attendance Activity:');
    const [recentActivity] = await connection.execute(`
      SELECT 
        DATE(attendance_date) as date,
        COUNT(*) as total_records,
        COUNT(CASE WHEN status = 'present' THEN 1 END) as present_count,
        COUNT(CASE WHEN status = 'absent' THEN 1 END) as absent_count
      FROM attendance_records 
      WHERE attendance_date >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)
      GROUP BY DATE(attendance_date)
      ORDER BY date DESC
      LIMIT 7
    `);

    recentActivity.forEach(activity => {
      console.log(`  - ${activity.date}: ${activity.present_count}/${activity.total_records} present (${activity.absent_count} absent)`);
    });

    console.log('\n🎉 Attendance Module setup completed successfully!');
    console.log('\n🚀 Next Steps:');
    console.log('1. Restart your server to load new API endpoints');
    console.log('2. Navigate to /attendance to access the attendance module');
    console.log('3. Create activities to test automatic attendance marking');
    console.log('4. Use attendance update functionality to modify records');

    console.log('\n📋 Key Features:');
    console.log('- ✅ Automatic attendance marking on first daily activity');
    console.log('- ✅ Role-based attendance viewing and updating');
    console.log('- ✅ Date range filtering and user filtering');
    console.log('- ✅ Manual attendance updates with audit trail');
    console.log('- ✅ Comprehensive attendance reporting');

  } catch (error) {
    console.error('❌ Failed to setup attendance module:', error);
  } finally {
    if (connection) {
      await connection.end();
      console.log('\nDatabase connection closed');
    }
  }
}

setupAttendanceModule();
