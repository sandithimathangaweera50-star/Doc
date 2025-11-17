const mysql = require('mysql2/promise');
require('dotenv').config();

async function assignAttendanceToUsers() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'lolc'
  });

  console.log('Assigning attendance permissions to users...\n');
  
  // 1. Find active users who aren't admins
  const [allUsers] = await connection.execute(`
    SELECT up.id, up.full_name, up.email, up.organizational_level
    FROM user_profiles up
    WHERE up.status = 'active'
    AND up.email NOT LIKE '%admin%'
    LIMIT 10
  `);
  
  console.log(`Found ${allUsers.length} active users\n`);
  
  // 2. Check which roles have has_attendance
  const [rolesWithPerm] = await connection.execute(`
    SELECT r.id, r.name
    FROM roles r
    JOIN role_permissions rp ON r.id = rp.role_id
    WHERE rp.permission_id = 'p065'
  `);
  
  console.log('Roles with has_attendance permission:');
  rolesWithPerm.forEach(r => console.log(`  - ${r.name} (${r.id})`));
  
  if (rolesWithPerm.length === 0) {
    console.log('\n❌ No roles have has_attendance permission!');
    console.log('Assigning to Advisor role (r008)...');
    
    await connection.execute(`
      INSERT IGNORE INTO role_permissions (id, role_id, permission_id)
      VALUES ('rp_adv_att', 'r008', 'p065')
    `);
    
    rolesWithPerm.push({ id: 'r008', name: 'Advisor' });
  }
  
  // 3. Assign users to a role with has_attendance
  const targetRole = rolesWithPerm[0]; // Use first role with permission
  
  console.log(`\n📝 Assigning users to ${targetRole.name} role...`);
  
  let assigned = 0;
  for (const user of allUsers) {
    // Check if user already has this role
    const [existing] = await connection.execute(`
      SELECT id FROM user_roles WHERE user_id = ? AND role_id = ?
    `, [user.id, targetRole.id]);
    
    if (existing.length === 0) {
      await connection.execute(`
        INSERT INTO user_roles (id, user_id, role_id)
        VALUES (CONCAT('ur_att_', ?), ?, ?)
      `, [user.id.substring(0, 8), user.id, targetRole.id]);
      
      console.log(`  ✓ ${user.full_name} → ${targetRole.name}`);
      assigned++;
    }
  }
  
  console.log(`\n✅ Assigned ${assigned} users to ${targetRole.name} role`);
  
  // 4. Verify
  const [usersWithPerm] = await connection.execute(`
    SELECT DISTINCT up.id, up.full_name
    FROM user_profiles up
    JOIN user_roles ur ON up.id = ur.user_id
    JOIN role_permissions rp ON ur.role_id = rp.role_id
    WHERE rp.permission_id = 'p065'
    AND up.status = 'active'
  `);
  
  console.log(`\n📊 Total users with has_attendance: ${usersWithPerm.length}`);
  usersWithPerm.forEach(u => console.log(`  - ${u.full_name}`));
  
  await connection.end();
  
  console.log('\n✨ Done! Now click "Update from Activities" to generate attendance from their activities!');
}

assignAttendanceToUsers().catch(console.error);
