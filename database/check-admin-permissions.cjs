const mysql = require('mysql2/promise');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

async function checkAdminPermissions() {
  let connection;

  try {
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT) || 3306,
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'lolc'
    });

    console.log('🔍 Checking Super Admin permissions...\n');

    // Check total permissions
    const [totalPerms] = await connection.execute('SELECT COUNT(*) as total FROM permissions');
    console.log('📊 Total permissions in system:', totalPerms[0].total);

    // Check report permissions
    const [reportPerms] = await connection.execute(`SELECT COUNT(*) as total FROM permissions WHERE category = 'Reports'`);
    console.log('📋 Report permissions:', reportPerms[0].total);

    // Check Super Admin role permissions
    const [adminPerms] = await connection.execute(`
      SELECT COUNT(*) as total 
      FROM role_permissions rp 
      JOIN roles r ON rp.role_id = r.id 
      WHERE r.name = 'Super Admin'
    `);
    console.log('👑 Super Admin total permissions:', adminPerms[0].total);

    // Check Super Admin report permissions
    const [adminReportPerms] = await connection.execute(`
      SELECT COUNT(*) as total 
      FROM role_permissions rp 
      JOIN roles r ON rp.role_id = r.id 
      JOIN permissions p ON rp.permission_id = p.id
      WHERE r.name = 'Super Admin' AND p.category = 'Reports'
    `);
    console.log('📈 Super Admin report permissions:', adminReportPerms[0].total);

    // List all report permissions
    const [allReportPerms] = await connection.execute(`
      SELECT id, name, description FROM permissions WHERE category = 'Reports' ORDER BY id
    `);
    
    console.log('\n📋 All Report Permissions:');
    allReportPerms.forEach(perm => {
      console.log(`  ${perm.id}: ${perm.name} - ${perm.description}`);
    });

    // Check missing report permissions for Super Admin
    const [missingPerms] = await connection.execute(`
      SELECT p.id, p.name, p.description
      FROM permissions p
      WHERE p.category = 'Reports' 
      AND p.id NOT IN (
        SELECT rp.permission_id 
        FROM role_permissions rp 
        JOIN roles r ON rp.role_id = r.id 
        WHERE r.name = 'Super Admin'
      )
      ORDER BY p.id
    `);

    if (missingPerms.length > 0) {
      console.log('\n❌ Missing report permissions for Super Admin:');
      missingPerms.forEach(perm => {
        console.log(`  ${perm.id}: ${perm.name} - ${perm.description}`);
      });
      
      console.log('\n🔧 Fixing missing permissions...');
      
      // Get Super Admin role ID
      const [superAdminRole] = await connection.execute(`SELECT id FROM roles WHERE name = 'Super Admin'`);
      if (superAdminRole.length > 0) {
        const roleId = superAdminRole[0].id;
        
        for (const perm of missingPerms) {
          const rpId = `rp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
          await connection.execute(`
            INSERT IGNORE INTO role_permissions (id, role_id, permission_id) 
            VALUES (?, ?, ?)
          `, [rpId, roleId, perm.id]);
          console.log(`  ✅ Added ${perm.id} to Super Admin`);
        }
        
        console.log('\n✅ All missing permissions have been added to Super Admin');
      }
    } else {
      console.log('\n✅ All report permissions are already assigned to Super Admin');
    }

    // Final verification
    const [finalCount] = await connection.execute(`
      SELECT COUNT(*) as total 
      FROM role_permissions rp 
      JOIN roles r ON rp.role_id = r.id 
      JOIN permissions p ON rp.permission_id = p.id
      WHERE r.name = 'Super Admin' AND p.category = 'Reports'
    `);
    
    console.log(`\n🎉 Final count: Super Admin has ${finalCount[0].total} report permissions`);

  } catch (error) {
    console.error('❌ Error checking permissions:', error);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

checkAdminPermissions();
