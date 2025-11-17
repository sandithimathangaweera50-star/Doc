const mysql = require('mysql2/promise');
require('dotenv').config();

async function testSuperAdminPermissions() {
  let connection;

  try {
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT) || 3306,
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'lolc'
    });

    console.log('🔗 Connected to MySQL database\n');
    console.log('=' .repeat(60));
    console.log('TESTING SUPER ADMIN PERMISSIONS');
    console.log('=' .repeat(60));

    // Test 1: Check Super Admin user
    console.log('\n📋 Test 1: Checking Super Admin user...');
    const [adminUsers] = await connection.execute(`
      SELECT up.id, up.email, up.full_name, up.organizational_level, up.status
      FROM user_profiles up
      WHERE up.email = 'admin@lolc.com'
    `);

    if (adminUsers.length === 0) {
      console.log('  ❌ Super Admin user not found!');
      return;
    }

    const admin = adminUsers[0];
    console.log(`  ✅ Found Super Admin: ${admin.email}`);
    console.log(`     ID: ${admin.id}`);
    console.log(`     Name: ${admin.full_name}`);
    console.log(`     Level: ${admin.organizational_level}`);
    console.log(`     Status: ${admin.status}`);

    // Test 2: Check user roles
    console.log('\n📋 Test 2: Checking user roles...');
    const [userRoles] = await connection.execute(`
      SELECT ur.role_id, r.name as role_name
      FROM user_roles ur
      JOIN roles r ON ur.role_id = r.id
      WHERE ur.user_id = ?
    `, [admin.id]);

    if (userRoles.length === 0) {
      console.log('  ⚠️  No roles assigned to Super Admin!');
      console.log('  🔧 Assigning Super Admin role...');
      
      // Get Super Admin role ID
      const [superAdminRole] = await connection.execute(`
        SELECT id FROM roles WHERE name = 'Super Admin' LIMIT 1
      `);
      
      if (superAdminRole.length > 0) {
        await connection.execute(`
          INSERT IGNORE INTO user_roles (id, user_id, role_id)
          VALUES (UUID(), ?, ?)
        `, [admin.id, superAdminRole[0].id]);
        console.log('  ✅ Super Admin role assigned!');
      }
    } else {
      console.log(`  ✅ Roles assigned: ${userRoles.map(r => r.role_name).join(', ')}`);
    }

    // Test 3: Check report permissions
    console.log('\n📋 Test 3: Checking report permissions...');
    const [reportPerms] = await connection.execute(`
      SELECT DISTINCT p.name, p.description
      FROM user_roles ur
      JOIN role_permissions rp ON ur.role_id = rp.role_id
      JOIN permissions p ON rp.permission_id = p.id
      WHERE ur.user_id = ? AND p.category = 'Reports'
      ORDER BY p.name
    `, [admin.id]);

    if (reportPerms.length === 0) {
      console.log('  ❌ No report permissions found!');
      console.log('  🔧 Fixing permissions...');
      
      // Get Super Admin role
      const [role] = await connection.execute(`
        SELECT id FROM roles WHERE name = 'Super Admin' LIMIT 1
      `);
      
      if (role.length > 0) {
        // Get all report permissions
        const [allReportPerms] = await connection.execute(`
          SELECT id FROM permissions WHERE category = 'Reports'
        `);
        
        // Assign all report permissions to Super Admin role
        for (const perm of allReportPerms) {
          await connection.execute(`
            INSERT IGNORE INTO role_permissions (id, role_id, permission_id)
            VALUES (UUID(), ?, ?)
          `, [role[0].id, perm.id]);
        }
        
        console.log(`  ✅ Assigned ${allReportPerms.length} report permissions!`);
      }
    } else {
      console.log(`  ✅ Found ${reportPerms.length} report permissions:`);
      reportPerms.forEach(perm => {
        console.log(`     - ${perm.name}: ${perm.description}`);
      });
    }

    // Test 4: Check report_permissions table
    console.log('\n📋 Test 4: Checking report_permissions table...');
    const [userReportPerms] = await connection.execute(`
      SELECT * FROM report_permissions WHERE user_id = ?
    `, [admin.id]);

    if (userReportPerms.length === 0) {
      console.log('  ⚠️  No entry in report_permissions table!');
      console.log('  🔧 Creating entry...');
      
      await connection.execute(`
        INSERT INTO report_permissions 
        (id, user_id, report_scope, can_view_activities, can_view_performance, 
         can_view_financial, can_export, can_schedule)
        VALUES (UUID(), ?, 'all', TRUE, TRUE, TRUE, TRUE, TRUE)
        ON DUPLICATE KEY UPDATE
          report_scope = 'all',
          can_view_activities = TRUE,
          can_view_performance = TRUE,
          can_view_financial = TRUE,
          can_export = TRUE,
          can_schedule = TRUE
      `, [admin.id]);
      
      console.log('  ✅ Created report_permissions entry with full access!');
    } else {
      const perms = userReportPerms[0];
      console.log('  ✅ Found report_permissions entry:');
      console.log(`     Scope: ${perms.report_scope}`);
      console.log(`     Can View Activities: ${perms.can_view_activities}`);
      console.log(`     Can View Performance: ${perms.can_view_performance}`);
      console.log(`     Can View Financial: ${perms.can_view_financial}`);
      console.log(`     Can Export: ${perms.can_export}`);
      console.log(`     Can Schedule: ${perms.can_schedule}`);
      
      // Update if needed
      if (perms.report_scope !== 'all' || !perms.can_export) {
        console.log('  🔧 Updating to full access...');
        await connection.execute(`
          UPDATE report_permissions 
          SET report_scope = 'all',
              can_view_activities = TRUE,
              can_view_performance = TRUE,
              can_view_financial = TRUE,
              can_export = TRUE,
              can_schedule = TRUE
          WHERE user_id = ?
        `, [admin.id]);
        console.log('  ✅ Updated to full access!');
      }
    }

    // Test 5: Simulate API call
    console.log('\n📋 Test 5: Simulating /api/reports/permissions API call...');
    
    // Get organizational info
    const [orgInfo] = await connection.execute(`
      SELECT organizational_level, zone_id, branch_id, team_id, region_id
      FROM user_profiles WHERE id = ?
    `, [admin.id]);
    
    // Get role permissions
    const [rolePerms] = await connection.execute(`
      SELECT DISTINCT p.name
      FROM user_roles ur
      JOIN role_permissions rp ON ur.role_id = rp.role_id
      JOIN permissions p ON rp.permission_id = p.id
      WHERE ur.user_id = ? AND p.category = 'Reports'
    `, [admin.id]);
    
    const permissions = rolePerms.map(p => p.name);
    const isAdmin = permissions.includes('reports.admin') || permissions.includes('reports.view_all');
    
    const apiResponse = {
      organizational_level: orgInfo[0].organizational_level,
      zone_id: orgInfo[0].zone_id,
      branch_id: orgInfo[0].branch_id,
      team_id: orgInfo[0].team_id,
      region_id: orgInfo[0].region_id,
      report_scope: isAdmin ? 'all' : 'own',
      can_view_activities: isAdmin || permissions.includes('reports.view_own'),
      can_view_performance: isAdmin || permissions.includes('reports.view_performance'),
      can_view_financial: isAdmin || permissions.includes('reports.view_financial'),
      can_export: isAdmin || permissions.includes('reports.export_pdf') || permissions.includes('reports.export_excel'),
      can_schedule: isAdmin || permissions.includes('reports.schedule'),
      can_view_zones: isAdmin || permissions.includes('reports.view_zone'),
      can_view_branches: isAdmin || permissions.includes('reports.view_branch'),
      can_view_teams: isAdmin || permissions.includes('reports.view_team'),
      can_view_advisors: isAdmin || permissions.includes('reports.view_own')
    };
    
    console.log('  📊 API Response would be:');
    console.log(JSON.stringify(apiResponse, null, 2));

    // Final Summary
    console.log('\n' + '=' .repeat(60));
    console.log('✅ TEST RESULTS');
    console.log('=' .repeat(60));
    console.log(`\n  Super Admin Email: ${admin.email}`);
    console.log(`  Report Scope: ${apiResponse.report_scope}`);
    console.log(`  Can Export: ${apiResponse.can_export}`);
    console.log(`  Total Report Permissions: ${permissions.length}`);
    
    if (apiResponse.report_scope === 'all' && apiResponse.can_export) {
      console.log('\n  🎉 SUCCESS! Super Admin has full permissions!');
    } else {
      console.log('\n  ⚠️  WARNING: Super Admin permissions may not be complete');
    }

    console.log('\n🚀 NEXT STEPS:');
    console.log('  1. Restart your server: node server.cjs');
    console.log('  2. Clear browser cache (Ctrl+Shift+R)');
    console.log('  3. Login as admin@lolc.com');
    console.log('  4. Navigate to /reports');
    console.log('  5. You should see "Scope: all" and enabled export buttons');

  } catch (error) {
    console.error('\n❌ ERROR:', error.message);
    console.error('Stack:', error.stack);
  } finally {
    if (connection) {
      await connection.end();
      console.log('\n🔌 Database connection closed');
    }
  }
}

testSuperAdminPermissions();
