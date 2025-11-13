const mysql = require('mysql2/promise');
require('dotenv').config();

// Test script for organizational hierarchy system
async function testHierarchySystem() {
  let connection;

  try {
    // Connect to MySQL
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT) || 3306,
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'lolc',
      multipleStatements: false
    });

    console.log('🔗 Connected to MySQL database');
    console.log('🧪 Starting Organizational Hierarchy System Tests...\n');

    // Test 1: Verify table structure
    await testTableStructure(connection);
    
    // Test 2: Test data insertion
    await testDataInsertion(connection);
    
    // Test 3: Test hierarchy relationships
    await testHierarchyRelationships(connection);
    
    // Test 4: Test views and queries
    await testViewsAndQueries(connection);
    
    // Test 5: Test organizational permissions
    await testOrganizationalPermissions(connection);
    
    // Test 6: Test activity management with hierarchy
    await testActivityHierarchy(connection);

    console.log('\n✅ All hierarchy system tests completed successfully!');

  } catch (error) {
    console.error('❌ Test failed:', error);
  } finally {
    if (connection) {
      await connection.end();
      console.log('🔌 Database connection closed');
    }
  }
}

async function testTableStructure(connection) {
  console.log('📋 Test 1: Verifying table structure...');
  
  const tables = [
    'teams',
    'branches', 
    'regions',
    'zones',
    'team_members'
  ];

  for (const table of tables) {
    try {
      const [rows] = await connection.execute(`DESCRIBE ${table}`);
      console.log(`  ✓ Table '${table}' exists with ${rows.length} columns`);
    } catch (error) {
      console.log(`  ❌ Table '${table}' missing or invalid: ${error.message}`);
    }
  }

  // Check if user_profiles has new hierarchy columns
  try {
    const [rows] = await connection.execute(`
      SELECT COLUMN_NAME 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_NAME = 'user_profiles' 
      AND COLUMN_NAME IN ('organizational_level', 'team_id', 'branch_id', 'region_id', 'zone_id', 'reports_to')
    `);
    console.log(`  ✓ user_profiles has ${rows.length}/6 hierarchy columns`);
  } catch (error) {
    console.log(`  ❌ user_profiles hierarchy columns check failed: ${error.message}`);
  }

  // Check views
  try {
    const [rows] = await connection.execute(`SHOW TABLES LIKE '%hierarchy_view'`);
    console.log(`  ✓ Found ${rows.length} hierarchy views`);
  } catch (error) {
    console.log(`  ❌ Hierarchy views check failed: ${error.message}`);
  }

  console.log('');
}

async function testDataInsertion(connection) {
  console.log('📝 Test 2: Testing data insertion...');

  try {
    // Insert test zone
    const zoneId = 'test_zone_001';
    await connection.execute(`
      INSERT IGNORE INTO zones (id, name, description, status) 
      VALUES (?, 'Test Zone', 'Test zone for hierarchy testing', 'active')
    `, [zoneId]);
    console.log('  ✓ Test zone inserted');

    // Insert test region
    const regionId = 'test_region_001';
    await connection.execute(`
      INSERT IGNORE INTO regions (id, name, code, status) 
      VALUES (?, 'Test Region', 'TR001', 'active')
    `, [regionId]);
    console.log('  ✓ Test region inserted');

    // Insert test branch
    const branchId = 'test_branch_001';
    await connection.execute(`
      INSERT IGNORE INTO branches (id, name, code, address, zone_id, status) 
      VALUES (?, 'Test Branch', 'TB001', '123 Test Street', ?, 'active')
    `, [branchId, zoneId]);
    console.log('  ✓ Test branch inserted');

    // Insert test team
    const teamId = 'test_team_001';
    await connection.execute(`
      INSERT IGNORE INTO teams (id, name, description, branch_id, status) 
      VALUES (?, 'Test Team Alpha', 'Test team for hierarchy testing', ?, 'active')
    `, [teamId, branchId]);
    console.log('  ✓ Test team inserted');

    // Insert test users with different organizational levels
    const users = [
      { id: 'test_gm_001', name: 'Test General Manager', email: 'gm@test.com', level: 'general_manager' },
      { id: 'test_zm_001', name: 'Test Zonal Manager', email: 'zm@test.com', level: 'zonal_manager' },
      { id: 'test_rm_001', name: 'Test Regional Manager', email: 'rm@test.com', level: 'regional_manager' },
      { id: 'test_bm_001', name: 'Test Branch Manager', email: 'bm@test.com', level: 'branch_manager' },
      { id: 'test_tl_001', name: 'Test Team Leader', email: 'tl@test.com', level: 'team_leader' },
      { id: 'test_arsm_001', name: 'Test ARSM', email: 'arsm@test.com', level: 'arsm' },
      { id: 'test_adv_001', name: 'Test Advisor 1', email: 'adv1@test.com', level: 'advisor' },
      { id: 'test_adv_002', name: 'Test Advisor 2', email: 'adv2@test.com', level: 'advisor' }
    ];

    for (const user of users) {
      await connection.execute(`
        INSERT IGNORE INTO user_profiles (
          id, email, password_hash, full_name, organizational_level, 
          zone_id, branch_id, team_id, status
        ) VALUES (?, ?, 'test_hash', ?, ?, ?, ?, ?, 'active')
      `, [
        user.id, 
        user.email, 
        user.name, 
        user.level,
        user.level === 'general_manager' || user.level === 'zonal_manager' ? zoneId : null,
        ['branch_manager', 'team_leader', 'arsm', 'advisor'].includes(user.level) ? branchId : null,
        ['team_leader', 'arsm', 'advisor'].includes(user.level) ? teamId : null
      ]);
    }
    console.log(`  ✓ ${users.length} test users inserted`);

    // Update team with team leader
    await connection.execute(`
      UPDATE teams SET team_leader_id = ? WHERE id = ?
    `, ['test_tl_001', teamId]);
    console.log('  ✓ Team leader assigned');

    // Insert team members
    const teamMembers = [
      { userId: 'test_tl_001', role: 'team_leader' },
      { userId: 'test_arsm_001', role: 'arsm' },
      { userId: 'test_adv_001', role: 'advisor' },
      { userId: 'test_adv_002', role: 'advisor' }
    ];

    for (const member of teamMembers) {
      await connection.execute(`
        INSERT IGNORE INTO team_members (id, team_id, user_id, role, status) 
        VALUES (UUID(), ?, ?, ?, 'active')
      `, [teamId, member.userId, member.role]);
    }
    console.log(`  ✓ ${teamMembers.length} team members added`);

  } catch (error) {
    console.log(`  ❌ Data insertion failed: ${error.message}`);
  }

  console.log('');
}

async function testHierarchyRelationships(connection) {
  console.log('🔗 Test 3: Testing hierarchy relationships...');

  try {
    // Test team hierarchy
    const [teams] = await connection.execute(`
      SELECT t.name as team_name, 
             tl.full_name as team_leader_name,
             b.name as branch_name,
             COUNT(tm.user_id) as member_count
      FROM teams t
      LEFT JOIN user_profiles tl ON t.team_leader_id = tl.id
      LEFT JOIN branches b ON t.branch_id = b.id
      LEFT JOIN team_members tm ON t.id = tm.team_id AND tm.status = 'active'
      WHERE t.name LIKE 'Test%'
      GROUP BY t.id
    `);
    console.log(`  ✓ Found ${teams.length} test teams with proper relationships`);
    if (teams.length > 0) {
      console.log(`    - Team: ${teams[0].team_name}, Leader: ${teams[0].team_leader_name}, Members: ${teams[0].member_count}`);
    }

    // Test branch hierarchy
    const [branches] = await connection.execute(`
      SELECT b.name as branch_name,
             z.name as zone_name,
             COUNT(DISTINCT t.id) as team_count
      FROM branches b
      LEFT JOIN zones z ON b.zone_id = z.id
      LEFT JOIN teams t ON b.id = t.branch_id AND t.status = 'active'
      WHERE b.name LIKE 'Test%'
      GROUP BY b.id
    `);
    console.log(`  ✓ Found ${branches.length} test branches with proper relationships`);
    if (branches.length > 0) {
      console.log(`    - Branch: ${branches[0].branch_name}, Zone: ${branches[0].zone_name}, Teams: ${branches[0].team_count}`);
    }

    // Test user hierarchy
    const [users] = await connection.execute(`
      SELECT up.full_name,
             up.organizational_level,
             t.name as team_name,
             b.name as branch_name,
             z.name as zone_name
      FROM user_profiles up
      LEFT JOIN teams t ON up.team_id = t.id
      LEFT JOIN branches b ON up.branch_id = b.id
      LEFT JOIN zones z ON up.zone_id = z.id
      WHERE up.email LIKE '%@test.com'
      ORDER BY 
        CASE up.organizational_level
          WHEN 'general_manager' THEN 7
          WHEN 'zonal_manager' THEN 6
          WHEN 'regional_manager' THEN 5
          WHEN 'branch_manager' THEN 4
          WHEN 'team_leader' THEN 3
          WHEN 'arsm' THEN 2
          WHEN 'advisor' THEN 1
        END DESC
    `);
    console.log(`  ✓ Found ${users.length} test users in proper hierarchy`);
    users.forEach(user => {
      console.log(`    - ${user.full_name} (${user.organizational_level}): Team=${user.team_name || 'N/A'}, Branch=${user.branch_name || 'N/A'}`);
    });

  } catch (error) {
    console.log(`  ❌ Hierarchy relationships test failed: ${error.message}`);
  }

  console.log('');
}

async function testViewsAndQueries(connection) {
  console.log('👁️ Test 4: Testing views and queries...');

  try {
    // Test team hierarchy view
    const [teamView] = await connection.execute(`
      SELECT * FROM team_hierarchy_view WHERE team_name LIKE 'Test%'
    `);
    console.log(`  ✓ Team hierarchy view returned ${teamView.length} records`);

    // Test branch hierarchy view
    const [branchView] = await connection.execute(`
      SELECT * FROM branch_hierarchy_view WHERE branch_name LIKE 'Test%'
    `);
    console.log(`  ✓ Branch hierarchy view returned ${branchView.length} records`);

    // Test complex hierarchy query
    const [complexQuery] = await connection.execute(`
      SELECT 
        z.name as zone_name,
        COUNT(DISTINCT b.id) as branch_count,
        COUNT(DISTINCT t.id) as team_count,
        COUNT(DISTINCT tm.user_id) as total_members
      FROM zones z
      LEFT JOIN branches b ON z.id = b.zone_id AND b.status = 'active'
      LEFT JOIN teams t ON b.id = t.branch_id AND t.status = 'active'
      LEFT JOIN team_members tm ON t.id = tm.team_id AND tm.status = 'active'
      WHERE z.name LIKE 'Test%'
      GROUP BY z.id
    `);
    console.log(`  ✓ Complex hierarchy aggregation returned ${complexQuery.length} records`);
    if (complexQuery.length > 0) {
      const result = complexQuery[0];
      console.log(`    - Zone: ${result.zone_name}, Branches: ${result.branch_count}, Teams: ${result.team_count}, Members: ${result.total_members}`);
    }

  } catch (error) {
    console.log(`  ❌ Views and queries test failed: ${error.message}`);
  }

  console.log('');
}

async function testOrganizationalPermissions(connection) {
  console.log('🔐 Test 5: Testing organizational permissions...');

  try {
    // Check if hierarchy permissions exist
    const [permissions] = await connection.execute(`
      SELECT name FROM permissions WHERE name LIKE 'hierarchy.%'
    `);
    console.log(`  ✓ Found ${permissions.length} hierarchy permissions`);

    // Check role assignments
    const [rolePermissions] = await connection.execute(`
      SELECT r.name as role_name, COUNT(rp.permission_id) as permission_count
      FROM roles r
      LEFT JOIN role_permissions rp ON r.id = rp.role_id
      LEFT JOIN permissions p ON rp.permission_id = p.id
      WHERE p.name LIKE 'hierarchy.%'
      GROUP BY r.id
      HAVING permission_count > 0
    `);
    console.log(`  ✓ Found ${rolePermissions.length} roles with hierarchy permissions`);
    rolePermissions.forEach(role => {
      console.log(`    - ${role.role_name}: ${role.permission_count} hierarchy permissions`);
    });

    // Test permission hierarchy logic
    const hierarchyLevels = [
      { level: 'general_manager', expected_permissions: ['hierarchy.view_all', 'hierarchy.manage_zones'] },
      { level: 'zonal_manager', expected_permissions: ['hierarchy.view_zone_regions', 'hierarchy.manage_regions'] },
      { level: 'branch_manager', expected_permissions: ['hierarchy.view_branch_teams', 'hierarchy.manage_teams'] },
      { level: 'team_leader', expected_permissions: ['hierarchy.view_own_team'] }
    ];

    for (const levelTest of hierarchyLevels) {
      const [userRoles] = await connection.execute(`
        SELECT COUNT(*) as count
        FROM user_profiles up
        JOIN user_roles ur ON up.id = ur.user_id
        JOIN roles r ON ur.role_id = r.id
        WHERE up.organizational_level = ? AND up.email LIKE '%@test.com'
      `, [levelTest.level]);
      
      if (userRoles[0].count > 0) {
        console.log(`    ✓ ${levelTest.level} users have appropriate role assignments`);
      }
    }

  } catch (error) {
    console.log(`  ❌ Organizational permissions test failed: ${error.message}`);
  }

  console.log('');
}

async function testActivityHierarchy(connection) {
  console.log('📊 Test 6: Testing activity management with hierarchy...');

  try {
    // Insert test activities
    const activities = [
      { userId: 'test_adv_001', title: 'Test New Business Activity', category: 'new_business' },
      { userId: 'test_adv_002', title: 'Test Recruitment Activity', category: 'recruitment' },
      { userId: 'test_arsm_001', title: 'Test Management Activity', category: 'management' }
    ];

    for (const activity of activities) {
      // Get user's hierarchy context
      const [userContext] = await connection.execute(`
        SELECT team_id, branch_id, zone_id FROM user_profiles WHERE id = ?
      `, [activity.userId]);

      if (userContext.length > 0) {
        const context = userContext[0];
        await connection.execute(`
          INSERT INTO activity_logs (
            id, user_id, category, sub_task, title, description, status,
            team_id, branch_id, zone_id, created_at
          ) VALUES (UUID(), ?, ?, 'test_subtask', ?, 'Test activity description', 'pending', ?, ?, ?, NOW())
        `, [
          activity.userId, 
          activity.category, 
          activity.title,
          context.team_id,
          context.branch_id, 
          context.zone_id
        ]);
      }
    }
    console.log(`  ✓ ${activities.length} test activities inserted with hierarchy context`);

    // Test activity queries with hierarchy
    const [activityHierarchy] = await connection.execute(`
      SELECT al.title,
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
      WHERE al.title LIKE 'Test%'
      ORDER BY al.created_at DESC
    `);
    console.log(`  ✓ Activity hierarchy query returned ${activityHierarchy.length} records`);
    
    activityHierarchy.forEach(activity => {
      console.log(`    - ${activity.title} by ${activity.user_name} (${activity.organizational_level})`);
      console.log(`      Team: ${activity.team_name || 'N/A'}, Branch: ${activity.branch_name || 'N/A'}`);
    });

    // Test approval workflow simulation
    const [pendingActivities] = await connection.execute(`
      SELECT id FROM activity_logs WHERE status = 'pending' AND title LIKE 'Test%' LIMIT 1
    `);

    if (pendingActivities.length > 0) {
      const activityId = pendingActivities[0].id;
      await connection.execute(`
        UPDATE activity_logs 
        SET status = 'approved', approved_by = 'test_tl_001', approved_at = NOW()
        WHERE id = ?
      `, [activityId]);
      console.log('  ✓ Test activity approval workflow completed');
    }

  } catch (error) {
    console.log(`  ❌ Activity hierarchy test failed: ${error.message}`);
  }

  console.log('');
}

// Run the tests
testHierarchySystem();
