const mysql = require('mysql2/promise');
require('dotenv').config();

async function testUserPermissions() {
  let connection;

  try {
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT) || 3306,
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'lolc'
    });

    console.log('🔍 Testing user permissions for admin@lolc.com...');

    // Get user info
    const [users] = await connection.execute("SELECT id, email FROM user_profiles WHERE email = 'admin@lolc.com'");
    if (users.length === 0) {
      console.error('❌ User admin@lolc.com not found!');
      return;
    }

    const userId = users[0].id;
    console.log(`👤 User ID: ${userId}`);

    // Get user roles
    const [userRoles] = await connection.execute(`
      SELECT r.id, r.name, r.description 
      FROM user_roles ur 
      JOIN roles r ON ur.role_id = r.id 
      WHERE ur.user_id = ?
    `, [userId]);

    console.log('\n👑 User Roles:');
    userRoles.forEach(role => {
      console.log(`  ${role.id}: ${role.name} - ${role.description}`);
    });

    // Get user permissions via roles
    const [userPermissions] = await connection.execute(`
      SELECT DISTINCT p.id, p.name, p.category, p.description
      FROM user_roles ur
      JOIN role_permissions rp ON ur.role_id = rp.role_id
      JOIN permissions p ON rp.permission_id = p.id
      WHERE ur.user_id = ?
      ORDER BY p.category, p.name
    `, [userId]);

    console.log(`\n🔐 Total Permissions: ${userPermissions.length}`);

    // Check specific permissions
    const reportsPermissions = userPermissions.filter(p => p.category === 'Reports');
    const attendancePermissions = userPermissions.filter(p => p.category === 'Attendance');

    console.log(`\n📊 Reports Permissions: ${reportsPermissions.length}`);
    reportsPermissions.forEach(perm => {
      console.log(`  ✅ ${perm.name}`);
    });

    console.log(`\n📅 Attendance Permissions: ${attendancePermissions.length}`);
    attendancePermissions.forEach(perm => {
      console.log(`  ✅ ${perm.name}`);
    });

    // Check specific permissions needed for navigation
    const requiredPermissions = ['reports.view_own', 'attendance.view_own'];
    console.log('\n🎯 Required Navigation Permissions:');
    
    for (const requiredPerm of requiredPermissions) {
      const hasPermission = userPermissions.some(p => p.name === requiredPerm);
      console.log(`  ${hasPermission ? '✅' : '❌'} ${requiredPerm}`);
    }

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

testUserPermissions();
