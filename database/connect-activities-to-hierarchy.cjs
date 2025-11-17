const mysql = require('mysql2/promise');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

async function connectActivitiesToHierarchy() {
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
    console.log('Connecting existing activities to organizational hierarchy...\n');

    // Step 1: Update activities with user's hierarchy context
    console.log('Step 1: Updating activities with user hierarchy context...');
    
    const updateQuery = `
      UPDATE activity_logs al
      JOIN user_profiles up ON al.user_id = up.id
      SET 
        al.team_id = up.team_id,
        al.branch_id = up.branch_id,
        al.region_id = up.region_id,
        al.zone_id = up.zone_id
      WHERE al.team_id IS NULL OR al.branch_id IS NULL OR al.zone_id IS NULL
    `;
    
    const result = await connection.execute(updateQuery);
    console.log(`✓ Updated ${result[0].affectedRows} activities with hierarchy context`);

    // Step 2: Check the results
    console.log('\nStep 2: Checking updated activities...');
    
    const [activities] = await connection.execute(`
      SELECT 
        al.id,
        al.title,
        up.full_name as user_name,
        up.organizational_level,
        t.name as team_name,
        b.name as branch_name,
        z.name as zone_name
      FROM activity_logs al
      JOIN user_profiles up ON al.user_id = up.id
      LEFT JOIN teams t ON al.team_id = t.id
      LEFT JOIN branches b ON al.branch_id = b.id
      LEFT JOIN zones z ON al.zone_id = z.id
      WHERE al.team_id IS NOT NULL OR al.branch_id IS NOT NULL OR al.zone_id IS NOT NULL
      ORDER BY al.created_at DESC
      LIMIT 10
    `);

    console.log(`✓ Found ${activities.length} activities with hierarchy context:`);
    activities.forEach(activity => {
      console.log(`  - ${activity.title} by ${activity.user_name} (${activity.organizational_level})`);
      console.log(`    Team: ${activity.team_name || 'N/A'}, Branch: ${activity.branch_name || 'N/A'}, Zone: ${activity.zone_name || 'N/A'}`);
    });

    // Step 3: Update user organizational levels based on their current roles
    console.log('\nStep 3: Updating user organizational levels...');
    
    const levelUpdates = [
      { role: 'Super Admin', level: 'general_manager' },
      { role: 'Admin', level: 'zonal_manager' },
      { role: 'Manager', level: 'branch_manager' },
      { role: 'User', level: 'advisor' }
    ];

    for (const update of levelUpdates) {
      const updateUserLevels = `
        UPDATE user_profiles up
        JOIN user_roles ur ON up.id = ur.user_id
        JOIN roles r ON ur.role_id = r.id
        SET up.organizational_level = ?
        WHERE r.name = ? AND up.organizational_level = 'advisor'
      `;
      
      const levelResult = await connection.execute(updateUserLevels, [update.level, update.role]);
      console.log(`✓ Updated ${levelResult[0].affectedRows} users with role '${update.role}' to level '${update.level}'`);
    }

    // Step 4: Assign users to sample teams and branches
    console.log('\nStep 4: Assigning users to sample organizational units...');
    
    // Get sample organizational units
    const [sampleTeams] = await connection.execute(`SELECT id, name FROM teams LIMIT 4`);
    const [sampleBranches] = await connection.execute(`SELECT id, name FROM branches LIMIT 4`);
    const [sampleZones] = await connection.execute(`SELECT id, name FROM zones LIMIT 4`);

    if (sampleTeams.length > 0 && sampleBranches.length > 0 && sampleZones.length > 0) {
      // Assign advisors to teams
      const [advisors] = await connection.execute(`
        SELECT id, full_name FROM user_profiles 
        WHERE organizational_level = 'advisor' AND team_id IS NULL 
        LIMIT 8
      `);

      let teamIndex = 0;
      let branchIndex = 0;
      let zoneIndex = 0;

      for (const advisor of advisors) {
        const team = sampleTeams[teamIndex % sampleTeams.length];
        const branch = sampleBranches[branchIndex % sampleBranches.length];
        const zone = sampleZones[zoneIndex % sampleZones.length];

        await connection.execute(`
          UPDATE user_profiles 
          SET team_id = ?, branch_id = ?, zone_id = ?
          WHERE id = ?
        `, [team.id, branch.id, zone.id, advisor.id]);

        console.log(`✓ Assigned ${advisor.full_name} to Team: ${team.name}, Branch: ${branch.name}`);

        teamIndex++;
        if (teamIndex % 2 === 0) branchIndex++;
        if (branchIndex % 2 === 0) zoneIndex++;
      }
    }

    // Step 5: Re-run the activity update to catch newly assigned users
    console.log('\nStep 5: Re-updating activities with new user assignments...');
    
    const finalResult = await connection.execute(updateQuery);
    console.log(`✓ Updated ${finalResult[0].affectedRows} more activities with hierarchy context`);

    // Step 6: Final statistics
    console.log('\nStep 6: Final statistics...');
    
    const [stats] = await connection.execute(`
      SELECT 
        COUNT(*) as total_activities,
        COUNT(al.team_id) as activities_with_team,
        COUNT(al.branch_id) as activities_with_branch,
        COUNT(al.zone_id) as activities_with_zone
      FROM activity_logs al
    `);

    const stat = stats[0];
    console.log(`📊 Activity Statistics:`);
    console.log(`  - Total activities: ${stat.total_activities}`);
    console.log(`  - Activities with team context: ${stat.activities_with_team}`);
    console.log(`  - Activities with branch context: ${stat.activities_with_branch}`);
    console.log(`  - Activities with zone context: ${stat.activities_with_zone}`);

    const [userStats] = await connection.execute(`
      SELECT 
        organizational_level,
        COUNT(*) as user_count
      FROM user_profiles 
      WHERE status = 'active'
      GROUP BY organizational_level
    `);

    console.log(`\n👥 User Distribution:`);
    userStats.forEach(stat => {
      console.log(`  - ${stat.organizational_level}: ${stat.user_count} users`);
    });

    console.log('\n🎉 Successfully connected activities to organizational hierarchy!');
    console.log('\nNext steps:');
    console.log('1. Refresh your browser');
    console.log('2. Navigate to /hierarchy/activities to view activities by hierarchy');
    console.log('3. Test different organizational levels to see filtered views');

  } catch (error) {
    console.error('❌ Failed to connect activities to hierarchy:', error);
  } finally {
    if (connection) {
      await connection.end();
      console.log('\nDatabase connection closed');
    }
  }
}

connectActivitiesToHierarchy();
