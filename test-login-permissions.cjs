const mysql = require('mysql2/promise');
require('dotenv').config();

async function testLoginPermissions() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'lolc'
  });

  console.log('Testing what permissions admin@lolc.com will get on login:\n');
  
  // Get user ID
  const [users] = await connection.execute(`
    SELECT id, email FROM user_profiles WHERE email = 'admin@lolc.com'
  `);
  
  if (users.length === 0) {
    console.log('❌ User not found');
    await connection.end();
    return;
  }
  
  const userId = users[0].id;
  console.log(`User ID: ${userId}\n`);
  
  // Simulate what the login endpoint does
  const [rolePermissionRows] = await connection.execute(`
    SELECT 
      r.id                AS role_id,
      r.name              AS role_name,
      r.description       AS role_description,
      r.level_id          AS role_level_id,
      rl.level_number     AS role_level,
      p.name              AS permission_name
    FROM user_roles ur
    JOIN roles r           ON r.id = ur.role_id
    LEFT JOIN role_levels rl ON r.level_id = rl.id
    LEFT JOIN role_permissions rp ON rp.role_id = r.id
    LEFT JOIN permissions p      ON p.id = rp.permission_id
    WHERE ur.user_id = ?
  `, [userId]);
  
  // Build roles and permissions like the login endpoint does
  const roleIdToRole = new Map();
  const permissionSet = new Set();
  
  for (const row of rolePermissionRows) {
    if (!roleIdToRole.has(row.role_id)) {
      roleIdToRole.set(row.role_id, {
        id: row.role_id,
        name: row.role_name,
        description: row.role_description,
        level_id: row.role_level_id,
        role_level: row.role_level
      });
    }
    if (row.permission_name) {
      permissionSet.add(row.permission_name);
    }
  }
  
  const roles = Array.from(roleIdToRole.values());
  const permissions = Array.from(permissionSet);
  
  console.log('📋 Roles:');
  console.table(roles);
  
  console.log('\n🔑 Permissions (showing attendance-related):');
  const attendancePerms = permissions.filter(p => 
    p.includes('attendance') || p.includes('has_attendance') || p.includes('see_attendance')
  );
  
  if (attendancePerms.length > 0) {
    console.log('✅ Attendance permissions found:');
    attendancePerms.forEach(p => console.log(`  - ${p}`));
  } else {
    console.log('❌ NO attendance permissions found!');
  }
  
  console.log(`\n📊 Total permissions: ${permissions.length}`);
  console.log('\nFirst 10 permissions:');
  permissions.slice(0, 10).forEach(p => console.log(`  - ${p}`));
  
  await connection.end();
  
  console.log('\n' + '='.repeat(60));
  console.log('ACTION REQUIRED:');
  console.log('1. Log out from the application');
  console.log('2. Log back in with: admin@lolc.com / admin123');
  console.log('3. The Attendance menu will appear in the sidebar');
  console.log('='.repeat(60));
}

testLoginPermissions();
