/**
 * Assign Report Permissions to System Administrator
 * This script grants all report-related permissions to the system administrator role
 */

require('dotenv').config();
const mysql = require('mysql2/promise');
const { v4: uuidv4 } = require('uuid');

async function assignReportPermissions() {
  let connection;
  
  try {
    // Create database connection
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT) || 3306,
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'lolc'
    });

    console.log('🔧 Assigning report permissions to System Administrator...\n');

    // Find System Administrator role (usually Super Admin)
    const [roles] = await connection.execute(`
      SELECT id, name FROM roles 
      WHERE name IN ('Super Admin', 'System Administrator', 'Admin')
      ORDER BY FIELD(name, 'Super Admin', 'System Administrator', 'Admin')
      LIMIT 1
    `);

    if (roles.length === 0) {
      console.error('❌ No administrator role found!');
      console.log('Please create a Super Admin role first.');
      return;
    }

    const adminRole = roles[0];
    console.log(`✓ Found administrator role: ${adminRole.name} (${adminRole.id})\n`);

    // Get all report permissions
    const [reportPermissions] = await connection.execute(`
      SELECT id, name, description 
      FROM permissions 
      WHERE category = 'reports'
      ORDER BY name
    `);

    console.log(`✓ Found ${reportPermissions.length} report permissions\n`);

    if (reportPermissions.length === 0) {
      console.error('❌ No report permissions found!');
      console.log('Please run the report migration first: node database/migrations/020_add_reports_system.sql');
      return;
    }

    // Assign each permission to admin role
    let assignedCount = 0;
    let skippedCount = 0;

    for (const permission of reportPermissions) {
      try {
        // Check if permission is already assigned
        const [existing] = await connection.execute(`
          SELECT id FROM role_permissions 
          WHERE role_id = ? AND permission_id = ?
        `, [adminRole.id, permission.id]);

        if (existing.length > 0) {
          console.log(`  ⊙ ${permission.name} - Already assigned`);
          skippedCount++;
          continue;
        }

        // Assign permission to role
        const rolePermissionId = uuidv4();
        await connection.execute(`
          INSERT INTO role_permissions (id, role_id, permission_id, created_at)
          VALUES (?, ?, ?, NOW())
        `, [rolePermissionId, adminRole.id, permission.id]);

        console.log(`  ✓ ${permission.name} - Assigned`);
        assignedCount++;

      } catch (error) {
        console.error(`  ✗ ${permission.name} - Error: ${error.message}`);
      }
    }

    console.log('\n' + '='.repeat(60));
    console.log('📊 Summary:');
    console.log(`  Total permissions: ${reportPermissions.length}`);
    console.log(`  Newly assigned: ${assignedCount}`);
    console.log(`  Already assigned: ${skippedCount}`);
    console.log('='.repeat(60));

    // Verify the assignments
    console.log('\n🔍 Verification:');
    const [verification] = await connection.execute(`
      SELECT COUNT(*) as count
      FROM role_permissions rp
      JOIN permissions p ON rp.permission_id = p.id
      WHERE rp.role_id = ? AND p.category = 'reports'
    `, [adminRole.id]);

    console.log(`  ${adminRole.name} now has ${verification[0].count} report permissions\n`);

    // List all assigned report permissions
    console.log('📋 Assigned Report Permissions:');
    const [assignedPermissions] = await connection.execute(`
      SELECT p.name, p.description
      FROM role_permissions rp
      JOIN permissions p ON rp.permission_id = p.id
      WHERE rp.role_id = ? AND p.category = 'reports'
      ORDER BY p.name
    `, [adminRole.id]);

    assignedPermissions.forEach(perm => {
      console.log(`  • ${perm.name}`);
      console.log(`    ${perm.description}`);
    });

    console.log('\n✅ Report permissions successfully assigned to System Administrator!');
    console.log('\nAdministrators can now:');
    console.log('  • Generate reports for all organizational levels');
    console.log('  • Export reports as PDF and Excel');
    console.log('  • Create and manage report templates');
    console.log('  • Schedule automated reports');
    console.log('  • Share reports with other users');
    console.log('  • Delete any reports in the system');

  } catch (error) {
    console.error('\n❌ Error assigning report permissions:', error);
    console.error('Error details:', error.message);
  } finally {
    if (connection) {
      await connection.end();
      console.log('\n🔌 Database connection closed');
    }
  }
}

// Run the script
assignReportPermissions();
