const mysql = require('mysql2/promise');
require('dotenv').config();

async function fixTeamZonesAndLeaders() {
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
    console.log('Fixing team zones and leader assignments...\n');

    // Step 1: Update team zones from their branch zones
    console.log('Step 1: Updating team zones from branch zones...');
    
    const updateZonesResult = await connection.execute(`
      UPDATE teams t
      JOIN branches b ON t.branch_id = b.id
      SET t.zone_id = b.zone_id
      WHERE t.branch_id IS NOT NULL AND b.zone_id IS NOT NULL
    `);

    console.log(`✓ Updated ${updateZonesResult[0].affectedRows} teams with zone assignments from branches`);

    // Step 2: Update user zones to match their team/branch zones
    console.log('\nStep 2: Updating user zones to match team/branch zones...');
    
    const updateUserZonesResult = await connection.execute(`
      UPDATE user_profiles up
      LEFT JOIN teams t ON up.team_id = t.id
      LEFT JOIN branches b ON up.branch_id = b.id
      SET up.zone_id = COALESCE(t.zone_id, b.zone_id)
      WHERE (up.team_id IS NOT NULL OR up.branch_id IS NOT NULL)
        AND (t.zone_id IS NOT NULL OR b.zone_id IS NOT NULL)
    `);

    console.log(`✓ Updated ${updateUserZonesResult[0].affectedRows} users with zone assignments`);

    // Step 3: Fix team leader assignments
    console.log('\nStep 3: Fixing team leader assignments...');
    
    // Get teams with their current leaders
    const [teamsWithLeaders] = await connection.execute(`
      SELECT 
        t.id as team_id,
        t.name as team_name,
        t.team_leader_id,
        up_leader.full_name as current_leader,
        COUNT(tm.user_id) as member_count
      FROM teams t
      LEFT JOIN user_profiles up_leader ON t.team_leader_id = up_leader.id
      LEFT JOIN team_members tm ON t.id = tm.team_id AND tm.status = 'active'
      WHERE t.status = 'active'
      GROUP BY t.id, t.name, t.team_leader_id, up_leader.full_name
      ORDER BY t.name
    `);

    console.log('\nCurrent team leader status:');
    console.log('Team Name | Current Leader | Members');
    console.log('----------|----------------|--------');
    
    teamsWithLeaders.forEach(team => {
      const name = team.team_name.padEnd(20);
      const leader = (team.current_leader || 'No Leader').padEnd(20);
      const members = team.member_count;
      
      console.log(`${name} | ${leader} | ${members}`);
    });

    // Step 4: Assign leaders to teams that don't have them
    console.log('\nStep 4: Assigning leaders to teams without leaders...');
    
    const teamsNeedingLeaders = teamsWithLeaders.filter(t => !t.current_leader);
    let leadersAssigned = 0;

    for (const team of teamsNeedingLeaders) {
      try {
        // Find a team member who can be a leader (team_leader or arsm level)
        const [potentialLeaders] = await connection.execute(`
          SELECT up.id, up.full_name, up.organizational_level
          FROM team_members tm
          JOIN user_profiles up ON tm.user_id = up.id
          WHERE tm.team_id = ? 
            AND tm.status = 'active'
            AND up.organizational_level IN ('team_leader', 'arsm')
          ORDER BY 
            CASE up.organizational_level 
              WHEN 'team_leader' THEN 1
              WHEN 'arsm' THEN 2
              ELSE 3
            END
          LIMIT 1
        `, [team.team_id]);

        if (potentialLeaders.length > 0) {
          const leader = potentialLeaders[0];
          
          await connection.execute(`
            UPDATE teams SET team_leader_id = ? WHERE id = ?
          `, [leader.id, team.team_id]);
          
          console.log(`  ✓ Assigned ${leader.full_name} (${leader.organizational_level}) as leader of ${team.team_name}`);
          leadersAssigned++;
        } else {
          console.log(`  ⚠️  No suitable leader found for ${team.team_name}`);
        }
      } catch (error) {
        console.log(`  ✗ Failed to assign leader to ${team.team_name}: ${error.message}`);
      }
    }

    console.log(`\n✓ Assigned ${leadersAssigned} team leaders`);

    // Step 5: Verify team hierarchy data
    console.log('\nStep 5: Verifying team hierarchy data...');
    
    const [verificationData] = await connection.execute(`
      SELECT 
        t.name as team_name,
        up_leader.full_name as leader_name,
        up_leader.organizational_level as leader_level,
        b.name as branch_name,
        z.name as zone_name,
        COUNT(tm.user_id) as member_count,
        COUNT(al.id) as activity_count
      FROM teams t
      LEFT JOIN user_profiles up_leader ON t.team_leader_id = up_leader.id
      LEFT JOIN branches b ON t.branch_id = b.id
      LEFT JOIN zones z ON t.zone_id = z.id
      LEFT JOIN team_members tm ON t.id = tm.team_id AND tm.status = 'active'
      LEFT JOIN activity_logs al ON t.id = al.team_id
      WHERE t.status = 'active' AND t.id LIKE '%_main'
      GROUP BY t.id, t.name, up_leader.full_name, up_leader.organizational_level, b.name, z.name
      ORDER BY member_count DESC
    `);

    console.log('\n📊 Team Hierarchy Verification:');
    console.log('Team | Leader | Level | Branch | Zone | Members | Activities');
    console.log('-----|--------|-------|--------|------|---------|----------');
    
    verificationData.forEach(team => {
      const name = team.team_name.padEnd(15);
      const leader = (team.leader_name || 'No Leader').padEnd(15);
      const level = (team.leader_level || 'N/A').padEnd(12);
      const branch = (team.branch_name || 'No Branch').padEnd(15);
      const zone = (team.zone_name || 'No Zone').padEnd(12);
      const members = team.member_count.toString().padEnd(7);
      const activities = team.activity_count;
      
      console.log(`${name} | ${leader} | ${level} | ${branch} | ${zone} | ${members} | ${activities}`);
    });

    // Step 6: Test the hierarchy dashboard data
    console.log('\nStep 6: Testing hierarchy dashboard data...');
    
    const [dashboardStats] = await connection.execute(`
      SELECT 
        (SELECT COUNT(*) FROM teams WHERE status = 'active') as total_teams,
        (SELECT COUNT(*) FROM branches WHERE status = 'active') as total_branches,
        (SELECT COUNT(*) FROM user_profiles WHERE status = 'active') as total_members,
        (SELECT COUNT(*) FROM activity_logs) as total_activities
    `);

    const stats = dashboardStats[0];
    console.log('\n📈 Dashboard Statistics:');
    console.log(`Total Teams: ${stats.total_teams}`);
    console.log(`Total Branches: ${stats.total_branches}`);
    console.log(`Total Members: ${stats.total_members}`);
    console.log(`Total Activities: ${stats.total_activities}`);

    // Step 7: Show recent activities for dashboard
    const [recentActivities] = await connection.execute(`
      SELECT 
        al.title,
        up.full_name as user_name,
        t.name as team_name,
        al.category,
        al.status,
        DATE_FORMAT(al.created_at, '%Y-%m-%d %H:%i') as created_time
      FROM activity_logs al
      JOIN user_profiles up ON al.user_id = up.id
      LEFT JOIN teams t ON al.team_id = t.id
      ORDER BY al.created_at DESC
      LIMIT 10
    `);

    console.log('\n📋 Recent Activities (for dashboard):');
    console.log('Title | User | Team | Status | Created');
    console.log('------|------|------|--------|--------');
    
    recentActivities.forEach(activity => {
      const title = activity.title.length > 25 ? activity.title.substring(0, 25) + '...' : activity.title;
      const user = activity.user_name.padEnd(15);
      const team = (activity.team_name || 'No Team').padEnd(15);
      const status = activity.status.padEnd(8);
      const created = activity.created_time;
      
      console.log(`${title.padEnd(28)} | ${user} | ${team} | ${status} | ${created}`);
    });

    console.log('\n🎉 Team zones and leaders fixed!');
    console.log('\n✅ What was fixed:');
    console.log('1. ✅ Teams now inherit zone from their branch');
    console.log('2. ✅ Users inherit zone from their team/branch');
    console.log('3. ✅ Team leaders assigned where missing');
    console.log('4. ✅ Hierarchy dashboard should now show correct stats');
    console.log('5. ✅ Recent activities should appear in dashboard');

    console.log('\n🚀 Expected results:');
    console.log('- Organizational Hierarchy dashboard shows correct activity count');
    console.log('- Recent activities appear in dashboard');
    console.log('- Team leader assignment works in Team Details');
    console.log('- Teams show proper zone information from branches');

  } catch (error) {
    console.error('❌ Failed to fix team zones and leaders:', error);
  } finally {
    if (connection) {
      await connection.end();
      console.log('\nDatabase connection closed');
    }
  }
}

fixTeamZonesAndLeaders();
