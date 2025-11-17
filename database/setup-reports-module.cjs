const mysql = require('mysql2/promise');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

async function setupReportsModule() {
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

    console.log('Connected to MySQL database');
    console.log('Setting up Reports Module...\n');

    // Run the reports migration
    const migrationPath = path.join(__dirname, 'migrations', '013_reports_module.sql');
    const fs = require('fs');
    const migrationSQL = fs.readFileSync(migrationPath, 'utf8');

    console.log('Executing reports module migration...');
    await connection.query(migrationSQL);
    console.log('✓ Reports module migration completed');

    // Set up default report permissions for existing users
    console.log('\nSetting up default report permissions...');
    
    // Get all users with their organizational levels
    const [users] = await connection.execute(`
      SELECT up.id, up.email, up.organizational_level, up.full_name,
             r.name as role_name
      FROM user_profiles up
      LEFT JOIN user_roles ur ON up.id = ur.user_id
      LEFT JOIN roles r ON ur.role_id = r.id
      WHERE up.status = 'active'
    `);

    let permissionsAdded = 0;
    for (const user of users) {
      let reportScope = 'own';
      let canViewPerformance = false;
      let canViewFinancial = false;
      let canExport = true;
      let canSchedule = false;

      // Set permissions based on organizational level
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
          canExport = true;
          break;
        case 'advisor':
          reportScope = 'own';
          break;
      }

      // Insert report permissions
      try {
        await connection.execute(`
          INSERT IGNORE INTO report_permissions 
          (id, user_id, report_scope, can_view_activities, can_view_performance, 
           can_view_financial, can_export, can_schedule)
          VALUES (UUID(), ?, ?, TRUE, ?, ?, ?, ?)
        `, [user.id, reportScope, canViewPerformance, canViewFinancial, canExport, canSchedule]);
        
        permissionsAdded++;
      } catch (error) {
        console.log(`  - Could not set permissions for ${user.email}: ${error.message}`);
      }
    }

    console.log(`✓ Set report permissions for ${permissionsAdded} users`);

    // Create sample report data for testing
    console.log('\nCreating sample report exports...');
    
    const sampleExports = [
      {
        id: 'export_001',
        report_id: 'rpt_template_001',
        export_type: 'pdf',
        file_name: 'daily_activity_summary_2025_11_13.pdf',
        exported_by: 'admin'
      },
      {
        id: 'export_002', 
        report_id: 'rpt_template_002',
        export_type: 'excel',
        file_name: 'weekly_team_performance_2025_w46.xlsx',
        exported_by: 'admin'
      }
    ];

    // Get admin user ID
    const [adminUser] = await connection.execute(`
      SELECT id FROM user_profiles WHERE email = 'admin@lolc.com' LIMIT 1
    `);

    if (adminUser.length > 0) {
      const adminId = adminUser[0].id;
      
      for (const exportData of sampleExports) {
        await connection.execute(`
          INSERT IGNORE INTO report_exports 
          (id, report_id, export_type, file_name, exported_by, export_status)
          VALUES (?, ?, ?, ?, ?, 'completed')
        `, [exportData.id, exportData.report_id, exportData.export_type, exportData.file_name, adminId]);
      }
      
      console.log('✓ Created sample report exports');
    }

    // Verify the setup
    console.log('\n📊 Reports Module Setup Summary:');
    
    const [reportStats] = await connection.execute(`
      SELECT 
        (SELECT COUNT(*) FROM reports) as total_reports,
        (SELECT COUNT(*) FROM reports WHERE is_template = TRUE) as templates,
        (SELECT COUNT(*) FROM report_permissions) as user_permissions,
        (SELECT COUNT(*) FROM report_exports) as export_history,
        (SELECT COUNT(*) FROM permissions WHERE category = 'Reports') as report_permissions
    `);

    const stats = reportStats[0];
    console.log(`  - Total Reports: ${stats.total_reports}`);
    console.log(`  - Report Templates: ${stats.templates}`);
    console.log(`  - User Permissions: ${stats.user_permissions}`);
    console.log(`  - Export History: ${stats.export_history}`);
    console.log(`  - Report Permissions: ${stats.report_permissions}`);

    // Show available report templates
    console.log('\n📋 Available Report Templates:');
    const [templates] = await connection.execute(`
      SELECT name, description, report_type 
      FROM reports 
      WHERE is_template = TRUE
      ORDER BY name
    `);

    templates.forEach((template, index) => {
      console.log(`  ${index + 1}. ${template.name}`);
      console.log(`     Type: ${template.report_type}`);
      console.log(`     Description: ${template.description}`);
      console.log('');
    });

    console.log('🎉 Reports Module setup completed successfully!');
    console.log('\n🚀 Next Steps:');
    console.log('1. Restart your server to load new API endpoints');
    console.log('2. Navigate to /reports to access the reports module');
    console.log('3. Test report generation and export functionality');
    console.log('4. Configure scheduled reports if needed');

  } catch (error) {
    console.error('❌ Failed to setup reports module:', error);
  } finally {
    if (connection) {
      await connection.end();
      console.log('\nDatabase connection closed');
    }
  }
}

setupReportsModule();
