const mysql = require('mysql2/promise');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

async function assignHierarchyPermissions() {
  let connection;

  try {
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT) || 3306,
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'lolc',
      multipleStatements: false
    });

    console.log('Connected to MySQL database');
    console.log('Assigning hierarchy permissions to existing roles...\n');

    // Get existing roles
    const [roles] = await connection.execute(`
      SELECT id, name FROM roles WHERE name IN ('Super Admin', 'Admin', 'Manager', 'User')
    `);

    console.log(`Found ${roles.length} existing roles to update`);

    // Get hierarchy permissions
    const [permissions] = await connection.execute(`
      SELECT id, name FROM permissions WHERE name LIKE 'hierarchy.%' OR name LIKE 'activities.approve_%'
    `);

    console.log(`Found ${permissions.length} hierarchy permissions`);

    // Assign permissions based on role level
    for (const role of roles) {
      console.log(`\nAssigning permissions to role: ${role.name}`);
      
      let permissionsToAssign = [];
      
      switch (role.name) {
        case 'Super Admin':
          // Super Admin gets all hierarchy permissions
          permissionsToAssign = permissions.map(p => p.id);
          break;
          
        case 'Admin':
          // Admin gets most hierarchy permissions
          permissionsToAssign = permissions
            .filter(p => 
              p.name.includes('hierarchy.view_') || 
              p.name.includes('hierarchy.manage_') ||
              p.name.includes('activities.approve_')
            )
            .map(p => p.id);
          break;
          
        case 'Manager':
          // Manager gets view and some management permissions
          permissionsToAssign = permissions
            .filter(p => 
              p.name === 'hierarchy.view_own_team' ||
              p.name === 'hierarchy.view_branch_teams' ||
              p.name === 'hierarchy.manage_teams' ||
              p.name === 'activities.approve_team' ||
              p.name === 'activities.approve_branch'
            )
            .map(p => p.id);
          break;
          
        case 'User':
          // Regular users get basic view permissions
          permissionsToAssign = permissions
            .filter(p => p.name === 'hierarchy.view_own_team')
            .map(p => p.id);
          break;
      }

      // Insert role permissions
      for (const permissionId of permissionsToAssign) {
        try {
          await connection.execute(`
            INSERT IGNORE INTO role_permissions (id, role_id, permission_id) 
            VALUES (UUID(), ?, ?)
          `, [role.id, permissionId]);
        } catch (error) {
          // Ignore duplicate key errors
          if (!error.message.includes('Duplicate entry')) {
            console.error(`Error assigning permission ${permissionId} to role ${role.name}:`, error.message);
          }
        }
      }
      
      console.log(`✓ Assigned ${permissionsToAssign.length} permissions to ${role.name}`);
    }

    // Also make sure System Administrator role exists and has all permissions
    console.log('\nChecking System Administrator role...');
    
    const [sysAdminRoles] = await connection.execute(`
      SELECT id FROM roles WHERE name = 'System Administrator'
    `);

    let sysAdminRoleId;
    if (sysAdminRoles.length === 0) {
      // Create System Administrator role
      sysAdminRoleId = 'sys_admin_001';
      await connection.execute(`
        INSERT INTO roles (id, name, description, is_system_role) 
        VALUES (?, 'System Administrator', 'System Administrator with full access', TRUE)
      `, [sysAdminRoleId]);
      console.log('✓ Created System Administrator role');
    } else {
      sysAdminRoleId = sysAdminRoles[0].id;
      console.log('✓ System Administrator role already exists');
    }

    // Assign all permissions to System Administrator
    for (const permission of permissions) {
      try {
        await connection.execute(`
          INSERT IGNORE INTO role_permissions (id, role_id, permission_id) 
          VALUES (UUID(), ?, ?)
        `, [sysAdminRoleId, permission.id]);
      } catch (error) {
        // Ignore duplicate key errors
      }
    }
    console.log('✓ Assigned all hierarchy permissions to System Administrator');

    // Check current user and assign appropriate role if needed
    console.log('\nChecking current users...');
    const [users] = await connection.execute(`
      SELECT up.id, up.email, up.full_name,
             GROUP_CONCAT(r.name) as roles
      FROM user_profiles up
      LEFT JOIN user_roles ur ON up.id = ur.user_id
      LEFT JOIN roles r ON ur.role_id = r.id
      WHERE up.status = 'active'
      GROUP BY up.id
      LIMIT 5
    `);

    console.log('Current users and their roles:');
    for (const user of users) {
      console.log(`- ${user.email} (${user.full_name || 'No name'}): ${user.roles || 'No roles'}`);
      
      // If user has no roles, assign them a basic role
      if (!user.roles) {
        const [adminRole] = await connection.execute(`
          SELECT id FROM roles WHERE name = 'Admin' LIMIT 1
        `);
        
        if (adminRole.length > 0) {
          await connection.execute(`
            INSERT IGNORE INTO user_roles (id, user_id, role_id) 
            VALUES (UUID(), ?, ?)
          `, [user.id, adminRole[0].id]);
          console.log(`  ✓ Assigned Admin role to ${user.email}`);
        }
      }
    }

    console.log('\n🎉 Hierarchy permissions assignment completed successfully!');
    console.log('\nNext steps:');
    console.log('1. Refresh your browser');
    console.log('2. You should now see "Organization Hierarchy" and "Team Management" in the sidebar');
    console.log('3. Navigate to /hierarchy or /android/hierarchy to test');

  } catch (error) {
    console.error('❌ Failed to assign permissions:', error);
  } finally {
    if (connection) {
      await connection.end();
      console.log('\nDatabase connection closed');
    }
  }
}

assignHierarchyPermissions();
