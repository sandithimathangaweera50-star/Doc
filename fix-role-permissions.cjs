const mysql = require('mysql2/promise');
require('dotenv').config();

async function fixRolePermissions() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'lolc'
  });

  console.log('Checking and fixing role permissions...\n');
  
  // 1. Check current roles
  const [roles] = await connection.execute(`
    SELECT id, name FROM roles ORDER BY id
  `);
  
  console.log('All roles in database:');
  console.table(roles);
  
  // 2. Delete all attendance permission assignments
  await connection.execute(`
    DELETE FROM role_permissions 
    WHERE permission_id IN ('p065', 'p066')
  `);
  console.log('\n✓ Cleared old attendance permission assignments');
  
  // 3. Find the correct role IDs for each role type
  const [advisorRole] = await connection.execute(`SELECT id FROM roles WHERE name LIKE '%Advisor%' LIMIT 1`);
  const [arsmRole] = await connection.execute(`SELECT id FROM roles WHERE name LIKE '%ARSM%' LIMIT 1`);
  const [teamLeaderRole] = await connection.execute(`SELECT id FROM roles WHERE name LIKE '%Leader%' OR name LIKE '%Team%' LIMIT 1`);
  const [branchRole] = await connection.execute(`SELECT id FROM roles WHERE name LIKE '%Branch%' LIMIT 1`);
  const [regionalRole] = await connection.execute(`SELECT id FROM roles WHERE name LIKE '%Regional%' LIMIT 1`);
  const [zonalRole] = await connection.execute(`SELECT id FROM roles WHERE name LIKE '%Zonal%' LIMIT 1`);
  const [gmRole] = await connection.execute(`SELECT id FROM roles WHERE name LIKE '%General%' LIMIT 1`);
  const [superAdminRole] = await connection.execute(`SELECT id FROM roles WHERE name LIKE '%Super%' LIMIT 1`);
  
  console.log('\nFound roles:');
  const foundRoles = {
    'Advisor (has_attendance)': advisorRole[0]?.id,
    'ARSM (has_attendance)': arsmRole[0]?.id,
    'Team Leader (has_attendance)': teamLeaderRole[0]?.id,
    'Branch Manager (see_attendance)': branchRole[0]?.id,
    'Regional Manager (see_attendance)': regionalRole[0]?.id,
    'Zonal Manager (see_attendance)': zonalRole[0]?.id,
    'General Manager (see_attendance)': gmRole[0]?.id,
    'Super Admin (see_attendance)': superAdminRole[0]?.id
  };
  console.table(foundRoles);
  
  // 4. Assign has_attendance to field staff roles
  let rpId = 200;
  if (advisorRole[0]) {
    await connection.execute(`
      INSERT IGNORE INTO role_permissions (id, role_id, permission_id)
      VALUES (?, ?, 'p065')
    `, [`rp${rpId++}`, advisorRole[0].id]);
    console.log(`✓ Assigned has_attendance to Advisor`);
  }
  
  if (arsmRole[0]) {
    await connection.execute(`
      INSERT IGNORE INTO role_permissions (id, role_id, permission_id)
      VALUES (?, ?, 'p065')
    `, [`rp${rpId++}`, arsmRole[0].id]);
    console.log(`✓ Assigned has_attendance to ARSM`);
  }
  
  if (teamLeaderRole[0]) {
    await connection.execute(`
      INSERT IGNORE INTO role_permissions (id, role_id, permission_id)
      VALUES (?, ?, 'p065')
    `, [`rp${rpId++}`, teamLeaderRole[0].id]);
    console.log(`✓ Assigned has_attendance to Team Leader`);
  }
  
  // 5. Assign see_attendance to management roles
  if (branchRole[0]) {
    await connection.execute(`
      INSERT IGNORE INTO role_permissions (id, role_id, permission_id)
      VALUES (?, ?, 'p066')
    `, [`rp${rpId++}`, branchRole[0].id]);
    console.log(`✓ Assigned see_attendance to Branch Manager`);
  }
  
  if (regionalRole[0]) {
    await connection.execute(`
      INSERT IGNORE INTO role_permissions (id, role_id, permission_id)
      VALUES (?, ?, 'p066')
    `, [`rp${rpId++}`, regionalRole[0].id]);
    console.log(`✓ Assigned see_attendance to Regional Manager`);
  }
  
  if (zonalRole[0]) {
    await connection.execute(`
      INSERT IGNORE INTO role_permissions (id, role_id, permission_id)
      VALUES (?, ?, 'p066')
    `, [`rp${rpId++}`, zonalRole[0].id]);
    console.log(`✓ Assigned see_attendance to Zonal Manager`);
  }
  
  if (gmRole[0]) {
    await connection.execute(`
      INSERT IGNORE INTO role_permissions (id, role_id, permission_id)
      VALUES (?, ?, 'p066')
    `, [`rp${rpId++}`, gmRole[0].id]);
    console.log(`✓ Assigned see_attendance to General Manager`);
  }
  
  if (superAdminRole[0]) {
    await connection.execute(`
      INSERT IGNORE INTO role_permissions (id, role_id, permission_id)
      VALUES (?, ?, 'p066')
    `, [`rp${rpId++}`, superAdminRole[0].id]);
    console.log(`✓ Assigned see_attendance to Super Admin`);
  }
  
  // 6. Verify assignments
  const [verification] = await connection.execute(`
    SELECT r.name as role_name, p.name as permission_name
    FROM role_permissions rp
    JOIN roles r ON rp.role_id = r.id
    JOIN permissions p ON rp.permission_id = p.id
    WHERE p.id IN ('p065', 'p066')
    ORDER BY p.id, r.name
  `);
  
  console.log('\n✅ Final attendance permission assignments:');
  console.table(verification);
  
  await connection.end();
  
  console.log('\n🎉 Role permissions fixed! Log out and log back in to refresh permissions.');
}

fixRolePermissions().catch(console.error);
