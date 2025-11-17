const mysql = require('mysql2/promise');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

async function addTestData() {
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
    console.log('Adding comprehensive test data for hierarchy system...\n');

    // Step 1: Add more zones
    console.log('Step 1: Adding more zones...');
    const zones = [
      { id: 'zone_central', name: 'Central Zone', description: 'Central business district operations' },
      { id: 'zone_metro', name: 'Metro Zone', description: 'Metropolitan area coverage' }
    ];

    for (const zone of zones) {
      await connection.execute(`
        INSERT IGNORE INTO zones (id, name, description, status) VALUES (?, ?, ?, 'active')
      `, [zone.id, zone.name, zone.description]);
    }
    console.log(`✓ Added ${zones.length} additional zones`);

    // Step 2: Add more regions
    console.log('\nStep 2: Adding more regions...');
    const regions = [
      { id: 'region_central_1', name: 'Central Region 1', code: 'CR01' },
      { id: 'region_central_2', name: 'Central Region 2', code: 'CR02' },
      { id: 'region_metro_1', name: 'Metro Region 1', code: 'MR01' },
      { id: 'region_metro_2', name: 'Metro Region 2', code: 'MR02' }
    ];

    for (const region of regions) {
      await connection.execute(`
        INSERT IGNORE INTO regions (id, name, code, status) VALUES (?, ?, ?, 'active')
      `, [region.id, region.name, region.code]);
    }
    console.log(`✓ Added ${regions.length} additional regions`);

    // Step 3: Add more branches
    console.log('\nStep 3: Adding more branches...');
    const branches = [
      { id: 'branch_005', name: 'Downtown Branch', code: 'DTB005', address: '456 Downtown Ave, Central City', zone_id: 'zone_central' },
      { id: 'branch_006', name: 'Uptown Branch', code: 'UTB006', address: '789 Uptown Blvd, Central City', zone_id: 'zone_central' },
      { id: 'branch_007', name: 'Metro East Branch', code: 'MEB007', address: '321 Metro East St, Metro City', zone_id: 'zone_metro' },
      { id: 'branch_008', name: 'Metro West Branch', code: 'MWB008', address: '654 Metro West Ave, Metro City', zone_id: 'zone_metro' },
      { id: 'branch_009', name: 'Suburban Branch', code: 'SUB009', address: '987 Suburban Rd, Suburb Town', zone_id: 'zone_north' },
      { id: 'branch_010', name: 'Commercial Branch', code: 'COB010', address: '147 Commercial St, Business District', zone_id: 'zone_south' }
    ];

    for (const branch of branches) {
      await connection.execute(`
        INSERT IGNORE INTO branches (id, name, code, address, zone_id, status) VALUES (?, ?, ?, ?, ?, 'active')
      `, [branch.id, branch.name, branch.code, branch.address, branch.zone_id]);
    }
    console.log(`✓ Added ${branches.length} additional branches`);

    // Step 4: Add more teams
    console.log('\nStep 4: Adding more teams...');
    const teams = [
      { id: 'team_005', name: 'Epsilon Team', description: 'Corporate banking specialists', branch_id: 'branch_005' },
      { id: 'team_006', name: 'Zeta Team', description: 'Retail banking experts', branch_id: 'branch_005' },
      { id: 'team_007', name: 'Eta Team', description: 'Investment advisory team', branch_id: 'branch_006' },
      { id: 'team_008', name: 'Theta Team', description: 'SME banking division', branch_id: 'branch_006' },
      { id: 'team_009', name: 'Iota Team', description: 'Digital banking pioneers', branch_id: 'branch_007' },
      { id: 'team_010', name: 'Kappa Team', description: 'Wealth management specialists', branch_id: 'branch_007' },
      { id: 'team_011', name: 'Lambda Team', description: 'Credit assessment team', branch_id: 'branch_008' },
      { id: 'team_012', name: 'Mu Team', description: 'Risk management experts', branch_id: 'branch_008' }
    ];

    for (const team of teams) {
      await connection.execute(`
        INSERT IGNORE INTO teams (id, name, description, branch_id, status) VALUES (?, ?, ?, ?, 'active')
      `, [team.id, team.name, team.description, team.branch_id]);
    }
    console.log(`✓ Added ${teams.length} additional teams`);

    // Step 5: Add more test users
    console.log('\nStep 5: Adding more test users...');
    const users = [
      // General Managers
      { id: 'user_gm_002', name: 'Sarah Johnson', email: 'sarah.johnson@lolc.com', level: 'general_manager', zone_id: null, branch_id: null, team_id: null },
      
      // Zonal Managers
      { id: 'user_zm_002', name: 'Michael Chen', email: 'michael.chen@lolc.com', level: 'zonal_manager', zone_id: 'zone_central', branch_id: null, team_id: null },
      { id: 'user_zm_003', name: 'Emily Rodriguez', email: 'emily.rodriguez@lolc.com', level: 'zonal_manager', zone_id: 'zone_metro', branch_id: null, team_id: null },
      
      // Regional Managers
      { id: 'user_rm_002', name: 'David Kim', email: 'david.kim@lolc.com', level: 'regional_manager', zone_id: 'zone_central', branch_id: null, team_id: null },
      { id: 'user_rm_003', name: 'Lisa Wang', email: 'lisa.wang@lolc.com', level: 'regional_manager', zone_id: 'zone_metro', branch_id: null, team_id: null },
      
      // Branch Managers
      { id: 'user_bm_002', name: 'James Wilson', email: 'james.wilson@lolc.com', level: 'branch_manager', zone_id: 'zone_central', branch_id: 'branch_005', team_id: null },
      { id: 'user_bm_003', name: 'Maria Garcia', email: 'maria.garcia@lolc.com', level: 'branch_manager', zone_id: 'zone_central', branch_id: 'branch_006', team_id: null },
      { id: 'user_bm_004', name: 'Robert Taylor', email: 'robert.taylor@lolc.com', level: 'branch_manager', zone_id: 'zone_metro', branch_id: 'branch_007', team_id: null },
      { id: 'user_bm_005', name: 'Jennifer Lee', email: 'jennifer.lee@lolc.com', level: 'branch_manager', zone_id: 'zone_metro', branch_id: 'branch_008', team_id: null },
      
      // Team Leaders
      { id: 'user_tl_002', name: 'Alex Thompson', email: 'alex.thompson@lolc.com', level: 'team_leader', zone_id: 'zone_central', branch_id: 'branch_005', team_id: 'team_005' },
      { id: 'user_tl_003', name: 'Rachel Brown', email: 'rachel.brown@lolc.com', level: 'team_leader', zone_id: 'zone_central', branch_id: 'branch_005', team_id: 'team_006' },
      { id: 'user_tl_004', name: 'Kevin Davis', email: 'kevin.davis@lolc.com', level: 'team_leader', zone_id: 'zone_central', branch_id: 'branch_006', team_id: 'team_007' },
      { id: 'user_tl_005', name: 'Amanda Miller', email: 'amanda.miller@lolc.com', level: 'team_leader', zone_id: 'zone_central', branch_id: 'branch_006', team_id: 'team_008' },
      { id: 'user_tl_006', name: 'Daniel Martinez', email: 'daniel.martinez@lolc.com', level: 'team_leader', zone_id: 'zone_metro', branch_id: 'branch_007', team_id: 'team_009' },
      { id: 'user_tl_007', name: 'Sophie Anderson', email: 'sophie.anderson@lolc.com', level: 'team_leader', zone_id: 'zone_metro', branch_id: 'branch_007', team_id: 'team_010' },
      
      // ARSM
      { id: 'user_arsm_002', name: 'Chris Johnson', email: 'chris.johnson@lolc.com', level: 'arsm', zone_id: 'zone_central', branch_id: 'branch_005', team_id: 'team_005' },
      { id: 'user_arsm_003', name: 'Nicole White', email: 'nicole.white@lolc.com', level: 'arsm', zone_id: 'zone_central', branch_id: 'branch_005', team_id: 'team_006' },
      { id: 'user_arsm_004', name: 'Mark Wilson', email: 'mark.wilson@lolc.com', level: 'arsm', zone_id: 'zone_metro', branch_id: 'branch_007', team_id: 'team_009' },
      { id: 'user_arsm_005', name: 'Jessica Clark', email: 'jessica.clark@lolc.com', level: 'arsm', zone_id: 'zone_metro', branch_id: 'branch_007', team_id: 'team_010' },
      
      // Advisors
      { id: 'user_adv_003', name: 'Tom Harris', email: 'tom.harris@lolc.com', level: 'advisor', zone_id: 'zone_central', branch_id: 'branch_005', team_id: 'team_005' },
      { id: 'user_adv_004', name: 'Emma Lewis', email: 'emma.lewis@lolc.com', level: 'advisor', zone_id: 'zone_central', branch_id: 'branch_005', team_id: 'team_005' },
      { id: 'user_adv_005', name: 'Ryan Moore', email: 'ryan.moore@lolc.com', level: 'advisor', zone_id: 'zone_central', branch_id: 'branch_005', team_id: 'team_006' },
      { id: 'user_adv_006', name: 'Olivia Taylor', email: 'olivia.taylor@lolc.com', level: 'advisor', zone_id: 'zone_central', branch_id: 'branch_005', team_id: 'team_006' },
      { id: 'user_adv_007', name: 'Nathan Young', email: 'nathan.young@lolc.com', level: 'advisor', zone_id: 'zone_central', branch_id: 'branch_006', team_id: 'team_007' },
      { id: 'user_adv_008', name: 'Grace King', email: 'grace.king@lolc.com', level: 'advisor', zone_id: 'zone_central', branch_id: 'branch_006', team_id: 'team_007' },
      { id: 'user_adv_009', name: 'Lucas Scott', email: 'lucas.scott@lolc.com', level: 'advisor', zone_id: 'zone_central', branch_id: 'branch_006', team_id: 'team_008' },
      { id: 'user_adv_010', name: 'Chloe Green', email: 'chloe.green@lolc.com', level: 'advisor', zone_id: 'zone_central', branch_id: 'branch_006', team_id: 'team_008' },
      { id: 'user_adv_011', name: 'Ethan Adams', email: 'ethan.adams@lolc.com', level: 'advisor', zone_id: 'zone_metro', branch_id: 'branch_007', team_id: 'team_009' },
      { id: 'user_adv_012', name: 'Zoe Baker', email: 'zoe.baker@lolc.com', level: 'advisor', zone_id: 'zone_metro', branch_id: 'branch_007', team_id: 'team_009' },
      { id: 'user_adv_013', name: 'Mason Hill', email: 'mason.hill@lolc.com', level: 'advisor', zone_id: 'zone_metro', branch_id: 'branch_007', team_id: 'team_010' },
      { id: 'user_adv_014', name: 'Lily Carter', email: 'lily.carter@lolc.com', level: 'advisor', zone_id: 'zone_metro', branch_id: 'branch_007', team_id: 'team_010' },
      { id: 'user_adv_015', name: 'Jacob Mitchell', email: 'jacob.mitchell@lolc.com', level: 'advisor', zone_id: 'zone_metro', branch_id: 'branch_008', team_id: 'team_011' },
      { id: 'user_adv_016', name: 'Ava Roberts', email: 'ava.roberts@lolc.com', level: 'advisor', zone_id: 'zone_metro', branch_id: 'branch_008', team_id: 'team_012' }
    ];

    for (const user of users) {
      await connection.execute(`
        INSERT IGNORE INTO user_profiles (
          id, email, password_hash, full_name, organizational_level, 
          zone_id, branch_id, team_id, status, employee_code
        ) VALUES (?, ?, 'test_hash', ?, ?, ?, ?, ?, 'active', ?)
      `, [
        user.id, 
        user.email, 
        user.name, 
        user.level,
        user.zone_id,
        user.branch_id,
        user.team_id,
        user.id.replace('user_', '').toUpperCase()
      ]);
    }
    console.log(`✓ Added ${users.length} test users`);

    // Step 6: Update team leaders
    console.log('\nStep 6: Assigning team leaders...');
    const teamLeaderAssignments = [
      { team_id: 'team_005', leader_id: 'user_tl_002' },
      { team_id: 'team_006', leader_id: 'user_tl_003' },
      { team_id: 'team_007', leader_id: 'user_tl_004' },
      { team_id: 'team_008', leader_id: 'user_tl_005' },
      { team_id: 'team_009', leader_id: 'user_tl_006' },
      { team_id: 'team_010', leader_id: 'user_tl_007' }
    ];

    for (const assignment of teamLeaderAssignments) {
      await connection.execute(`
        UPDATE teams SET team_leader_id = ? WHERE id = ?
      `, [assignment.leader_id, assignment.team_id]);
    }
    console.log(`✓ Assigned ${teamLeaderAssignments.length} team leaders`);

    // Step 7: Add team members
    console.log('\nStep 7: Adding team members...');
    const teamMembers = [
      // Team 005 members
      { team_id: 'team_005', user_id: 'user_tl_002', role: 'team_leader' },
      { team_id: 'team_005', user_id: 'user_arsm_002', role: 'arsm' },
      { team_id: 'team_005', user_id: 'user_adv_003', role: 'advisor' },
      { team_id: 'team_005', user_id: 'user_adv_004', role: 'advisor' },
      
      // Team 006 members
      { team_id: 'team_006', user_id: 'user_tl_003', role: 'team_leader' },
      { team_id: 'team_006', user_id: 'user_arsm_003', role: 'arsm' },
      { team_id: 'team_006', user_id: 'user_adv_005', role: 'advisor' },
      { team_id: 'team_006', user_id: 'user_adv_006', role: 'advisor' },
      
      // Team 007 members
      { team_id: 'team_007', user_id: 'user_tl_004', role: 'team_leader' },
      { team_id: 'team_007', user_id: 'user_adv_007', role: 'advisor' },
      { team_id: 'team_007', user_id: 'user_adv_008', role: 'advisor' },
      
      // Team 008 members
      { team_id: 'team_008', user_id: 'user_tl_005', role: 'team_leader' },
      { team_id: 'team_008', user_id: 'user_adv_009', role: 'advisor' },
      { team_id: 'team_008', user_id: 'user_adv_010', role: 'advisor' },
      
      // Team 009 members
      { team_id: 'team_009', user_id: 'user_tl_006', role: 'team_leader' },
      { team_id: 'team_009', user_id: 'user_arsm_004', role: 'arsm' },
      { team_id: 'team_009', user_id: 'user_adv_011', role: 'advisor' },
      { team_id: 'team_009', user_id: 'user_adv_012', role: 'advisor' },
      
      // Team 010 members
      { team_id: 'team_010', user_id: 'user_tl_007', role: 'team_leader' },
      { team_id: 'team_010', user_id: 'user_arsm_005', role: 'arsm' },
      { team_id: 'team_010', user_id: 'user_adv_013', role: 'advisor' },
      { team_id: 'team_010', user_id: 'user_adv_014', role: 'advisor' }
    ];

    for (const member of teamMembers) {
      await connection.execute(`
        INSERT IGNORE INTO team_members (id, team_id, user_id, role, status) 
        VALUES (UUID(), ?, ?, ?, 'active')
      `, [member.team_id, member.user_id, member.role]);
    }
    console.log(`✓ Added ${teamMembers.length} team member assignments`);

    // Step 8: Add realistic activities
    console.log('\nStep 8: Adding realistic activities...');
    const activities = [
      // New Business Activities
      { user_id: 'user_adv_003', category: 'new_business', title: 'Corporate Loan Application - ABC Corp', description: 'Processing $500K corporate loan for manufacturing expansion' },
      { user_id: 'user_adv_004', category: 'new_business', title: 'SME Account Opening - Tech Startup', description: 'New business account for emerging technology company' },
      { user_id: 'user_adv_005', category: 'new_business', title: 'Investment Portfolio Setup', description: 'High-net-worth client investment portfolio creation' },
      { user_id: 'user_adv_006', category: 'new_business', title: 'Trade Finance Facility', description: 'Import/export financing for textile business' },
      { user_id: 'user_adv_007', category: 'new_business', title: 'Real Estate Mortgage', description: 'Commercial property mortgage application processing' },
      { user_id: 'user_adv_008', category: 'new_business', title: 'Equipment Financing', description: 'Medical equipment financing for healthcare provider' },
      { user_id: 'user_adv_009', category: 'new_business', title: 'Working Capital Loan', description: 'Seasonal working capital for retail chain' },
      { user_id: 'user_adv_010', category: 'new_business', title: 'Digital Banking Onboarding', description: 'Corporate client digital banking platform setup' },
      
      // Recruitment Activities
      { user_id: 'user_arsm_002', category: 'recruitment', title: 'Branch Advisor Recruitment', description: 'Interviewing candidates for advisor positions' },
      { user_id: 'user_arsm_003', category: 'recruitment', title: 'Customer Service Training', description: 'Training new customer service representatives' },
      { user_id: 'user_tl_002', category: 'recruitment', title: 'Team Expansion Planning', description: 'Planning team growth for Q2 targets' },
      { user_id: 'user_tl_003', category: 'recruitment', title: 'Intern Program Setup', description: 'Setting up summer internship program' },
      { user_id: 'user_arsm_004', category: 'recruitment', title: 'Skills Assessment', description: 'Conducting skills assessment for existing team' },
      { user_id: 'user_tl_006', category: 'recruitment', title: 'Leadership Development', description: 'Leadership training for senior advisors' },
      
      // Management Activities
      { user_id: 'user_bm_002', category: 'management', title: 'Branch Performance Review', description: 'Monthly branch performance analysis and reporting' },
      { user_id: 'user_bm_003', category: 'management', title: 'Risk Assessment Meeting', description: 'Quarterly risk assessment with compliance team' },
      { user_id: 'user_tl_004', category: 'management', title: 'Team Goal Setting', description: 'Setting quarterly targets for team performance' },
      { user_id: 'user_tl_005', category: 'management', title: 'Client Relationship Review', description: 'Review of key client relationships and satisfaction' },
      { user_id: 'user_rm_002', category: 'management', title: 'Regional Strategy Meeting', description: 'Strategic planning for regional expansion' },
      { user_id: 'user_zm_002', category: 'management', title: 'Zone Performance Dashboard', description: 'Comprehensive zone performance analysis' },
      { user_id: 'user_bm_004', category: 'management', title: 'Compliance Audit Preparation', description: 'Preparing for upcoming compliance audit' },
      { user_id: 'user_tl_007', category: 'management', title: 'Process Improvement Initiative', description: 'Implementing new customer onboarding process' }
    ];

    for (const activity of activities) {
      // Get user's hierarchy context
      const [userContext] = await connection.execute(`
        SELECT team_id, branch_id, zone_id FROM user_profiles WHERE id = ?
      `, [activity.user_id]);

      if (userContext.length > 0) {
        const context = userContext[0];
        const statuses = ['draft', 'pending', 'approved'];
        const randomStatus = statuses[Math.floor(Math.random() * statuses.length)];
        
        await connection.execute(`
          INSERT INTO activity_logs (
            id, user_id, category, sub_task, title, description, status,
            team_id, branch_id, zone_id, created_at
          ) VALUES (UUID(), ?, ?, 'general', ?, ?, ?, ?, ?, ?, 
            DATE_SUB(NOW(), INTERVAL FLOOR(RAND() * 30) DAY))
        `, [
          activity.user_id, 
          activity.category, 
          activity.title,
          activity.description,
          randomStatus,
          context.team_id,
          context.branch_id, 
          context.zone_id
        ]);
      }
    }
    console.log(`✓ Added ${activities.length} realistic activities`);

    // Step 9: Final statistics
    console.log('\nStep 9: Final statistics...');
    
    const [finalStats] = await connection.execute(`
      SELECT 
        (SELECT COUNT(*) FROM zones WHERE status = 'active') as total_zones,
        (SELECT COUNT(*) FROM regions WHERE status = 'active') as total_regions,
        (SELECT COUNT(*) FROM branches WHERE status = 'active') as total_branches,
        (SELECT COUNT(*) FROM teams WHERE status = 'active') as total_teams,
        (SELECT COUNT(*) FROM user_profiles WHERE status = 'active') as total_users,
        (SELECT COUNT(*) FROM activity_logs) as total_activities,
        (SELECT COUNT(*) FROM team_members WHERE status = 'active') as total_team_members
    `);

    const stats = finalStats[0];
    console.log(`📊 Final System Statistics:`);
    console.log(`  - Zones: ${stats.total_zones}`);
    console.log(`  - Regions: ${stats.total_regions}`);
    console.log(`  - Branches: ${stats.total_branches}`);
    console.log(`  - Teams: ${stats.total_teams}`);
    console.log(`  - Users: ${stats.total_users}`);
    console.log(`  - Activities: ${stats.total_activities}`);
    console.log(`  - Team Memberships: ${stats.total_team_members}`);

    // Show user distribution by level
    const [userDistribution] = await connection.execute(`
      SELECT organizational_level, COUNT(*) as count
      FROM user_profiles 
      WHERE status = 'active'
      GROUP BY organizational_level
      ORDER BY 
        CASE organizational_level
          WHEN 'general_manager' THEN 7
          WHEN 'zonal_manager' THEN 6
          WHEN 'regional_manager' THEN 5
          WHEN 'branch_manager' THEN 4
          WHEN 'team_leader' THEN 3
          WHEN 'arsm' THEN 2
          WHEN 'advisor' THEN 1
        END DESC
    `);

    console.log(`\n👥 User Distribution by Level:`);
    userDistribution.forEach(level => {
      console.log(`  - ${level.organizational_level}: ${level.count} users`);
    });

    // Show activities by category
    const [activityDistribution] = await connection.execute(`
      SELECT category, COUNT(*) as count
      FROM activity_logs
      GROUP BY category
    `);

    console.log(`\n📋 Activity Distribution by Category:`);
    activityDistribution.forEach(cat => {
      console.log(`  - ${cat.category}: ${cat.count} activities`);
    });

    console.log('\n🎉 Comprehensive test data added successfully!');
    console.log('\n🚀 Ready for testing:');
    console.log('1. Navigate to /hierarchy - See organizational overview');
    console.log('2. Navigate to /hierarchy/activities - View activities by hierarchy');
    console.log('3. Navigate to /hierarchy/teams - Manage teams');
    console.log('4. Navigate to /hierarchy/branches - Manage branches');
    console.log('5. Test different user logins to see filtered views');

  } catch (error) {
    console.error('❌ Failed to add test data:', error);
  } finally {
    if (connection) {
      await connection.end();
      console.log('\nDatabase connection closed');
    }
  }
}

addTestData();
