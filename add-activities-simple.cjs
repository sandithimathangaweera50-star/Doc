const mysql = require('mysql2/promise');
require('dotenv').config();

async function addActivities() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'lolc'
  });

  console.log('Adding activities...\n');
  
  // Get users with has_attendance
  const [users] = await connection.execute(`
    SELECT DISTINCT up.id, up.full_name
    FROM user_profiles up
    JOIN user_roles ur ON up.id = ur.user_id
    JOIN role_permissions rp ON ur.role_id = rp.role_id
    WHERE rp.permission_id = 'p065'
    AND up.status = 'active'
  `);
  
  let created = 0;
  
  for (const user of users) {
    console.log(`Adding for ${user.full_name}...`);
    
    // Add 10 activities for each of last 5 weekdays
    for (let day = 6; day >= 2; day--) {
      for (let i = 0; i < 10; i++) {
        const hour = 9 + i;
        
        const [result] = await connection.execute(`
          INSERT INTO activity_logs (id, user_id, action, entity_type, created_at)
          VALUES (
            UUID(),
            ?,
            'test_activity',
            'content',
            DATE_SUB(NOW(), INTERVAL ? DAY) + INTERVAL ? HOUR
          )
        `, [user.id, day, hour]);
        
        if (result.affectedRows > 0) created++;
      }
      console.log(`  Day -${day}: 10 activities`);
    }
  }
  
  console.log(`\n✅ Created ${created} activities\n`);
  
  // Show counts
  const [counts] = await connection.execute(`
    SELECT up.full_name, COUNT(*) as activity_count
    FROM activity_logs al
    JOIN user_profiles up ON al.user_id = up.id
    WHERE up.id IN (
      SELECT DISTINCT ur.user_id 
      FROM user_roles ur
      JOIN role_permissions rp ON ur.role_id = rp.role_id
      WHERE rp.permission_id = 'p065'
    )
    GROUP BY up.id
  `);
  
  console.log('Activity counts:');
  console.table(counts);
  
  await connection.end();
  console.log('\n✅ Ready! Click "Update from Activities" button now!');
}

addActivities().catch(console.error);
