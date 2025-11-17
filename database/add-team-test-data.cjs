const mysql = require('mysql2/promise');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

async function addTeamTestData() {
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
    console.log('Adding comprehensive team test data...\n');

    // Step 1: Ensure we have team members properly assigned
    console.log('Step 1: Updating team member assignments...');
    
    // Get all teams
    const [teams] = await connection.execute(`SELECT id, name FROM teams WHERE status = 'active'`);
    console.log(`Found ${teams.length} active teams`);

    // Assign users to teams more systematically
    const teamAssignments = [
      // Epsilon Team (Downtown Branch)
      { team_id: 'team_005', users: ['user_tl_002', 'user_arsm_002', 'user_adv_003', 'user_adv_004'] },
      // Zeta Team (Downtown Branch)  
      { team_id: 'team_006', users: ['user_tl_003', 'user_arsm_003', 'user_adv_005', 'user_adv_006'] },
      // Eta Team (Uptown Branch)
      { team_id: 'team_007', users: ['user_tl_004', 'user_adv_007', 'user_adv_008'] },
      // Theta Team (Uptown Branch)
      { team_id: 'team_008', users: ['user_tl_005', 'user_adv_009', 'user_adv_010'] },
      // Iota Team (Metro East Branch)
      { team_id: 'team_009', users: ['user_tl_006', 'user_arsm_004', 'user_adv_011', 'user_adv_012'] },
      // Kappa Team (Metro East Branch)
      { team_id: 'team_010', users: ['user_tl_007', 'user_arsm_005', 'user_adv_013', 'user_adv_014'] }
    ];

    for (const assignment of teamAssignments) {
      // Clear existing team members for this team
      await connection.execute(`DELETE FROM team_members WHERE team_id = ?`, [assignment.team_id]);
      
      // Add new team members
      for (const userId of assignment.users) {
        try {
          await connection.execute(`
            INSERT INTO team_members (id, team_id, user_id, role, status) 
            VALUES (UUID(), ?, ?, 'member', 'active')
          `, [assignment.team_id, userId]);
        } catch (error) {
          console.log(`  - Could not add ${userId} to ${assignment.team_id}: ${error.message}`);
        }
      }
    }

    console.log(`✓ Updated team member assignments for ${teamAssignments.length} teams`);

    // Step 2: Add more team-specific activities
    console.log('\nStep 2: Adding team-specific activities...');
    
    const teamActivities = [
      // Epsilon Team Activities
      { user_id: 'user_adv_003', team_id: 'team_005', category: 'new_business', title: 'Corporate Banking Proposal - Tech Solutions Ltd', description: 'Comprehensive banking package for growing tech company' },
      { user_id: 'user_adv_004', team_id: 'team_005', category: 'new_business', title: 'Investment Advisory - Retirement Portfolio', description: 'Setting up retirement investment portfolio for senior executive' },
      { user_id: 'user_arsm_002', team_id: 'team_005', category: 'management', title: 'Team Performance Review Q4', description: 'Quarterly performance assessment and goal setting' },
      { user_id: 'user_tl_002', team_id: 'team_005', category: 'management', title: 'Client Relationship Strategy Meeting', description: 'Strategic planning for key client retention and growth' },
      
      // Zeta Team Activities
      { user_id: 'user_adv_005', team_id: 'team_006', category: 'new_business', title: 'SME Loan Application - Manufacturing Co', description: 'Equipment financing for manufacturing expansion' },
      { user_id: 'user_adv_006', team_id: 'team_006', category: 'new_business', title: 'Personal Banking Package - Premium Client', description: 'Comprehensive personal banking solution for high-value client' },
      { user_id: 'user_arsm_003', team_id: 'team_006', category: 'recruitment', title: 'New Advisor Onboarding Program', description: 'Structured onboarding for newly hired financial advisors' },
      { user_id: 'user_tl_003', team_id: 'team_006', category: 'management', title: 'Branch Coordination Meeting', description: 'Cross-team coordination for branch-wide initiatives' },
      
      // Eta Team Activities
      { user_id: 'user_adv_007', team_id: 'team_007', category: 'new_business', title: 'Wealth Management - Family Office Setup', description: 'Establishing family office structure for ultra-high-net-worth client' },
      { user_id: 'user_adv_008', team_id: 'team_007', category: 'new_business', title: 'Trade Finance - Import/Export Business', description: 'Letter of credit and trade financing for international business' },
      { user_id: 'user_tl_004', team_id: 'team_007', category: 'management', title: 'Risk Management Assessment', description: 'Comprehensive risk assessment for investment portfolios' },
      
      // Theta Team Activities
      { user_id: 'user_adv_009', team_id: 'team_008', category: 'new_business', title: 'Digital Banking Solutions - Fintech Partnership', description: 'Implementing digital banking solutions for tech-savvy clients' },
      { user_id: 'user_adv_010', team_id: 'team_008', category: 'new_business', title: 'Commercial Real Estate Financing', description: 'Large-scale commercial property development financing' },
      { user_id: 'user_tl_005', team_id: 'team_008', category: 'management', title: 'Innovation Workshop Planning', description: 'Planning innovation workshop for digital transformation' },
      
      // Iota Team Activities
      { user_id: 'user_adv_011', team_id: 'team_009', category: 'new_business', title: 'Startup Ecosystem Banking Package', description: 'Specialized banking services for startup ecosystem' },
      { user_id: 'user_adv_012', team_id: 'team_009', category: 'new_business', title: 'Green Finance Initiative', description: 'Sustainable finance products for environmentally conscious businesses' },
      { user_id: 'user_arsm_004', team_id: 'team_009', category: 'recruitment', title: 'Digital Skills Training Program', description: 'Upskilling program for digital banking capabilities' },
      { user_id: 'user_tl_006', team_id: 'team_009', category: 'management', title: 'Metro Region Strategy Alignment', description: 'Aligning team strategy with metro region objectives' },
      
      // Kappa Team Activities
      { user_id: 'user_adv_013', team_id: 'team_010', category: 'new_business', title: 'Private Equity Fund Services', description: 'Banking services for private equity fund management' },
      { user_id: 'user_adv_014', team_id: 'team_010', category: 'new_business', title: 'Cross-Border Banking Solutions', description: 'International banking solutions for multinational corporations' },
      { user_id: 'user_arsm_005', team_id: 'team_010', category: 'recruitment', title: 'Specialist Recruitment Drive', description: 'Recruiting specialists for wealth management division' },
      { user_id: 'user_tl_007', team_id: 'team_010', category: 'management', title: 'Compliance Excellence Program', description: 'Implementing enhanced compliance procedures' }
    ];

    for (const activity of teamActivities) {
      // Get user's hierarchy context
      const [userContext] = await connection.execute(`
        SELECT branch_id, zone_id FROM user_profiles WHERE id = ?
      `, [activity.user_id]);

      if (userContext.length > 0) {
        const context = userContext[0];
        const statuses = ['draft', 'pending', 'approved'];
        const randomStatus = statuses[Math.floor(Math.random() * statuses.length)];
        
        await connection.execute(`
          INSERT INTO activity_logs (
            id, user_id, category, sub_task, title, description, status,
            team_id, branch_id, zone_id, created_at
          ) VALUES (UUID(), ?, ?, 'team_activity', ?, ?, ?, ?, ?, ?, 
            DATE_SUB(NOW(), INTERVAL FLOOR(RAND() * 14) DAY))
        `, [
          activity.user_id, 
          activity.category, 
          activity.title,
          activity.description,
          randomStatus,
          activity.team_id,
          context.branch_id, 
          context.zone_id
        ]);
      }
    }

    console.log(`✓ Added ${teamActivities.length} team-specific activities`);

    // Step 3: Update team descriptions
    console.log('\nStep 3: Adding team descriptions...');
    
    const teamDescriptions = [
      { id: 'team_005', description: 'Corporate banking specialists focused on large enterprise clients and complex financial solutions.' },
      { id: 'team_006', description: 'Retail banking experts providing comprehensive personal and SME banking services.' },
      { id: 'team_007', description: 'Investment advisory team specializing in wealth management and high-net-worth client services.' },
      { id: 'team_008', description: 'SME banking division focused on small and medium enterprise financial solutions.' },
      { id: 'team_009', description: 'Digital banking pioneers driving innovation and technology adoption in financial services.' },
      { id: 'team_010', description: 'Wealth management specialists providing premium financial advisory services.' }
    ];

    for (const team of teamDescriptions) {
      await connection.execute(`
        UPDATE teams SET description = ? WHERE id = ?
      `, [team.description, team.id]);
    }

    console.log(`✓ Updated descriptions for ${teamDescriptions.length} teams`);

    // Step 4: Show final statistics
    console.log('\nStep 4: Final team statistics...');
    
    const [teamStats] = await connection.execute(`
      SELECT 
        t.id,
        t.name,
        COUNT(tm.user_id) as member_count,
        COUNT(al.id) as activity_count,
        t.description
      FROM teams t
      LEFT JOIN team_members tm ON t.id = tm.team_id AND tm.status = 'active'
      LEFT JOIN activity_logs al ON t.id = al.team_id
      WHERE t.status = 'active'
      GROUP BY t.id, t.name, t.description
      ORDER BY member_count DESC
    `);

    console.log('\n📊 Team Statistics:');
    console.log('Team Name | Members | Activities | Description');
    console.log('----------|---------|------------|------------');
    
    teamStats.forEach(team => {
      const name = team.name.padEnd(15);
      const members = team.member_count.toString().padEnd(7);
      const activities = team.activity_count.toString().padEnd(10);
      const desc = team.description ? team.description.substring(0, 50) + '...' : 'No description';
      console.log(`${name} | ${members} | ${activities} | ${desc}`);
    });

    // Step 5: Show sample team details for testing
    console.log('\n🎯 Ready for Testing - Sample Team Details:');
    
    const [sampleTeam] = await connection.execute(`
      SELECT 
        t.id,
        t.name,
        t.description,
        COUNT(DISTINCT tm.user_id) as member_count,
        COUNT(DISTINCT al.id) as activity_count,
        GROUP_CONCAT(DISTINCT up.full_name ORDER BY up.full_name SEPARATOR ', ') as members
      FROM teams t
      LEFT JOIN team_members tm ON t.id = tm.team_id AND tm.status = 'active'
      LEFT JOIN user_profiles up ON tm.user_id = up.id
      LEFT JOIN activity_logs al ON t.id = al.team_id
      WHERE t.id = 'team_005'
      GROUP BY t.id, t.name, t.description
    `);

    if (sampleTeam.length > 0) {
      const team = sampleTeam[0];
      console.log(`\n📋 Sample Team: ${team.name}`);
      console.log(`Description: ${team.description}`);
      console.log(`Members (${team.member_count}): ${team.members}`);
      console.log(`Activities: ${team.activity_count}`);
      console.log(`\n🔗 Test URL: /hierarchy/team-details?team=${team.id}`);
    }

    console.log('\n🎉 Team test data setup completed!');
    console.log('\n🚀 Testing Instructions:');
    console.log('1. Go to /hierarchy');
    console.log('2. Click on "Teams" tab');
    console.log('3. Click "View Details" on any team');
    console.log('4. You will see:');
    console.log('   - Team overview with member/activity counts');
    console.log('   - Activities tab showing team-specific activities');
    console.log('   - Members tab showing team members with CRUD operations');
    console.log('   - All data is now properly connected and realistic');

  } catch (error) {
    console.error('❌ Failed to add team test data:', error);
  } finally {
    if (connection) {
      await connection.end();
      console.log('\nDatabase connection closed');
    }
  }
}

addTeamTestData();
