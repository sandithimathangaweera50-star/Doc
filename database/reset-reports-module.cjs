const mysql = require('mysql2/promise');
const path = require('path');
const fs = require('fs');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

async function resetReportsModule() {
  let connection;

  try {
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT) || 3306,
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'lolc',
      multipleStatements: true
    });

    console.log('🔗 Connected to MySQL database');
    console.log('🗑️  RESETTING Reports Module...\n');
    console.log('=' .repeat(60));

    // Step 1: Drop existing tables
    console.log('\n📋 Step 1: Dropping existing reports tables...');
    
    const tablesToDrop = [
      'report_exports',
      'report_permissions',
      'reports'
    ];

    for (const table of tablesToDrop) {
      try {
        await connection.execute(`DROP TABLE IF EXISTS ${table}`);
        console.log(`  ✅ Dropped table: ${table}`);
      } catch (error) {
        console.log(`  ⚠️  Could not drop ${table}: ${error.message}`);
      }
    }

    // Step 2: Drop view
    console.log('\n📋 Step 2: Dropping report view...');
    try {
      await connection.execute('DROP VIEW IF EXISTS report_activity_summary');
      console.log('  ✅ Dropped view: report_activity_summary');
    } catch (error) {
      console.log(`  ⚠️  Could not drop view: ${error.message}`);
    }

    // Step 3: Remove old permissions
    console.log('\n📋 Step 3: Cleaning up old permissions...');
    try {
      await connection.execute(`DELETE FROM permissions WHERE category = 'Reports'`);
      console.log('  ✅ Removed old report permissions');
    } catch (error) {
      console.log(`  ⚠️  Could not remove permissions: ${error.message}`);
    }

    // Step 4: Remove old role_permissions
    console.log('\n📋 Step 4: Cleaning up old role permissions...');
    try {
      await connection.execute(`
        DELETE FROM role_permissions 
        WHERE permission_id IN (
          SELECT id FROM permissions WHERE category = 'Reports'
        )
      `);
      console.log('  ✅ Removed old role-permission mappings');
    } catch (error) {
      console.log(`  ⚠️  Could not remove role permissions: ${error.message}`);
    }

    // Step 5: Run fresh migration
    console.log('\n📋 Step 5: Running fresh migration...');
    const migrationPath = path.join(__dirname, 'migrations', '013_reports_module.sql');
    
    if (!fs.existsSync(migrationPath)) {
      console.error('  ❌ Migration file not found!');
      return;
    }

    const migrationSQL = fs.readFileSync(migrationPath, 'utf8');
    
    try {
      await connection.query(migrationSQL);
      console.log('  ✅ Migration executed successfully');
    } catch (error) {
      console.log(`  ⚠️  Migration warning: ${error.message}`);
      // Continue anyway as some errors are expected (duplicate keys, etc.)
    }

    // Step 6: Verify tables
    console.log('\n📋 Step 6: Verifying tables...');
    const [tables] = await connection.execute(`
      SELECT TABLE_NAME 
      FROM information_schema.TABLES 
      WHERE TABLE_SCHEMA = ? AND TABLE_NAME LIKE 'report%'
    `, [process.env.DB_NAME || 'lolc']);

    console.log('  📊 Created tables:');
    tables.forEach(table => {
      console.log(`    ✅ ${table.TABLE_NAME}`);
    });

    // Step 7: Verify permissions
    console.log('\n📋 Step 7: Verifying permissions...');
    const [permissions] = await connection.execute(`
      SELECT id, name, description 
      FROM permissions 
      WHERE category = 'Reports'
      ORDER BY id
    `);

    console.log(`  📊 Report permissions created: ${permissions.length}`);
    permissions.forEach(perm => {
      console.log(`    ✅ ${perm.id}: ${perm.name}`);
    });

    // Step 8: Set up user permissions
    console.log('\n📋 Step 8: Setting up user permissions...');
    
    const [users] = await connection.execute(`
      SELECT up.id, up.email, up.organizational_level, up.full_name
      FROM user_profiles up
      WHERE up.status = 'active'
    `);

    let permissionsAdded = 0;
    for (const user of users) {
      let reportScope = 'own';
      let canViewPerformance = false;
      let canViewFinancial = false;
      let canExport = true;
      let canSchedule = false;

      switch (user.organizational_level) {
        case 'general_manager':
          reportScope = 'all';
          canViewPerformance = true;
          canViewFinancial = true;
          canSchedule = true;
          break;
        case 'zonal_manager':
          reportScope = 'zone';
          canViewPerformance = true;
          canSchedule = true;
          break;
        case 'regional_manager':
          reportScope = 'region';
          canViewPerformance = true;
          break;
        case 'branch_manager':
          reportScope = 'branch';
          canViewPerformance = true;
          break;
        case 'team_leader':
          reportScope = 'team';
          break;
        case 'arsm':
          reportScope = 'team';
          break;
        case 'advisor':
          reportScope = 'own';
          break;
      }

      try {
        await connection.execute(`
          INSERT INTO report_permissions 
          (id, user_id, report_scope, can_view_activities, can_view_performance, 
           can_view_financial, can_export, can_schedule)
          VALUES (UUID(), ?, ?, TRUE, ?, ?, ?, ?)
          ON DUPLICATE KEY UPDATE
            report_scope = VALUES(report_scope),
            can_view_performance = VALUES(can_view_performance),
            can_view_financial = VALUES(can_view_financial),
            can_export = VALUES(can_export),
            can_schedule = VALUES(can_schedule)
        `, [user.id, reportScope, canViewPerformance, canViewFinancial, canExport, canSchedule]);
        
        permissionsAdded++;
        console.log(`  ✅ Set permissions for: ${user.email} (${reportScope})`);
      } catch (error) {
        console.log(`  ⚠️  Could not set permissions for ${user.email}: ${error.message}`);
      }
    }

    console.log(`\n  📊 Total user permissions configured: ${permissionsAdded}`);

    // Step 9: Create exports directory
    console.log('\n📋 Step 9: Creating exports directory...');
    const exportsDir = path.join(__dirname, '..', 'exports');
    if (!fs.existsSync(exportsDir)) {
      fs.mkdirSync(exportsDir, { recursive: true });
      console.log('  ✅ Created exports directory');
    } else {
      console.log('  ✅ Exports directory already exists');
    }

    // Final Summary
    console.log('\n' + '=' .repeat(60));
    console.log('🎉 REPORTS MODULE RESET COMPLETE!');
    console.log('=' .repeat(60));

    const [stats] = await connection.execute(`
      SELECT 
        (SELECT COUNT(*) FROM reports) as total_reports,
        (SELECT COUNT(*) FROM reports WHERE is_template = TRUE) as templates,
        (SELECT COUNT(*) FROM report_permissions) as user_permissions,
        (SELECT COUNT(*) FROM report_exports) as export_history,
        (SELECT COUNT(*) FROM permissions WHERE category = 'Reports') as report_permissions
    `);

    const summary = stats[0];
    console.log('\n📊 SUMMARY:');
    console.log(`  ✅ Report Templates: ${summary.templates}`);
    console.log(`  ✅ User Permissions: ${summary.user_permissions}`);
    console.log(`  ✅ Report Permissions: ${summary.report_permissions}`);
    console.log(`  ✅ Export History: ${summary.export_history}`);

    console.log('\n🚀 NEXT STEPS:');
    console.log('  1. Restart your server: node server.cjs');
    console.log('  2. Clear browser cache (Ctrl+Shift+R)');
    console.log('  3. Navigate to: http://localhost:5173/reports');
    console.log('  4. You should see the new Generate Report interface');
    console.log('  5. Select date range, report type, and click Generate');
    console.log('  6. Report will auto-download!');

    console.log('\n✨ The Reports Module is ready to use!');

  } catch (error) {
    console.error('\n❌ FATAL ERROR:', error);
    console.error('Error details:', error.message);
    console.error('Stack trace:', error.stack);
  } finally {
    if (connection) {
      await connection.end();
      console.log('\n🔌 Database connection closed');
    }
  }
}

// Run the reset
resetReportsModule();
