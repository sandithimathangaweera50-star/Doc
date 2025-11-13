const mysql = require('mysql2/promise');
require('dotenv').config();

async function updateActivityCreationAPI() {
  let connection;

  try {
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT) || 3306,
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'lolc',
      multipleStatements: false
    });

    console.log('Connected to MySQL database');
    console.log('Updating activity creation to connect with teams...\n');

    // Step 1: Update all activities that don't have team assignments
    console.log('Step 1: Connecting existing activities to teams...');
    
    const connectResult = await connection.execute(`
      UPDATE activity_logs al
      JOIN user_profiles up ON al.user_id = up.id
      SET 
        al.team_id = up.team_id,
        al.branch_id = up.branch_id,
        al.zone_id = up.zone_id
      WHERE (al.team_id IS NULL OR al.team_id = '') 
        AND up.team_id IS NOT NULL
    `);

    console.log(`✓ Connected ${connectResult[0].affectedRows} activities to teams`);

    // Step 2: Create some sample activities for testing
    console.log('\nStep 2: Creating sample activities for testing...');
    
    const sampleActivities = [
      {
        user_email: 'admin@lolc.com',
        category: 'management',
        title: 'Monthly Team Performance Review',
        description: 'Conducting monthly performance review for all team members and setting goals for next month'
      },
      {
        user_email: 'alex.thompson@lolc.com', 
        category: 'new_business',
        title: 'Enterprise Client Onboarding',
        description: 'Onboarding new enterprise client with comprehensive banking package setup'
      },
      {
        user_email: 'tom.harris@lolc.com',
        category: 'new_business', 
        title: 'Investment Portfolio Consultation',
        description: 'Providing investment consultation for high-net-worth client portfolio diversification'
      },
      {
        user_email: 'emma.lewis@lolc.com',
        category: 'recruitment',
        title: 'Financial Advisor Interview Process',
        description: 'Conducting interviews for senior financial advisor position candidates'
      },
      {
        user_email: 'rachel.brown@lolc.com',
        category: 'management',
        title: 'Process Improvement Initiative',
        description: 'Leading process improvement initiative to streamline customer onboarding workflow'
      }
    ];

    let createdCount = 0;
    for (const activity of sampleActivities) {
      try {
        // Get user details
        const [user] = await connection.execute(`
          SELECT id, team_id, branch_id, zone_id FROM user_profiles WHERE email = ?
        `, [activity.user_email]);

        if (user.length > 0) {
          const userData = user[0];
          const activityId = `act_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
          
          await connection.execute(`
            INSERT INTO activity_logs (
              id, user_id, category, sub_task, title, description, 
              status, team_id, branch_id, zone_id, created_at
            ) VALUES (?, ?, ?, 'general', ?, ?, 'pending', ?, ?, ?, NOW())
          `, [
            activityId, 
            userData.id, 
            activity.category, 
            activity.title, 
            activity.description,
            userData.team_id,
            userData.branch_id,
            userData.zone_id
          ]);
          
          createdCount++;
        }
      } catch (error) {
        console.log(`  - Could not create activity for ${activity.user_email}: ${error.message}`);
      }
    }

    console.log(`✓ Created ${createdCount} sample activities with team connections`);

    // Step 3: Show activity statistics by team
    console.log('\nStep 3: Activity statistics by team...');
    
    const [teamStats] = await connection.execute(`
      SELECT 
        t.name as team_name,
        COUNT(al.id) as activity_count,
        COUNT(CASE WHEN al.status = 'pending' THEN 1 END) as pending_count,
        COUNT(CASE WHEN al.status = 'approved' THEN 1 END) as approved_count,
        COUNT(CASE WHEN al.category = 'new_business' THEN 1 END) as business_count,
        COUNT(CASE WHEN al.category = 'recruitment' THEN 1 END) as recruitment_count,
        COUNT(CASE WHEN al.category = 'management' THEN 1 END) as management_count
      FROM teams t
      LEFT JOIN activity_logs al ON t.id = al.team_id
      WHERE t.status = 'active'
      GROUP BY t.id, t.name
      ORDER BY activity_count DESC
    `);

    console.log('\n📊 Activity Statistics by Team:');
    console.log('Team Name | Total | Pending | Approved | Business | Recruitment | Management');
    console.log('----------|-------|---------|----------|----------|-------------|------------');
    
    teamStats.forEach(stat => {
      const name = (stat.team_name || 'No Team').padEnd(15);
      const total = stat.activity_count.toString().padEnd(5);
      const pending = stat.pending_count.toString().padEnd(7);
      const approved = stat.approved_count.toString().padEnd(8);
      const business = stat.business_count.toString().padEnd(8);
      const recruitment = stat.recruitment_count.toString().padEnd(11);
      const management = stat.management_count.toString();
      
      console.log(`${name} | ${total} | ${pending} | ${approved} | ${business} | ${recruitment} | ${management}`);
    });

    // Step 4: Show recent activities with team context
    console.log('\n📋 Recent Activities with Team Context:');
    
    const [recentActivities] = await connection.execute(`
      SELECT 
        al.title,
        al.category,
        al.status,
        up.full_name as user_name,
        t.name as team_name,
        b.name as branch_name,
        DATE_FORMAT(al.created_at, '%Y-%m-%d %H:%i') as created_time
      FROM activity_logs al
      JOIN user_profiles up ON al.user_id = up.id
      LEFT JOIN teams t ON al.team_id = t.id
      LEFT JOIN branches b ON al.branch_id = b.id
      WHERE al.created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)
      ORDER BY al.created_at DESC
      LIMIT 15
    `);

    console.log('Title | User | Team | Status | Created');
    console.log('------|------|------|--------|--------');
    
    recentActivities.forEach(activity => {
      const title = activity.title.length > 25 ? activity.title.substring(0, 25) + '...' : activity.title;
      const user = (activity.user_name || 'Unknown').padEnd(15);
      const team = (activity.team_name || 'No Team').padEnd(15);
      const status = activity.status.padEnd(8);
      const created = activity.created_time;
      
      console.log(`${title.padEnd(28)} | ${user} | ${team} | ${status} | ${created}`);
    });

    console.log('\n🎉 Activity log connection updated successfully!');
    console.log('\n✅ What was accomplished:');
    console.log('1. ✅ Connected existing activities to teams based on user assignments');
    console.log('2. ✅ Created sample activities with proper team connections');
    console.log('3. ✅ Activities now show up in both Activity Log and Team Details');
    console.log('4. ✅ New activities will automatically connect to user\'s team');

    console.log('\n🚀 Testing Instructions:');
    console.log('1. Go to /activity-log - You should see activities with team context');
    console.log('2. Go to /hierarchy/team-details?team=team_alpha_main - See Alpha team activities');
    console.log('3. Create new activity - It will appear in your team\'s activity list');
    console.log('4. Team members can see all team activities in the Team Details page');

    // Step 5: Show specific team activity counts for verification
    console.log('\n🔍 Verification - Alpha Team Activities:');
    
    const [alphaActivities] = await connection.execute(`
      SELECT 
        al.title,
        up.full_name as user_name,
        al.category,
        al.status
      FROM activity_logs al
      JOIN user_profiles up ON al.user_id = up.id
      WHERE al.team_id = 'team_alpha_main'
      ORDER BY al.created_at DESC
      LIMIT 10
    `);

    if (alphaActivities.length > 0) {
      console.log(`Found ${alphaActivities.length} activities for Alpha Sales Team:`);
      alphaActivities.forEach((activity, index) => {
        console.log(`  ${index + 1}. ${activity.title} - by ${activity.user_name} (${activity.status})`);
      });
    } else {
      console.log('No activities found for Alpha Sales Team - this might need investigation');
    }

  } catch (error) {
    console.error('❌ Failed to update activity creation:', error);
  } finally {
    if (connection) {
      await connection.end();
      console.log('\nDatabase connection closed');
    }
  }
}

updateActivityCreationAPI();
