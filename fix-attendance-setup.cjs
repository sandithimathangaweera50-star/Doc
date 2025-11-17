const mysql = require('mysql2/promise');
require('dotenv').config();

async function fixSetup() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'lolc'
  });

  console.log('Checking attendance setup...\n');
  
  // 1. Check role permissions
  const [rolePerms] = await connection.execute(`
    SELECT r.id, r.name, p.id as perm_id, p.name as perm_name
    FROM roles r
    JOIN role_permissions rp ON r.id = rp.role_id
    JOIN permissions p ON rp.permission_id = p.id
    WHERE p.id IN ('p065', 'p066')
    ORDER BY r.name, p.name
  `);
  
  console.log('Role Permissions:');
  console.table(rolePerms);
  
  // 2. Check users and their roles
  const [userRoles] = await connection.execute(`
    SELECT up.id, up.full_name, up.email, r.name as role_name
    FROM user_profiles up
    JOIN user_roles ur ON up.id = ur.user_id
    JOIN roles r ON ur.role_id = r.id
    WHERE up.status = 'active'
    LIMIT 10
  `);
  
  console.log('\nUsers and their roles:');
  console.table(userRoles);
  
  // 3. Check which users should have attendance tracked
  const [usersWithHasAttendance] = await connection.execute(`
    SELECT DISTINCT up.id, up.full_name, up.email, r.name as role_name
    FROM user_profiles up
    JOIN user_roles ur ON up.id = ur.user_id
    JOIN roles r ON ur.role_id = r.id
    JOIN role_permissions rp ON r.id = rp.role_id
    WHERE rp.permission_id = 'p065'
    AND up.status = 'active'
  `);
  
  console.log('\nUsers with has_attendance permission:');
  console.table(usersWithHasAttendance);
  
  // 4. Create sample attendance data for these users
  if (usersWithHasAttendance.length > 0) {
    console.log(`\nCreating sample attendance for ${usersWithHasAttendance.length} users...`);
    
    for (const user of usersWithHasAttendance) {
      for (let i = 6; i >= 0; i--) {
        const isWeekend = i === 0 || i === 1; // Last 2 days as weekend
        const status = isWeekend ? 'absent' : 'present';
        
        await connection.execute(`
          INSERT IGNORE INTO attendance_records 
          (id, user_id, attendance_date, status, first_activity_time, last_activity_time, total_activities)
          VALUES (
            CONCAT('att_', ?, '_', DATE_FORMAT(DATE_SUB(CURDATE(), INTERVAL ? DAY), '%Y%m%d')),
            ?,
            DATE_SUB(CURDATE(), INTERVAL ? DAY),
            ?,
            CASE WHEN ? = 'present' THEN TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL ? DAY), '09:00:00') ELSE NULL END,
            CASE WHEN ? = 'present' THEN TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL ? DAY), '17:00:00') ELSE NULL END,
            CASE WHEN ? = 'present' THEN FLOOR(5 + RAND() * 10) ELSE 0 END
          )
        `, [user.id, i, user.id, i, status, status, i, status, i, status]);
      }
      console.log(`✓ ${user.full_name} (${user.role_name})`);
    }
  } else {
    console.log('\n❌ No users found with has_attendance permission!');
    console.log('Creating test users with proper roles...\n');
    
    // Create test advisor if doesn't exist
    const advisorId = 'test_advisor_001';
    await connection.execute(`
      INSERT IGNORE INTO user_profiles (id, email, password_hash, full_name, status, organizational_level)
      VALUES (?, 'advisor@test.com', ?, 'Test Advisor', 'active', 'advisor')
    `, [advisorId, '$argon2id$v=19$m=65536,t=3,p=4$salt$hash']);
    
    await connection.execute(`
      INSERT IGNORE INTO user_roles (id, user_id, role_id)
      VALUES ('ur_test_adv', ?, 'r013')
    `, [advisorId]);
    
    console.log('✅ Created test advisor with has_attendance permission');
    
    // Create sample data for test advisor
    for (let i = 6; i >= 0; i--) {
      const isWeekend = i === 0 || i === 1;
      const status = isWeekend ? 'absent' : 'present';
      
      await connection.execute(`
        INSERT IGNORE INTO attendance_records 
        (id, user_id, attendance_date, status, first_activity_time, last_activity_time, total_activities)
        VALUES (
          CONCAT('att_test_', DATE_FORMAT(DATE_SUB(CURDATE(), INTERVAL ? DAY), '%Y%m%d')),
          ?,
          DATE_SUB(CURDATE(), INTERVAL ? DAY),
          ?,
          CASE WHEN ? = 'present' THEN TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL ? DAY), '09:00:00') ELSE NULL END,
          CASE WHEN ? = 'present' THEN TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL ? DAY), '17:00:00') ELSE NULL END,
          CASE WHEN ? = 'present' THEN FLOOR(5 + RAND() * 10) ELSE 0 END
        )
      `, [i, advisorId, i, status, status, i, status, i, status]);
    }
    console.log('✅ Created 7 days of sample attendance data');
  }
  
  // Final count
  const [finalCount] = await connection.execute(`
    SELECT COUNT(*) as count FROM attendance_records
  `);
  
  console.log(`\n📊 Total attendance records: ${finalCount[0].count}`);
  
  // Show sample
  const [sample] = await connection.execute(`
    SELECT ar.attendance_date, ar.status, up.full_name, ar.total_activities
    FROM attendance_records ar
    JOIN user_profiles up ON ar.user_id = up.id
    ORDER BY ar.attendance_date DESC
    LIMIT 10
  `);
  
  if (sample.length > 0) {
    console.log('\nSample records:');
    console.table(sample);
  }
  
  await connection.end();
  
  console.log('\n✅ Setup complete! Refresh the attendance page.');
}

fixSetup().catch(console.error);
