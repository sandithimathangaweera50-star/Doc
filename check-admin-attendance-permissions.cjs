const mysql = require('mysql2/promise');
require('dotenv').config();

async function checkAdminAttendancePermissions() {
  let connection;

  try {
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT) || 3306,
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'lolc'
    });

    console.log('🔍 Checking Super Admin attendance permissions...');

    // Get total permissions count
    const [totalPerms] = await connection.execute('SELECT COUNT(*) as total FROM permissions');
    console.log(`📊 Total permissions in system: ${totalPerms[0].total}`);

    // Get attendance permissions count
    const [attendancePerms] = await connection.execute("SELECT COUNT(*) as total FROM permissions WHERE category = 'Attendance'");
    console.log(`📅 Attendance permissions: ${attendancePerms[0].total}`);

    // Get Super Admin role ID
    const [superAdminRole] = await connection.execute("SELECT id FROM roles WHERE name = 'Super Admin'");
    if (superAdminRole.length === 0) {
      console.error('❌ Super Admin role not found!');
      return;
    }

    const superAdminRoleId = superAdminRole[0].id;

    // Get Super Admin total permissions
    const [adminTotalPerms] = await connection.execute(
      'SELECT COUNT(*) as total FROM role_permissions WHERE role_id = ?',
      [superAdminRoleId]
    );
    console.log(`👑 Super Admin total permissions: ${adminTotalPerms[0].total}`);

    // Get Super Admin attendance permissions
    const [adminAttendancePerms] = await connection.execute(`
      SELECT COUNT(*) as total 
      FROM role_permissions rp 
      JOIN permissions p ON rp.permission_id = p.id 
      WHERE rp.role_id = ? AND p.category = 'Attendance'
    `, [superAdminRoleId]);
    console.log(`📅 Super Admin attendance permissions: ${adminAttendancePerms[0].total}`);

    // List all attendance permissions
    const [allAttendancePerms] = await connection.execute("SELECT id, name, description FROM permissions WHERE category = 'Attendance' ORDER BY id");
    console.log('\n📋 All Attendance Permissions:');
    allAttendancePerms.forEach(perm => {
      console.log(`  ${perm.id}: ${perm.name} - ${perm.description}`);
    });

    // Check which attendance permissions Super Admin is missing
    const [missingPerms] = await connection.execute(`
      SELECT p.id, p.name, p.description
      FROM permissions p
      LEFT JOIN role_permissions rp ON p.id = rp.permission_id AND rp.role_id = ?
      WHERE p.category = 'Attendance' AND rp.permission_id IS NULL
      ORDER BY p.id
    `, [superAdminRoleId]);

    if (missingPerms.length > 0) {
      console.log('\n❌ Missing attendance permissions for Super Admin:');
      missingPerms.forEach(perm => {
        console.log(`  ${perm.id}: ${perm.name} - ${perm.description}`);
      });

      console.log('\n🔧 Adding missing permissions...');
      for (const perm of missingPerms) {
        await connection.execute(
          'INSERT INTO role_permissions (role_id, permission_id) VALUES (?, ?)',
          [superAdminRoleId, perm.id]
        );
        console.log(`  ✅ Added ${perm.id}: ${perm.name}`);
      }
    } else {
      console.log('\n✅ All attendance permissions are already assigned to Super Admin');
    }

    // Final count
    const [finalCount] = await connection.execute(`
      SELECT COUNT(*) as total 
      FROM role_permissions rp 
      JOIN permissions p ON rp.permission_id = p.id 
      WHERE rp.role_id = ? AND p.category = 'Attendance'
    `, [superAdminRoleId]);
    console.log(`\n🎉 Final count: Super Admin has ${finalCount[0].total} attendance permissions`);

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

checkAdminAttendancePermissions();
