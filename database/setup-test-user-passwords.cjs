const mysql = require('mysql2/promise');
const bcrypt = require('bcrypt');
require('dotenv').config();

async function setupTestUserPasswords() {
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
    console.log('Setting up test user passwords...\n');

    // Hash the password 'password123' for test users
    const testPassword = 'password123';
    const hashedPassword = await bcrypt.hash(testPassword, 10);
    console.log('✓ Generated password hash for test users');

    // Update all test users with the same password
    const testUserEmails = [
      'sarah.johnson@lolc.com',
      'michael.chen@lolc.com',
      'emily.rodriguez@lolc.com',
      'david.kim@lolc.com',
      'lisa.wang@lolc.com',
      'james.wilson@lolc.com',
      'maria.garcia@lolc.com',
      'robert.taylor@lolc.com',
      'jennifer.lee@lolc.com',
      'alex.thompson@lolc.com',
      'rachel.brown@lolc.com',
      'kevin.davis@lolc.com',
      'amanda.miller@lolc.com',
      'daniel.martinez@lolc.com',
      'sophie.anderson@lolc.com',
      'chris.johnson@lolc.com',
      'nicole.white@lolc.com',
      'mark.wilson@lolc.com',
      'jessica.clark@lolc.com',
      'tom.harris@lolc.com',
      'emma.lewis@lolc.com',
      'ryan.moore@lolc.com',
      'olivia.taylor@lolc.com',
      'nathan.young@lolc.com',
      'grace.king@lolc.com',
      'lucas.scott@lolc.com',
      'chloe.green@lolc.com',
      'ethan.adams@lolc.com',
      'zoe.baker@lolc.com',
      'mason.hill@lolc.com',
      'lily.carter@lolc.com',
      'jacob.mitchell@lolc.com',
      'ava.roberts@lolc.com'
    ];

    let updatedCount = 0;
    for (const email of testUserEmails) {
      const result = await connection.execute(`
        UPDATE user_profiles SET password_hash = ? WHERE email = ?
      `, [hashedPassword, email]);
      
      if (result[0].affectedRows > 0) {
        updatedCount++;
      }
    }

    console.log(`✓ Updated passwords for ${updatedCount} test users`);

    // Also ensure admin user has proper password
    const adminResult = await connection.execute(`
      UPDATE user_profiles SET password_hash = ? WHERE email = 'admin@lolc.com'
    `, [await bcrypt.hash('admin123', 10)]);

    if (adminResult[0].affectedRows > 0) {
      console.log('✓ Updated admin user password');
    }

    // Assign roles to test users if they don't have any
    console.log('\nAssigning roles to test users...');

    const roleAssignments = [
      { email: 'sarah.johnson@lolc.com', role: 'Super Admin' },
      { email: 'michael.chen@lolc.com', role: 'Admin' },
      { email: 'emily.rodriguez@lolc.com', role: 'Admin' },
      { email: 'david.kim@lolc.com', role: 'Manager' },
      { email: 'lisa.wang@lolc.com', role: 'Manager' },
      { email: 'james.wilson@lolc.com', role: 'Manager' },
      { email: 'maria.garcia@lolc.com', role: 'Manager' },
      { email: 'robert.taylor@lolc.com', role: 'Manager' },
      { email: 'alex.thompson@lolc.com', role: 'Manager' },
      { email: 'rachel.brown@lolc.com', role: 'Manager' }
    ];

    for (const assignment of roleAssignments) {
      // Check if user already has a role
      const [existingRole] = await connection.execute(`
        SELECT ur.id FROM user_roles ur
        JOIN user_profiles up ON ur.user_id = up.id
        WHERE up.email = ?
      `, [assignment.email]);

      if (existingRole.length === 0) {
        // Get user ID and role ID
        const [user] = await connection.execute(`
          SELECT id FROM user_profiles WHERE email = ?
        `, [assignment.email]);

        const [role] = await connection.execute(`
          SELECT id FROM roles WHERE name = ?
        `, [assignment.role]);

        if (user.length > 0 && role.length > 0) {
          await connection.execute(`
            INSERT INTO user_roles (id, user_id, role_id) VALUES (UUID(), ?, ?)
          `, [user[0].id, role[0].id]);
          console.log(`✓ Assigned ${assignment.role} role to ${assignment.email}`);
        }
      }
    }

    // Show final user summary
    console.log('\n📊 Test User Summary:');
    const [userSummary] = await connection.execute(`
      SELECT 
        up.email,
        up.full_name,
        up.organizational_level,
        r.name as role_name,
        t.name as team_name,
        b.name as branch_name,
        z.name as zone_name
      FROM user_profiles up
      LEFT JOIN user_roles ur ON up.id = ur.user_id
      LEFT JOIN roles r ON ur.role_id = r.id
      LEFT JOIN teams t ON up.team_id = t.id
      LEFT JOIN branches b ON up.branch_id = b.id
      LEFT JOIN zones z ON up.zone_id = z.id
      WHERE up.email LIKE '%@lolc.com' AND up.email != 'admin@lolc.com'
      ORDER BY 
        CASE up.organizational_level
          WHEN 'general_manager' THEN 7
          WHEN 'zonal_manager' THEN 6
          WHEN 'regional_manager' THEN 5
          WHEN 'branch_manager' THEN 4
          WHEN 'team_leader' THEN 3
          WHEN 'arsm' THEN 2
          WHEN 'advisor' THEN 1
        END DESC,
        up.full_name
      LIMIT 15
    `);

    console.log('\nTop 15 Test Users Ready for Login:');
    console.log('Email | Name | Level | Role | Team/Branch');
    console.log('------|------|-------|------|------------');
    
    userSummary.forEach(user => {
      const location = user.team_name || user.branch_name || user.zone_name || 'N/A';
      console.log(`${user.email} | ${user.full_name} | ${user.organizational_level} | ${user.role_name || 'No Role'} | ${location}`);
    });

    console.log('\n🎉 Test user passwords and roles setup completed!');
    console.log('\n🔑 Login Credentials:');
    console.log('- All test users: password123');
    console.log('- Admin user (admin@lolc.com): admin123');
    console.log('\n🚀 Ready for testing! Try logging in with different users to see hierarchy filtering.');

  } catch (error) {
    console.error('❌ Failed to setup test user passwords:', error);
  } finally {
    if (connection) {
      await connection.end();
      console.log('\nDatabase connection closed');
    }
  }
}

setupTestUserPasswords();
