const mysql = require('mysql2/promise');
require('dotenv').config();

async function checkData() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'lolc'
  });

  const [records] = await connection.execute(`
    SELECT COUNT(*) as count FROM attendance_records
  `);
  
  console.log(`Attendance records in database: ${records[0].count}`);
  
  if (records[0].count === 0) {
    console.log('\n❌ No attendance records found!');
    console.log('📝 Creating sample data...');
    
    // Get users with has_attendance permission
    const [users] = await connection.execute(`
      SELECT DISTINCT up.id, up.full_name
      FROM user_profiles up
      JOIN user_roles ur ON up.id = ur.user_id
      JOIN role_permissions rp ON ur.role_id = rp.role_id
      WHERE rp.permission_id = 'p065'
      AND up.status = 'active'
      LIMIT 5
    `);
    
    console.log(`Found ${users.length} users with has_attendance permission`);
    
    // Create sample records for last 7 days
    const dates = [];
    for (let i = 6; i >= 0; i--) {
      dates.push(`DATE_SUB(CURDATE(), INTERVAL ${i} DAY)`);
    }
    
    for (const user of users) {
      for (let i = 0; i < dates.length; i++) {
        const status = (i === 5 || i === 6) ? 'absent' : 'present'; // Weekend absent
        await connection.execute(`
          INSERT INTO attendance_records (id, user_id, attendance_date, status, first_activity_time, last_activity_time, total_activities)
          VALUES (
            CONCAT('att_', ?, '_', DATE_FORMAT(${dates[i]}, '%Y%m%d')),
            ?,
            ${dates[i]},
            ?,
            CASE WHEN ? = 'present' THEN TIMESTAMP(${dates[i]}, '09:00:00') ELSE NULL END,
            CASE WHEN ? = 'present' THEN TIMESTAMP(${dates[i]}, '17:00:00') ELSE NULL END,
            CASE WHEN ? = 'present' THEN 5 ELSE 0 END
          )
        `, [user.id, user.id, status, status, status, status]);
      }
      console.log(`✓ Created 7 days of attendance for ${user.full_name}`);
    }
    
    const [newCount] = await connection.execute(`SELECT COUNT(*) as count FROM attendance_records`);
    console.log(`\n✅ Created ${newCount[0].count} attendance records`);
  } else {
    console.log('✅ Attendance data exists');
    
    const [sample] = await connection.execute(`
      SELECT ar.*, up.full_name
      FROM attendance_records ar
      JOIN user_profiles up ON ar.user_id = up.id
      ORDER BY ar.attendance_date DESC
      LIMIT 5
    `);
    
    console.log('\nSample records:');
    console.table(sample.map(r => ({
      date: r.attendance_date,
      user: r.full_name,
      status: r.status,
      activities: r.total_activities
    })));
  }
  
  await connection.end();
}

checkData();
