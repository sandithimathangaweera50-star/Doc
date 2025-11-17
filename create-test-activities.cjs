const mysql = require('mysql2/promise');
require('dotenv').config();

async function createTestActivities() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'lolc'
  });

  console.log('Creating test activities for attendance testing...\n');
  
  // Get users with has_attendance permission
  const [users] = await connection.execute(`
    SELECT DISTINCT up.id, up.full_name, up.email
    FROM user_profiles up
    JOIN user_roles ur ON up.id = ur.user_id
    JOIN role_permissions rp ON ur.role_id = rp.role_id
    WHERE rp.permission_id = 'p065'
    AND up.status = 'active'
  `);
  
  console.log(`Found ${users.length} users with has_attendance permission\n`);
  
  let totalCreated = 0;
  
  // Create activities for last 7 days for each user
  for (const user of users) {
    console.log(`Creating activities for: ${user.full_name}`);
    
    for (let day = 6; day >= 0; day--) {
      const isWeekend = day <= 1; // Last 2 days as weekend
      
      if (!isWeekend) {
        // Create 5-15 activities per weekday
        const activitiesCount = Math.floor(Math.random() * 11) + 5;
        
        for (let i = 0; i < activitiesCount; i++) {
          const hour = 8 + Math.floor(Math.random() * 10); // 8am - 6pm
          const minute = Math.floor(Math.random() * 60);
          const second = Math.floor(Math.random() * 60);
          
          try {
            await connection.execute(`
              INSERT INTO activity_logs (id, user_id, action, entity_type, entity_id, created_at)
              VALUES (
                UUID(),
                ?,
                'test_activity',
                'test_entity',
                'test_id',
                TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL ? DAY), SEC_TO_TIME(? * 3600 + ? * 60 + ?))
              )
            `, [user.id, day, hour, minute, second]);
            totalCreated++;
          } catch (error) {
            // Ignore duplicates
          }
        }
        
        console.log(`  ✓ Day -${day}: ${activitiesCount} activities`);
      }
    }
    console.log('');
  }
  
  console.log(`✅ Created ${totalCreated} total test activities\n`);
  
  // Verify activities per user
  const [userActivities] = await connection.execute(`
    SELECT up.full_name, COUNT(*) as count, MIN(DATE(al.created_at)) as first_date, MAX(DATE(al.created_at)) as last_date
    FROM activity_logs al
    JOIN user_profiles up ON al.user_id = up.id
    JOIN user_roles ur ON up.id = ur.user_id
    JOIN role_permissions rp ON ur.role_id = rp.role_id
    WHERE rp.permission_id = 'p065'
    GROUP BY up.id, up.full_name
    ORDER BY up.full_name
  `);
  
  console.log('📊 Activities per user:');
  console.table(userActivities);
  
  await connection.end();
  
  console.log('\n✨ Done! Now:');
  console.log('1. Make sure backend server is running (node server.cjs)');
  console.log('2. Go to browser and click "Update from Activities" button');
  console.log('3. You should see attendance records for all users across multiple days!\n');
}

createTestActivities().catch(console.error);
