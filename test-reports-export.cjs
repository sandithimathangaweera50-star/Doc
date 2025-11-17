const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

async function testReportsExport() {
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
    console.log('=' .repeat(70));
    console.log('COMPREHENSIVE REPORTS MODULE TEST SUITE');
    console.log('=' .repeat(70));

    let testsPassed = 0;
    let testsFailed = 0;

    // Test 1: Database Tables Exist
    console.log('\n📋 TEST 1: Verify Database Tables');
    console.log('-' .repeat(70));
    try {
      const requiredTables = ['reports', 'report_exports', 'report_permissions'];
      for (const table of requiredTables) {
        const [result] = await connection.execute(`
          SELECT COUNT(*) as count FROM information_schema.TABLES 
          WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ?
        `, [process.env.DB_NAME || 'lolc', table]);
        
        if (result[0].count > 0) {
          console.log(`  ✅ Table exists: ${table}`);
        } else {
          console.log(`  ❌ Table missing: ${table}`);
          testsFailed++;
        }
      }
      testsPassed++;
    } catch (error) {
      console.log(`  ❌ Error: ${error.message}`);
      testsFailed++;
    }

    // Test 2: Report Permissions Exist
    console.log('\n📋 TEST 2: Verify Report Permissions');
    console.log('-' .repeat(70));
    try {
      const [permissions] = await connection.execute(`
        SELECT COUNT(*) as count FROM permissions WHERE category = 'Reports'
      `);
      
      if (permissions[0].count >= 14) {
        console.log(`  ✅ Found ${permissions[0].count} report permissions`);
        testsPassed++;
      } else {
        console.log(`  ❌ Only ${permissions[0].count} permissions found (expected 14)`);
        testsFailed++;
      }
    } catch (error) {
      console.log(`  ❌ Error: ${error.message}`);
      testsFailed++;
    }

    // Test 3: Super Admin Has Permissions
    console.log('\n📋 TEST 3: Verify Super Admin Permissions');
    console.log('-' .repeat(70));
    try {
      const [admin] = await connection.execute(`
        SELECT id FROM user_profiles WHERE email = 'admin@lolc.com' LIMIT 1
      `);
      
      if (admin.length === 0) {
        console.log('  ❌ Super Admin user not found');
        testsFailed++;
      } else {
        const adminId = admin[0].id;
        
        // Check role permissions
        const [rolePerms] = await connection.execute(`
          SELECT COUNT(*) as count
          FROM user_roles ur
          JOIN role_permissions rp ON ur.role_id = rp.role_id
          JOIN permissions p ON rp.permission_id = p.id
          WHERE ur.user_id = ? AND p.category = 'Reports'
        `, [adminId]);
        
        if (rolePerms[0].count >= 14) {
          console.log(`  ✅ Super Admin has ${rolePerms[0].count} report permissions`);
          testsPassed++;
        } else {
          console.log(`  ❌ Super Admin only has ${rolePerms[0].count} permissions`);
          testsFailed++;
        }
        
        // Check report_permissions table
        const [userPerms] = await connection.execute(`
          SELECT * FROM report_permissions WHERE user_id = ?
        `, [adminId]);
        
        if (userPerms.length > 0 && userPerms[0].report_scope === 'all' && userPerms[0].can_export) {
          console.log('  ✅ report_permissions entry correct (scope=all, can_export=1)');
        } else {
          console.log('  ❌ report_permissions entry incorrect or missing');
          testsFailed++;
        }
      }
    } catch (error) {
      console.log(`  ❌ Error: ${error.message}`);
      testsFailed++;
    }

    // Test 4: Exports Directory Exists
    console.log('\n📋 TEST 4: Verify Exports Directory');
    console.log('-' .repeat(70));
    try {
      const exportsDir = path.join(__dirname, 'exports');
      if (fs.existsSync(exportsDir)) {
        const files = fs.readdirSync(exportsDir);
        console.log(`  ✅ Exports directory exists with ${files.length} files`);
        testsPassed++;
      } else {
        console.log('  ⚠️  Exports directory does not exist (will be created on first export)');
        testsPassed++;
      }
    } catch (error) {
      console.log(`  ❌ Error: ${error.message}`);
      testsFailed++;
    }

    // Test 5: Sample Activity Data Exists
    console.log('\n📋 TEST 5: Verify Activity Data for Reports');
    console.log('-' .repeat(70));
    try {
      const [activities] = await connection.execute(`
        SELECT COUNT(*) as count FROM activity_logs
      `);
      
      if (activities[0].count > 0) {
        console.log(`  ✅ Found ${activities[0].count} activities for reporting`);
        testsPassed++;
      } else {
        console.log('  ⚠️  No activities found (reports will be empty)');
        testsPassed++;
      }
    } catch (error) {
      console.log(`  ❌ Error: ${error.message}`);
      testsFailed++;
    }

    // Test 6: Report Templates Exist
    console.log('\n📋 TEST 6: Verify Report Templates');
    console.log('-' .repeat(70));
    try {
      const [templates] = await connection.execute(`
        SELECT COUNT(*) as count FROM reports WHERE is_template = TRUE
      `);
      
      if (templates[0].count >= 5) {
        console.log(`  ✅ Found ${templates[0].count} report templates`);
        testsPassed++;
      } else {
        console.log(`  ⚠️  Only ${templates[0].count} templates found (expected 5)`);
        testsPassed++;
      }
    } catch (error) {
      console.log(`  ❌ Error: ${error.message}`);
      testsFailed++;
    }

    // Test 7: Create Test Export Record
    console.log('\n📋 TEST 7: Create Test Export Record');
    console.log('-' .repeat(70));
    try {
      const [admin] = await connection.execute(`
        SELECT id FROM user_profiles WHERE email = 'admin@lolc.com' LIMIT 1
      `);
      
      if (admin.length > 0) {
        const exportId = `test_exp_${Date.now()}`;
        const fileName = `test_report_${Date.now()}.xlsx`;
        
        await connection.execute(`
          INSERT INTO report_exports 
          (id, export_type, file_name, file_path, exported_by, export_status, parameters)
          VALUES (?, 'excel', ?, '/exports/test', ?, 'completed', '{}')
        `, [exportId, fileName, admin[0].id]);
        
        console.log(`  ✅ Created test export record: ${exportId}`);
        
        // Verify it was created
        const [verify] = await connection.execute(`
          SELECT * FROM report_exports WHERE id = ?
        `, [exportId]);
        
        if (verify.length > 0) {
          console.log('  ✅ Test export record verified in database');
          testsPassed++;
          
          // Clean up test record
          await connection.execute(`DELETE FROM report_exports WHERE id = ?`, [exportId]);
          console.log('  ✅ Test record cleaned up');
        } else {
          console.log('  ❌ Test export record not found after creation');
          testsFailed++;
        }
      }
    } catch (error) {
      console.log(`  ❌ Error: ${error.message}`);
      testsFailed++;
    }

    // Test 8: Verify Report View Exists
    console.log('\n📋 TEST 8: Verify report_activity_summary View');
    console.log('-' .repeat(70));
    try {
      const [views] = await connection.execute(`
        SELECT COUNT(*) as count FROM information_schema.VIEWS
        WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'report_activity_summary'
      `, [process.env.DB_NAME || 'lolc']);
      
      if (views[0].count > 0) {
        console.log('  ✅ report_activity_summary view exists');
        
        // Test querying the view
        const [viewData] = await connection.execute(`
          SELECT COUNT(*) as count FROM report_activity_summary LIMIT 1
        `);
        console.log(`  ✅ View is queryable (${viewData[0].count} records)`);
        testsPassed++;
      } else {
        console.log('  ❌ report_activity_summary view does not exist');
        testsFailed++;
      }
    } catch (error) {
      console.log(`  ❌ Error: ${error.message}`);
      testsFailed++;
    }

    // Test 9: Test Zone/Branch/Team Hierarchy
    console.log('\n📋 TEST 9: Verify Organizational Hierarchy');
    console.log('-' .repeat(70));
    try {
      const [zones] = await connection.execute('SELECT COUNT(*) as count FROM zones');
      const [branches] = await connection.execute('SELECT COUNT(*) as count FROM branches');
      const [teams] = await connection.execute('SELECT COUNT(*) as count FROM teams');
      
      console.log(`  ✅ Zones: ${zones[0].count}`);
      console.log(`  ✅ Branches: ${branches[0].count}`);
      console.log(`  ✅ Teams: ${teams[0].count}`);
      
      if (zones[0].count > 0 && branches[0].count > 0 && teams[0].count > 0) {
        console.log('  ✅ Organizational hierarchy complete');
        testsPassed++;
      } else {
        console.log('  ⚠️  Some hierarchy levels missing (reports may be limited)');
        testsPassed++;
      }
    } catch (error) {
      console.log(`  ❌ Error: ${error.message}`);
      testsFailed++;
    }

    // Test 10: Test User List for Single User Reports
    console.log('\n📋 TEST 10: Verify Users for Single User Reports');
    console.log('-' .repeat(70));
    try {
      const [users] = await connection.execute(`
        SELECT COUNT(*) as count FROM user_profiles WHERE status = 'active'
      `);
      
      if (users[0].count > 0) {
        console.log(`  ✅ Found ${users[0].count} active users for single user reports`);
        
        // Get sample users
        const [sampleUsers] = await connection.execute(`
          SELECT full_name, email, organizational_level 
          FROM user_profiles 
          WHERE status = 'active' 
          LIMIT 5
        `);
        
        console.log('  📊 Sample users:');
        sampleUsers.forEach(user => {
          console.log(`     - ${user.full_name || user.email} (${user.organizational_level})`);
        });
        testsPassed++;
      } else {
        console.log('  ❌ No active users found');
        testsFailed++;
      }
    } catch (error) {
      console.log(`  ❌ Error: ${error.message}`);
      testsFailed++;
    }

    // Final Summary
    console.log('\n' + '=' .repeat(70));
    console.log('TEST RESULTS SUMMARY');
    console.log('=' .repeat(70));
    console.log(`\n  ✅ Tests Passed: ${testsPassed}`);
    console.log(`  ❌ Tests Failed: ${testsFailed}`);
    console.log(`  📊 Total Tests: ${testsPassed + testsFailed}`);
    console.log(`  📈 Success Rate: ${((testsPassed / (testsPassed + testsFailed)) * 100).toFixed(1)}%`);

    if (testsFailed === 0) {
      console.log('\n  🎉 ALL TESTS PASSED! Reports module is ready for use!');
    } else {
      console.log('\n  ⚠️  Some tests failed. Please review the issues above.');
    }

    // Export Test Checklist
    console.log('\n' + '=' .repeat(70));
    console.log('MANUAL TESTING CHECKLIST');
    console.log('=' .repeat(70));
    console.log('\n  Frontend Tests:');
    console.log('  [ ] Navigate to /reports');
    console.log('  [ ] Scope badge shows "Scope: all"');
    console.log('  [ ] Export buttons are enabled');
    console.log('  [ ] No permission warning message');
    console.log('  [ ] Single User dropdown populated');
    console.log('  [ ] Export History section visible');
    console.log('');
    console.log('  Report Generation Tests:');
    console.log('  [ ] Generate Excel report (Activity Summary, Zone grouping)');
    console.log('  [ ] Generate PDF report (Activity Summary, Zone grouping)');
    console.log('  [ ] Generate report with Branch grouping');
    console.log('  [ ] Generate report with Team grouping');
    console.log('  [ ] Generate report with User grouping');
    console.log('  [ ] Generate single user report (select specific user)');
    console.log('');
    console.log('  Export History Tests:');
    console.log('  [ ] Click "Show History" button');
    console.log('  [ ] See generated reports in list');
    console.log('  [ ] Download a previous export');
    console.log('  [ ] Click "Refresh" to update list');
    console.log('');
    console.log('  Report Content Tests:');
    console.log('  [ ] Excel file opens correctly');
    console.log('  [ ] PDF file opens correctly');
    console.log('  [ ] Data matches selected date range');
    console.log('  [ ] Data grouped correctly (zone/branch/team/user)');
    console.log('  [ ] Single user report shows only that user\'s data');

    console.log('\n🚀 NEXT STEPS:');
    console.log('  1. Restart server: node server.cjs');
    console.log('  2. Hard refresh browser: Ctrl+Shift+R');
    console.log('  3. Login as admin@lolc.com');
    console.log('  4. Navigate to /reports');
    console.log('  5. Complete the manual testing checklist above');

  } catch (error) {
    console.error('\n❌ FATAL ERROR:', error.message);
    console.error('Stack:', error.stack);
  } finally {
    if (connection) {
      await connection.end();
      console.log('\n🔌 Database connection closed');
    }
  }
}

testReportsExport();
