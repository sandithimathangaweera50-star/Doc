require('dotenv').config({ path: '../.env' });
const mysql = require('mysql2/promise');

async function grantAdminSuperPermissions() {
  let connection;
  
  try {
    // Create database connection
    connection = await mysql.createConnection({
      host: process.env.DB_HOST,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME
    });

    console.log('🔧 Granting Super Admin permissions to admin user...');

    const adminUserId = '550e8400-e29b-41d4-a716-446655440000';
    const superAdminRoleId = 'r001';

    // 1. Assign Super Admin role to admin user
    console.log('Step 1: Assigning Super Admin role to admin user...');
    await connection.execute(
      `INSERT IGNORE INTO user_roles (id, user_id, role_id, assigned_by, assigned_at) 
       VALUES (?, ?, ?, ?, NOW())`,
      ['ur001', adminUserId, superAdminRoleId, adminUserId]
    );

    // 2. Get all permissions
    console.log('Step 2: Getting all available permissions...');
    const [allPermissions] = await connection.execute('SELECT id FROM permissions');
    console.log(`Found ${allPermissions.length} permissions`);

    // 3. Assign ALL permissions to Super Admin role
    console.log('Step 3: Assigning all permissions to Super Admin role...');
    for (let i = 0; i < allPermissions.length; i++) {
      const permission = allPermissions[i];
      const rolePermissionId = `rp${String(i + 1).padStart(3, '0')}`;
      
      await connection.execute(
        `INSERT IGNORE INTO role_permissions (id, role_id, permission_id, created_at) 
         VALUES (?, ?, ?, NOW())`,
        [rolePermissionId, superAdminRoleId, permission.id]
      );
    }

    // 4. Verify the setup
    console.log('Step 4: Verifying admin user permissions...');
    const [userRoles] = await connection.execute(`
      SELECT ur.*, r.name as role_name, rl.level_number 
      FROM user_roles ur 
      JOIN roles r ON ur.role_id = r.id 
      JOIN role_levels rl ON r.level_id = rl.id 
      WHERE ur.user_id = ?
    `, [adminUserId]);

    const [rolePermissions] = await connection.execute(`
      SELECT COUNT(*) as permission_count 
      FROM role_permissions rp 
      WHERE rp.role_id = ?
    `, [superAdminRoleId]);

    console.log('✅ Verification Results:');
    console.log('Admin user roles:', userRoles);
    console.log('Super Admin role permissions:', rolePermissions[0].permission_count);
    console.log('🎉 Admin user now has INFINITE level access with ALL permissions!');

  } catch (error) {
    console.error('❌ Error granting admin permissions:', error.message);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

grantAdminSuperPermissions();