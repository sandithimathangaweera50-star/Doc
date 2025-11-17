const mysql = require('mysql2/promise');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

async function create5TeamsTestData() {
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
    console.log('Creating comprehensive test data for 5 teams...\n');

    // Step 1: Create 5 focused teams
    console.log('Step 1: Creating 5 main teams...');
    
    const teams = [
      {
        id: 'team_alpha_main',
        name: 'Alpha Sales Team',
        description: 'High-performance sales team focused on new business acquisition and client relationships.',
        branch_id: 'branch_005' // Downtown Branch
      },
      {
        id: 'team_beta_main',
        name: 'Beta Operations Team',
        description: 'Operations and process management team ensuring smooth daily operations.',
        branch_id: 'branch_006' // Uptown Branch
      },
      {
        id: 'team_gamma_main',
        name: 'Gamma Digital Team',
        description: 'Digital transformation and innovation team driving technological advancement.',
        branch_id: 'branch_007' // Metro East Branch
      },
      {
        id: 'team_delta_main',
        name: 'Delta Risk Management',
        description: 'Risk assessment and compliance team ensuring regulatory adherence.',
        branch_id: 'branch_008' // Metro West Branch
      },
      {
        id: 'team_epsilon_main',
        name: 'Epsilon Customer Success',
        description: 'Customer success and retention team focused on client satisfaction and growth.',
        branch_id: 'branch_009' // Suburban Branch
      }
    ];

    // Clear existing main teams and create new ones
    for (const team of teams) {
      await connection.execute(`DELETE FROM teams WHERE id = ?`, [team.id]);
      await connection.execute(`
        INSERT INTO teams (id, name, description, branch_id, status, created_at)
        VALUES (?, ?, ?, ?, 'active', NOW())
      `, [team.id, team.name, team.description, team.branch_id]);
    }

    console.log(`✓ Created ${teams.length} main teams`);

    // Step 2: Create team members for each team
    console.log('\nStep 2: Creating team members...');
    
    // Clear existing team members for main teams
    for (const team of teams) {
      await connection.execute(`DELETE FROM team_members WHERE team_id = ?`, [team.id]);
    }

    const teamMembers = [
      // Alpha Sales Team
      { team_id: 'team_alpha_main', user_id: 'user_tl_002', role: 'leader' },
      { team_id: 'team_alpha_main', user_id: 'user_arsm_002', role: 'arsm' },
      { team_id: 'team_alpha_main', user_id: 'user_adv_003', role: 'advisor' },
      { team_id: 'team_alpha_main', user_id: 'user_adv_004', role: 'advisor' },
      
      // Beta Operations Team
      { team_id: 'team_beta_main', user_id: 'user_tl_003', role: 'leader' },
      { team_id: 'team_beta_main', user_id: 'user_arsm_003', role: 'arsm' },
      { team_id: 'team_beta_main', user_id: 'user_adv_005', role: 'advisor' },
      { team_id: 'team_beta_main', user_id: 'user_adv_006', role: 'advisor' },
      
      // Gamma Digital Team
      { team_id: 'team_gamma_main', user_id: 'user_tl_004', role: 'leader' },
      { team_id: 'team_gamma_main', user_id: 'user_adv_007', role: 'advisor' },
      { team_id: 'team_gamma_main', user_id: 'user_adv_008', role: 'advisor' },
      
      // Delta Risk Management
      { team_id: 'team_delta_main', user_id: 'user_tl_005', role: 'leader' },
      { team_id: 'team_delta_main', user_id: 'user_arsm_004', role: 'arsm' },
      { team_id: 'team_delta_main', user_id: 'user_adv_009', role: 'advisor' },
      
      // Epsilon Customer Success
      { team_id: 'team_epsilon_main', user_id: 'user_tl_006', role: 'leader' },
      { team_id: 'team_epsilon_main', user_id: 'user_arsm_005', role: 'arsm' },
      { team_id: 'team_epsilon_main', user_id: 'user_adv_010', role: 'advisor' },
      { team_id: 'team_epsilon_main', user_id: 'user_adv_011', role: 'advisor' }
    ];

    for (const member of teamMembers) {
      try {
        await connection.execute(`
          INSERT INTO team_members (id, team_id, user_id, role, status, joined_at)
          VALUES (UUID(), ?, ?, ?, 'active', NOW())
        `, [member.team_id, member.user_id, member.role]);
      } catch (error) {
        console.log(`  - Could not add ${member.user_id} to ${member.team_id}: ${error.message}`);
      }
    }

    console.log(`✓ Added ${teamMembers.length} team member assignments`);

    // Step 3: Update team leaders
    console.log('\nStep 3: Assigning team leaders...');
    
    const teamLeaders = [
      { team_id: 'team_alpha_main', leader_id: 'user_tl_002' },
      { team_id: 'team_beta_main', leader_id: 'user_tl_003' },
      { team_id: 'team_gamma_main', leader_id: 'user_tl_004' },
      { team_id: 'team_delta_main', leader_id: 'user_tl_005' },
      { team_id: 'team_epsilon_main', leader_id: 'user_tl_006' }
    ];

    for (const leader of teamLeaders) {
      await connection.execute(`
        UPDATE teams SET team_leader_id = ? WHERE id = ?
      `, [leader.leader_id, leader.team_id]);
    }

    console.log(`✓ Assigned ${teamLeaders.length} team leaders`);

    // Step 4: Create comprehensive team activities
    console.log('\nStep 4: Creating team-specific activities...');
    
    const teamActivities = [
      // Alpha Sales Team Activities (Sales Focus)
      { user_id: 'user_adv_003', team_id: 'team_alpha_main', category: 'new_business', title: 'Q4 Sales Campaign Launch', description: 'Launching comprehensive sales campaign targeting enterprise clients for Q4 revenue goals' },
      { user_id: 'user_adv_004', team_id: 'team_alpha_main', category: 'new_business', title: 'Client Acquisition - Fortune 500', description: 'Prospecting and initial contact with Fortune 500 companies for banking partnerships' },
      { user_id: 'user_arsm_002', team_id: 'team_alpha_main', category: 'new_business', title: 'Premium Banking Package Design', description: 'Developing premium banking package for high-net-worth individuals' },
      { user_id: 'user_tl_002', team_id: 'team_alpha_main', category: 'management', title: 'Sales Performance Review', description: 'Monthly sales performance analysis and strategy adjustment meeting' },
      { user_id: 'user_adv_003', team_id: 'team_alpha_main', category: 'new_business', title: 'Cross-Selling Initiative', description: 'Implementing cross-selling strategies for existing corporate clients' },
      
      // Beta Operations Team Activities (Operations Focus)
      { user_id: 'user_tl_003', team_id: 'team_beta_main', category: 'management', title: 'Process Optimization Project', description: 'Streamlining operational processes to improve efficiency and reduce turnaround times' },
      { user_id: 'user_arsm_003', team_id: 'team_beta_main', category: 'management', title: 'Quality Assurance Framework', description: 'Implementing comprehensive quality assurance framework for all operations' },
      { user_id: 'user_adv_005', team_id: 'team_beta_main', category: 'management', title: 'Workflow Automation Setup', description: 'Setting up automated workflows for routine operational tasks' },
      { user_id: 'user_adv_006', team_id: 'team_beta_main', category: 'recruitment', title: 'Operations Training Program', description: 'Developing training program for new operations team members' },
      { user_id: 'user_tl_003', team_id: 'team_beta_main', category: 'management', title: 'KPI Dashboard Implementation', description: 'Creating real-time KPI dashboard for operations monitoring' },
      
      // Gamma Digital Team Activities (Technology Focus)
      { user_id: 'user_tl_004', team_id: 'team_gamma_main', category: 'management', title: 'Digital Transformation Roadmap', description: 'Creating comprehensive digital transformation roadmap for next 2 years' },
      { user_id: 'user_adv_007', team_id: 'team_gamma_main', category: 'new_business', title: 'Mobile Banking App Enhancement', description: 'Enhancing mobile banking app with new features and improved UX' },
      { user_id: 'user_adv_008', team_id: 'team_gamma_main', category: 'new_business', title: 'AI Chatbot Implementation', description: 'Implementing AI-powered chatbot for customer service automation' },
      { user_id: 'user_tl_004', team_id: 'team_gamma_main', category: 'management', title: 'Cybersecurity Assessment', description: 'Comprehensive cybersecurity assessment and improvement plan' },
      { user_id: 'user_adv_007', team_id: 'team_gamma_main', category: 'new_business', title: 'Blockchain Integration Study', description: 'Feasibility study for blockchain integration in banking operations' },
      
      // Delta Risk Management Activities (Risk Focus)
      { user_id: 'user_tl_005', team_id: 'team_delta_main', category: 'management', title: 'Risk Assessment Framework Update', description: 'Updating enterprise risk assessment framework with new regulatory requirements' },
      { user_id: 'user_arsm_004', team_id: 'team_delta_main', category: 'management', title: 'Compliance Audit Preparation', description: 'Preparing for upcoming regulatory compliance audit' },
      { user_id: 'user_adv_009', team_id: 'team_delta_main', category: 'management', title: 'Credit Risk Model Validation', description: 'Validating and updating credit risk assessment models' },
      { user_id: 'user_tl_005', team_id: 'team_delta_main', category: 'management', title: 'Anti-Money Laundering Review', description: 'Comprehensive review of AML procedures and controls' },
      { user_id: 'user_arsm_004', team_id: 'team_delta_main', category: 'management', title: 'Stress Testing Scenarios', description: 'Developing new stress testing scenarios for portfolio assessment' },
      
      // Epsilon Customer Success Activities (Customer Focus)
      { user_id: 'user_tl_006', team_id: 'team_epsilon_main', category: 'management', title: 'Customer Satisfaction Survey', description: 'Conducting comprehensive customer satisfaction survey and analysis' },
      { user_id: 'user_arsm_005', team_id: 'team_epsilon_main', category: 'recruitment', title: 'Customer Success Training', description: 'Training program for customer success representatives' },
      { user_id: 'user_adv_010', team_id: 'team_epsilon_main', category: 'new_business', title: 'Loyalty Program Development', description: 'Developing customer loyalty program to increase retention' },
      { user_id: 'user_adv_011', team_id: 'team_epsilon_main', category: 'new_business', title: 'Customer Onboarding Optimization', description: 'Optimizing customer onboarding process for better experience' },
      { user_id: 'user_tl_006', team_id: 'team_epsilon_main', category: 'management', title: 'Churn Analysis Project', description: 'Analyzing customer churn patterns and developing retention strategies' }
    ];

    // Clear existing activities for these teams
    for (const team of teams) {
      await connection.execute(`DELETE FROM activity_logs WHERE team_id = ?`, [team.id]);
    }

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
          ) VALUES (UUID(), ?, ?, 'team_project', ?, ?, ?, ?, ?, ?, 
            DATE_SUB(NOW(), INTERVAL FLOOR(RAND() * 21) DAY))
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

    // Step 5: Show final statistics
    console.log('\nStep 5: Final team statistics...');
    
    const [finalStats] = await connection.execute(`
      SELECT 
        t.id,
        t.name,
        t.description,
        COUNT(DISTINCT tm.user_id) as member_count,
        COUNT(DISTINCT al.id) as activity_count,
        up_leader.full_name as leader_name,
        b.name as branch_name
      FROM teams t
      LEFT JOIN team_members tm ON t.id = tm.team_id AND tm.status = 'active'
      LEFT JOIN activity_logs al ON t.id = al.team_id
      LEFT JOIN user_profiles up_leader ON t.team_leader_id = up_leader.id
      LEFT JOIN branches b ON t.branch_id = b.id
      WHERE t.id LIKE '%_main'
      GROUP BY t.id, t.name, t.description, up_leader.full_name, b.name
      ORDER BY t.name
    `);

    console.log('\n📊 Final Team Statistics:');
    console.log('Team Name | Members | Activities | Leader | Branch | Description');
    console.log('----------|---------|------------|--------|--------|------------');
    
    finalStats.forEach(team => {
      const name = team.name.padEnd(20);
      const members = team.member_count.toString().padEnd(7);
      const activities = team.activity_count.toString().padEnd(10);
      const leader = (team.leader_name || 'No Leader').padEnd(15);
      const branch = (team.branch_name || 'No Branch').padEnd(15);
      const desc = team.description ? team.description.substring(0, 40) + '...' : 'No description';
      console.log(`${name} | ${members} | ${activities} | ${leader} | ${branch} | ${desc}`);
    });

    console.log('\n🎉 5 Teams test data created successfully!');
    console.log('\n🚀 Testing Instructions:');
    console.log('1. Go to /hierarchy/teams');
    console.log('2. You should see 5 main teams with proper data');
    console.log('3. Test CRUD operations:');
    console.log('   - ✅ Add Team: Click "Add Team" button');
    console.log('   - ✅ Edit Team: Click edit icon on any team');
    console.log('   - ✅ Delete Team: Click delete icon (with confirmation)');
    console.log('   - ✅ View Details: Click eye icon to see team activities and members');
    console.log('4. Each team has 3-4 members and 5 activities');
    console.log('5. All teams have proper leaders and branch assignments');

    console.log('\n📋 Sample Teams Created:');
    console.log('- Alpha Sales Team (4 members, 5 activities)');
    console.log('- Beta Operations Team (4 members, 5 activities)');
    console.log('- Gamma Digital Team (3 members, 5 activities)');
    console.log('- Delta Risk Management (3 members, 5 activities)');
    console.log('- Epsilon Customer Success (4 members, 5 activities)');

  } catch (error) {
    console.error('❌ Failed to create 5 teams test data:', error);
  } finally {
    if (connection) {
      await connection.end();
      console.log('\nDatabase connection closed');
    }
  }
}

create5TeamsTestData();
