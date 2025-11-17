const mysql = require('mysql2/promise');
require('dotenv').config();

async function addRealActivities() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'lolc'
  });

  console.log('Creating activities with correct structure...\n');
  
  // Get users with has_attendance and their org info
  const [users] = await connection.execute(`
    SELECT DISTINCT up.id, up.full_name, up.team_id, up.branch_id, up.zone_id
    FROM user_profiles up
    JOIN user_roles ur ON up.id = ur.user_id
    JOIN role_permissions rp ON ur.role_id = rp.role_id
    WHERE rp.permission_id = 'p065'
    AND up.status = 'active'
  `);
  
  // Get a category
  const [categories] = await connection.execute(`SELECT id FROM activity_categories LIMIT 1`);
  const categoryId = categories[0]?.id || 'cat_default';
  
  let created = 0;
  
  for (const user of users) {
    console.log(`Creating activities for ${user.full_name}...`);
    
    // Create activities for last 5 weekdays
    for (let day = 6; day >= 2; day--) {
      // 8-12 activities per day
      const count = 8 + Math.floor(Math.random() * 5);
      
      for (let i = 0; i < count; i++) {
        const hour = 9 + Math.floor(Math.random() * 9); // 9am-6pm
        
        try {
          await connection.execute(`
            INSERT INTO activity_logs 
            (id, user_id, category, sub_task, title, description, status, team_id, branch_id, zone_id, created_at, submitted_at)
            VALUES (
              UUID(),
              ?,
              ?,
              'Daily Task',
              ?,
              'Test activity for attendance tracking',
              'approved',
              ?,
              ?,
              ?,
              DATE_SUB(NOW(), INTERVAL ? DAY) + INTERVAL ? HOUR,
              DATE_SUB(NOW(), INTERVAL ? DAY) + INTERVAL ? HOUR
            )
          `, [
            user.id,
            categoryId,
            `Activity ${i+1} for day -${day}`,
            user.team_id,
            user.branch_id,
            user.zone_id,
            day, hour,
            day, hour
          ]);
          created++;
        } catch (error) {
          // Continue on error
        }
      }
      console.log(`  Day -${day}: ${count} activities`);
    }
    console.log('');
  }
  
  console.log(`✅ Created ${created} activities\n`);
  
  // Show final counts
  const [counts] = await connection.execute(`
    SELECT 
      up.full_name,
      COUNT(*) as total_activities,
      COUNT(DISTINCT DATE(al.created_at)) as days_with_activities
    FROM activity_logs al
    JOIN user_profiles up ON al.user_id = up.id
    WHERE up.id IN (
      SELECT DISTINCT ur.user_id 
      FROM user_roles ur
      JOIN role_permissions rp ON ur.role_id = rp.role_id
      WHERE rp.permission_id = 'p065'
    )
    GROUP BY up.id
    ORDER BY up.full_name
  `);
  
  console.log('📊 Final activity counts:');
  console.table(counts);
  
  await connection.end();
  
  console.log('\n✅ Done! Now:');
  console.log('1. Make sure backend server is running');
  console.log('2. Click "Update from Activities" button');
  console.log('3. Should see ~20 attendance records (4 users × 5 days each)!\n');
}

addRealActivities().catch(console.error);
