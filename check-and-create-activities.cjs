const mysql = require('mysql2/promise');
require('dotenv').config();

async function checkAndCreateActivities() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'lolc'
  });

  console.log('Checking activities and creating test data...\n');
  
  // 1. Check if activity_logs table exists and has data
  const [activityCount] = await connection.execute(`
    SELECT COUNT(*) as count FROM activity_logs
  `);
  
  console.log(`📊 Total activities in database: ${activityCount[0].count}`);
  
  // 2. Get users with has_attendance permission
  const [usersWithPerm] = await connection.execute(`
    SELECT DISTINCT up.id, up.full_name, up.email
    FROM user_profiles up
    JOIN user_roles ur ON up.id = ur.user_id
    JOIN role_permissions rp ON ur.role_id = rp.role_id
    WHERE rp.permission_id = 'p065'
    AND up.status = 'active'
  `);
  
  console.log(`\n👥 Users with has_attendance permission: ${usersWithPerm.length}`);
  usersWithPerm.forEach(u => console.log(`  - ${u.full_name} (${u.email})`));
  
  // 3. Check activities for these users
  if (usersWithPerm.length > 0) {
    const userIds = usersWithPerm.map(u => u.id);
    const placeholders = userIds.map(() => '?').join(',');
    
    const [userActivities] = await connection.execute(`
      SELECT user_id, COUNT(*) as count
      FROM activity_logs
      WHERE user_id IN (${placeholders})
      GROUP BY user_id
    `, userIds);
    
    console.log(`\n📝 Activities from these users:`);
    if (userActivities.length === 0) {
      console.log('  ❌ No activities found!');
      console.log('\n🔨 Creating sample activities for testing...');
      
      // Create sample activities for each user over the last 7 days
      for (const user of usersWithPerm) {
        for (let day = 6; day >= 0; day--) {
          const activitiesPerDay = Math.floor(Math.random() * 10) + 3; // 3-12 activities per day
          
          for (let i = 0; i < activitiesPerDay; i++) {
            const hour = 8 + Math.floor(Math.random() * 10); // 8am - 6pm
            const minute = Math.floor(Math.random() * 60);
            
            await connection.execute(`
              INSERT INTO activity_logs (id, user_id, action, entity_type, created_at)
              VALUES (
                CONCAT('act_', UUID()),
                ?,
                'test_activity',
                'test',
                DATE_SUB(CURDATE(), INTERVAL ? DAY) + INTERVAL ? HOUR + INTERVAL ? MINUTE
              )
            `, [user.id, day, hour, minute]);
          }
          
          console.log(`  ✓ Created ${activitiesPerDay} activities for ${user.full_name} on day -${day}`);
        }
      }
      
      console.log('\n✅ Sample activities created!');
    } else {
      userActivities.forEach(ua => {
        const user = usersWithPerm.find(u => u.id === ua.user_id);
        console.log(`  - ${user.full_name}: ${ua.count} activities`);
      });
    }
  } else {
    console.log('\n❌ No users found with has_attendance permission!');
  }
  
  // 4. Show current attendance records
  const [attendance] = await connection.execute(`
    SELECT COUNT(*) as count FROM attendance_records
  `);
  
  console.log(`\n📋 Current attendance records: ${attendance[0].count}`);
  
  await connection.end();
  
  console.log('\n✨ Done! Now click "Update from Activities" button to generate attendance.');
}

checkAndCreateActivities().catch(console.error);
