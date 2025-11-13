const mysql = require('mysql2/promise');
require('dotenv').config();

async function fixTeamMembers() {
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
    console.log('Fixing team members table and assignments...\n');

    // Step 1: Check current table structure
    console.log('Step 1: Checking team_members table structure...');
    const [tableInfo] = await connection.execute(`DESCRIBE team_members`);
    
    console.log('Current team_members table structure:');
    tableInfo.forEach(column => {
      console.log(`  ${column.Field}: ${column.Type} ${column.Null} ${column.Key} ${column.Default}`);
    });

    // Step 2: Fix the role column if it's too small
    console.log('\nStep 2: Fixing role column size...');
    try {
      await connection.execute(`
        ALTER TABLE team_members 
        MODIFY COLUMN role VARCHAR(50) DEFAULT 'member'
      `);
      console.log('✓ Updated role column to VARCHAR(50)');
    } catch (error) {
      console.log(`Role column update: ${error.message}`);
    }

    // Step 3: Clear existing team members and add new ones with correct roles
    console.log('\nStep 3: Adding team members with proper roles...');
    
    // Clear all existing team members first
    await connection.execute(`DELETE FROM team_members`);
    console.log('✓ Cleared existing team members');

    // Define team assignments with proper roles
    const teamAssignments = [
      // Epsilon Team (Downtown Branch) - team_005
      { team_id: 'team_005', user_id: 'user_tl_002', role: 'leader' },
      { team_id: 'team_005', user_id: 'user_arsm_002', role: 'arsm' },
      { team_id: 'team_005', user_id: 'user_adv_003', role: 'advisor' },
      { team_id: 'team_005', user_id: 'user_adv_004', role: 'advisor' },
      
      // Zeta Team (Downtown Branch) - team_006
      { team_id: 'team_006', user_id: 'user_tl_003', role: 'leader' },
      { team_id: 'team_006', user_id: 'user_arsm_003', role: 'arsm' },
      { team_id: 'team_006', user_id: 'user_adv_005', role: 'advisor' },
      { team_id: 'team_006', user_id: 'user_adv_006', role: 'advisor' },
      
      // Eta Team (Uptown Branch) - team_007
      { team_id: 'team_007', user_id: 'user_tl_004', role: 'leader' },
      { team_id: 'team_007', user_id: 'user_adv_007', role: 'advisor' },
      { team_id: 'team_007', user_id: 'user_adv_008', role: 'advisor' },
      
      // Theta Team (Uptown Branch) - team_008
      { team_id: 'team_008', user_id: 'user_tl_005', role: 'leader' },
      { team_id: 'team_008', user_id: 'user_adv_009', role: 'advisor' },
      { team_id: 'team_008', user_id: 'user_adv_010', role: 'advisor' },
      
      // Iota Team (Metro East Branch) - team_009
      { team_id: 'team_009', user_id: 'user_tl_006', role: 'leader' },
      { team_id: 'team_009', user_id: 'user_arsm_004', role: 'arsm' },
      { team_id: 'team_009', user_id: 'user_adv_011', role: 'advisor' },
      { team_id: 'team_009', user_id: 'user_adv_012', role: 'advisor' },
      
      // Kappa Team (Metro East Branch) - team_010
      { team_id: 'team_010', user_id: 'user_tl_007', role: 'leader' },
      { team_id: 'team_010', user_id: 'user_arsm_005', role: 'arsm' },
      { team_id: 'team_010', user_id: 'user_adv_013', role: 'advisor' },
      { team_id: 'team_010', user_id: 'user_adv_014', role: 'advisor' }
    ];

    let successCount = 0;
    for (const assignment of teamAssignments) {
      try {
        await connection.execute(`
          INSERT INTO team_members (id, team_id, user_id, role, status) 
          VALUES (UUID(), ?, ?, ?, 'active')
        `, [assignment.team_id, assignment.user_id, assignment.role]);
        successCount++;
      } catch (error) {
        console.log(`  - Failed to add ${assignment.user_id} to ${assignment.team_id}: ${error.message}`);
      }
    }

    console.log(`✓ Successfully added ${successCount} team members`);

    // Step 4: Update team leaders in teams table
    console.log('\nStep 4: Updating team leaders...');
    
    const teamLeaders = [
      { team_id: 'team_005', leader_id: 'user_tl_002' },
      { team_id: 'team_006', leader_id: 'user_tl_003' },
      { team_id: 'team_007', leader_id: 'user_tl_004' },
      { team_id: 'team_008', leader_id: 'user_tl_005' },
      { team_id: 'team_009', leader_id: 'user_tl_006' },
      { team_id: 'team_010', leader_id: 'user_tl_007' }
    ];

    for (const leader of teamLeaders) {
      await connection.execute(`
        UPDATE teams SET team_leader_id = ? WHERE id = ?
      `, [leader.leader_id, leader.team_id]);
    }

    console.log(`✓ Updated ${teamLeaders.length} team leaders`);

    // Step 5: Show final team statistics with members
    console.log('\nStep 5: Final team statistics with members...');
    
    const [teamStats] = await connection.execute(`
      SELECT 
        t.id,
        t.name,
        t.description,
        COUNT(tm.user_id) as member_count,
        COUNT(DISTINCT al.id) as activity_count,
        up_leader.full_name as leader_name
      FROM teams t
      LEFT JOIN team_members tm ON t.id = tm.team_id AND tm.status = 'active'
      LEFT JOIN activity_logs al ON t.id = al.team_id
      LEFT JOIN user_profiles up_leader ON t.team_leader_id = up_leader.id
      WHERE t.status = 'active' AND t.id LIKE 'team_%'
      GROUP BY t.id, t.name, t.description, up_leader.full_name
      ORDER BY member_count DESC
    `);

    console.log('\n📊 Updated Team Statistics:');
    console.log('Team Name | Members | Activities | Leader | Description');
    console.log('----------|---------|------------|--------|------------');
    
    teamStats.forEach(team => {
      const name = team.name.padEnd(15);
      const members = team.member_count.toString().padEnd(7);
      const activities = team.activity_count.toString().padEnd(10);
      const leader = (team.leader_name || 'No Leader').padEnd(15);
      const desc = team.description ? team.description.substring(0, 30) + '...' : 'No description';
      console.log(`${name} | ${members} | ${activities} | ${leader} | ${desc}`);
    });

    // Step 6: Show sample team members
    console.log('\n👥 Sample Team Members (Epsilon Team):');
    const [members] = await connection.execute(`
      SELECT 
        up.full_name,
        up.organizational_level,
        tm.role,
        up.email
      FROM team_members tm
      JOIN user_profiles up ON tm.user_id = up.id
      WHERE tm.team_id = 'team_005' AND tm.status = 'active'
      ORDER BY 
        CASE tm.role 
          WHEN 'leader' THEN 1
          WHEN 'arsm' THEN 2
          WHEN 'advisor' THEN 3
          ELSE 4
        END
    `);

    members.forEach(member => {
      console.log(`  - ${member.full_name} (${member.organizational_level}) - ${member.role} - ${member.email}`);
    });

    console.log('\n🎉 Team members fixed successfully!');
    console.log('\n🚀 Now you can test:');
    console.log('1. Go to /hierarchy');
    console.log('2. Click "Teams" tab');
    console.log('3. Click "View Details" on Epsilon Team');
    console.log('4. You should see:');
    console.log('   - 4 team members in the Members tab');
    console.log('   - 8 team activities in the Activities tab');
    console.log('   - Proper team leader and member assignments');

  } catch (error) {
    console.error('❌ Failed to fix team members:', error);
  } finally {
    if (connection) {
      await connection.end();
      console.log('\nDatabase connection closed');
    }
  }
}

fixTeamMembers();
