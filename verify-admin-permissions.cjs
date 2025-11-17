const mysql = require('mysql2/promise');
require('dotenv').config();

async function verifyPermissions() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'lolc'
  });

  console.log('Checking Super Admin (r001) permissions:\n');
  
  const [permissions] = await connection.execute(`
    SELECT p.id, p.name, p.description
    FROM role_permissions rp
    JOIN permissions p ON rp.permission_id = p.id
    WHERE rp.role_id = 'r001'
    AND p.id IN ('p065', 'p066')
  `);
  
  console.table(permissions);
  
  if (permissions.length === 0) {
    console.log('\n❌ Super Admin does NOT have attendance permissions!');
    console.log('Assigning see_attendance to Super Admin...');
    
    await connection.execute(`
      INSERT IGNORE INTO role_permissions (id, role_id, permission_id)
      VALUES ('rp207', 'r001', 'p066')
    `);
    
    console.log('✅ Added see_attendance to Super Admin');
  } else {
    console.log('\n✅ Super Admin has attendance permissions');
  }
  
  // Check what permissions the logged-in admin user has
  const [adminUser] = await connection.execute(`
    SELECT id, email FROM user_profiles WHERE email = 'admin@lolc.com'
  `);
  
  if (adminUser.length > 0) {
    console.log(`\n\nChecking user: ${adminUser[0].email}`);
    
    const [userPerms] = await connection.execute(`
      SELECT DISTINCT p.name
      FROM user_roles ur
      JOIN role_permissions rp ON ur.role_id = rp.role_id
      JOIN permissions p ON rp.permission_id = p.id
      WHERE ur.user_id = ?
      AND p.id IN ('p065', 'p066')
    `, [adminUser[0].id]);
    
    console.table(userPerms);
  }
  
  await connection.end();
}

verifyPermissions();
