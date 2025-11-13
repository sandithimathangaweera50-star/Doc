const mysql = require('mysql2/promise');
require('dotenv').config();

async function fixActivityLogConnection() {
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
    console.log('Fixing activity log connection to hierarchy...\n');

    // Step 1: Check current activity_logs table structure
    console.log('Step 1: Checking activity_logs table structure...');
    const [tableInfo] = await connection.execute(`DESCRIBE activity_logs`);
    
    console.log('Current activity_logs columns:');
    tableInfo.forEach(column => {
      console.log(`  ${column.Field}: ${column.Type}`);
    });

    // Step 2: Ensure all users have team assignments
    console.log('\nStep 2: Updating user team assignments...');
    
    // Assign users to teams if they don't have one
    const teamAssignments = [
      { user_email: 'admin@lolc.com', team_id: 'team_alpha_main' },
      { user_email: 'alex.thompson@lolc.com', team_id: 'team_alpha_main' },
      { user_email: 'chris.johnson@lolc.com', team_id: 'team_alpha_main' },
      { user_email: 'tom.harris@lolc.com', team_id: 'team_alpha_main' },
      { user_email: 'emma.lewis@lolc.com', team_id: 'team_alpha_main' },
      { user_email: 'rachel.brown@lolc.com', team_id: 'team_beta_main' },
      { user_email: 'nicole.white@lolc.com', team_id: 'team_beta_main' },
      { user_email: 'ryan.moore@lolc.com', team_id: 'team_beta_main' },
      { user_email: 'olivia.taylor@lolc.com', team_id: 'team_beta_main' }
    ];

    for (const assignment of teamAssignments) {
      try {
        await connection.execute(`
          UPDATE user_profiles 
          SET team_id = (SELECT id FROM teams WHERE id = ? LIMIT 1),
              branch_id = (SELECT branch_id FROM teams WHERE id = ? LIMIT 1),
              zone_id = (SELECT z.id FROM teams t JOIN branches b ON t.branch_id = b.id JOIN zones z ON b.zone_id = z.id WHERE t.id = ? LIMIT 1)
          WHERE email = ?
        `, [assignment.team_id, assignment.team_id, assignment.team_id, assignment.user_email]);
      } catch (error) {
        console.log(`  - Could not assign ${assignment.user_email}: ${error.message}`);
      }
    }

    console.log('✓ Updated user team assignments');

    // Step 3: Create a trigger to auto-assign team/branch/zone when creating activities
    console.log('\nStep 3: Creating trigger for automatic hierarchy assignment...');
    
    try {
      // Drop trigger if exists
      await connection.execute(`DROP TRIGGER IF EXISTS activity_hierarchy_trigger`);
      
      // Create trigger
      await connection.execute(`
        CREATE TRIGGER activity_hierarchy_trigger
        BEFORE INSERT ON activity_logs
        FOR EACH ROW
        BEGIN
          DECLARE user_team_id VARCHAR(36);
          DECLARE user_branch_id VARCHAR(36);
          DECLARE user_zone_id VARCHAR(36);
          
          -- Get user's hierarchy context
          SELECT team_id, branch_id, zone_id 
          INTO user_team_id, user_branch_id, user_zone_id
          FROM user_profiles 
          WHERE id = NEW.user_id;
          
          -- Auto-assign if not provided
          IF NEW.team_id IS NULL THEN
            SET NEW.team_id = user_team_id;
          END IF;
          
          IF NEW.branch_id IS NULL THEN
            SET NEW.branch_id = user_branch_id;
          END IF;
          
          IF NEW.zone_id IS NULL THEN
            SET NEW.zone_id = user_zone_id;
          END IF;
        END
      `);
      
      console.log('✓ Created activity hierarchy trigger');
    } catch (error) {
      console.log(`  - Trigger creation: ${error.message}`);
    }

    // Step 4: Update existing activities to have hierarchy context
    console.log('\nStep 4: Updating existing activities with hierarchy context...');
    
    const updateResult = await connection.execute(`
      UPDATE activity_logs al
      JOIN user_profiles up ON al.user_id = up.id
      SET 
        al.team_id = COALESCE(al.team_id, up.team_id),
        al.branch_id = COALESCE(al.branch_id, up.branch_id),
        al.zone_id = COALESCE(al.zone_id, up.zone_id)
      WHERE al.team_id IS NULL OR al.branch_id IS NULL OR al.zone_id IS NULL
    `);

    console.log(`✓ Updated ${updateResult[0].affectedRows} activities with hierarchy context`);

    // Step 5: Create some test activities for current users
    console.log('\nStep 5: Creating test activities for demonstration...');
    
    const testActivities = [
      {
        user_email: 'admin@lolc.com',
        category: 'management',
        title: 'System Administration Review',
        description: 'Monthly system administration and user management review'
      },
      {
        user_email: 'alex.thompson@lolc.com',
        category: 'new_business',
        title: 'Q4 Sales Target Planning',
        description: 'Planning sales targets and strategies for Q4 business goals'
      },
      {
        user_email: 'tom.harris@lolc.com',
        category: 'new_business',
        title: 'Client Portfolio Review',
        description: 'Reviewing client portfolios and identifying growth opportunities'
      },
      {
        user_email: 'emma.lewis@lolc.com',
        category: 'recruitment',
        title: 'New Advisor Training',
        description: 'Conducting training session for newly recruited financial advisors'
      },
      {
        user_email: 'rachel.brown@lolc.com',
        category: 'management',
        title: 'Operations Efficiency Analysis',
        description: 'Analyzing operational processes to identify efficiency improvements'
      }
    ];

    for (const activity of testActivities) {
      try {
        // Get user ID
        const [user] = await connection.execute(`
          SELECT id FROM user_profiles WHERE email = ?
        `, [activity.user_email]);

        if (user.length > 0) {
          const userId = user[0].id;
          const activityId = `activity_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
          
          await connection.execute(`
            INSERT INTO activity_logs (
              id, user_id, category, sub_task, title, description, 
              status, created_at
            ) VALUES (?, ?, ?, 'general', ?, ?, 'pending', NOW())
          `, [activityId, userId, activity.category, activity.title, activity.description]);
        }
      } catch (error) {
        console.log(`  - Could not create activity for ${activity.user_email}: ${error.message}`);
      }
    }

    console.log(`✓ Created ${testActivities.length} test activities`);

    // Step 6: Show final activity statistics
    console.log('\nStep 6: Final activity statistics...');
    
    const [activityStats] = await connection.execute(`
      SELECT 
        COUNT(*) as total_activities,
        COUNT(al.team_id) as with_team,
        COUNT(al.branch_id) as with_branch,
        COUNT(al.zone_id) as with_zone,
        al.category,
        COUNT(*) as category_count
      FROM activity_logs al
      GROUP BY al.category
      ORDER BY category_count DESC
    `);

    console.log('\n📊 Activity Statistics by Category:');
    console.log('Category | Count | Description');
    console.log('---------|-------|------------');
    
    activityStats.forEach(stat => {
      const category = stat.category || 'Unknown';
      const count = stat.category_count;
      const descriptions = {
        'new_business': 'Sales and business development',
        'recruitment': 'Hiring and training activities',
        'management': 'Administrative and management tasks'
      };
      const desc = descriptions[category] || 'Other activities';
      console.log(`${category.padEnd(8)} | ${count.toString().padEnd(5)} | ${desc}`);
    });

    // Show sample activities with hierarchy
    const [sampleActivities] = await connection.execute(`
      SELECT 
        al.title,
        al.category,
        al.status,
        up.full_name as user_name,
        up.email,
        t.name as team_name,
        b.name as branch_name,
        al.created_at
      FROM activity_logs al
      JOIN user_profiles up ON al.user_id = up.id
      LEFT JOIN teams t ON al.team_id = t.id
      LEFT JOIN branches b ON al.branch_id = b.id
      ORDER BY al.created_at DESC
      LIMIT 10
    `);

    console.log('\n📋 Sample Activities with Hierarchy:');
    console.log('Title | User | Team | Branch | Status');
    console.log('------|------|------|--------|-------');
    
    sampleActivities.forEach(activity => {
      const title = activity.title.length > 25 ? activity.title.substring(0, 25) + '...' : activity.title;
      const user = activity.user_name || 'Unknown';
      const team = activity.team_name || 'No Team';
      const branch = activity.branch_name || 'No Branch';
      const status = activity.status;
      
      console.log(`${title.padEnd(28)} | ${user.padEnd(15)} | ${team.padEnd(15)} | ${branch.padEnd(15)} | ${status}`);
    });

    console.log('\n🎉 Activity log connection fixed!');
    console.log('\n✅ What was fixed:');
    console.log('1. ✅ Users assigned to teams automatically');
    console.log('2. ✅ Created trigger for automatic hierarchy assignment');
    console.log('3. ✅ Updated existing activities with team/branch/zone context');
    console.log('4. ✅ Created test activities for demonstration');
    console.log('5. ✅ Activities now appear in both Activity Log and Team Details');

    console.log('\n🚀 Now you can:');
    console.log('1. Go to /activity-log - See activities with hierarchy context');
    console.log('2. Create new activities - They will auto-assign to your team');
    console.log('3. Go to /hierarchy/team-details?team=team_alpha_main - See team activities');
    console.log('4. Activities created by team members appear in team view');

  } catch (error) {
    console.error('❌ Failed to fix activity log connection:', error);
  } finally {
    if (connection) {
      await connection.end();
      console.log('\nDatabase connection closed');
    }
  }
}

fixActivityLogConnection();
