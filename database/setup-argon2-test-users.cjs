const mysql = require('mysql2/promise');
const argon2 = require('argon2');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

async function setupArgon2TestUsers() {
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
    console.log('Setting up Argon2 test user passwords...\n');

    // Hash the test password using Argon2
    const testPassword = 'testpassword123';
    const testPasswordHash = await argon2.hash(testPassword, {
      type: argon2.argon2id,
      timeCost: 2,
      memoryCost: 19456,
      parallelism: 1
    });

    console.log('✓ Generated Argon2 hash for test password');

    // Create or update test user for hierarchy testing
    const testUser = {
      id: 'test-hierarchy-user-001',
      email: 'test@hierarchy.com',
      full_name: 'Test Hierarchy User',
      organizational_level: 'general_manager'
    };

    // Check if test user exists
    const [existingUser] = await connection.execute(`
      SELECT id FROM user_profiles WHERE email = ?
    `, [testUser.email]);

    if (existingUser.length === 0) {
      // Create new test user
      await connection.execute(`
        INSERT INTO user_profiles (
          id, email, full_name, password_hash, 
          organizational_level, status, created_at
        ) VALUES (?, ?, ?, ?, ?, 'active', NOW())
      `, [
        testUser.id, 
        testUser.email, 
        testUser.full_name, 
        testPasswordHash,
        testUser.organizational_level
      ]);
      console.log('✓ Created test user:', testUser.email);
    } else {
      // Update existing test user password
      await connection.execute(`
        UPDATE user_profiles 
        SET password_hash = ?, organizational_level = ?
        WHERE email = ?
      `, [testPasswordHash, testUser.organizational_level, testUser.email]);
      console.log('✓ Updated test user password:', testUser.email);
    }

    // Assign Super Admin role to test user
    const [superAdminRole] = await connection.execute(`
      SELECT id FROM roles WHERE name = 'Super Admin' LIMIT 1
    `);

    if (superAdminRole.length > 0) {
      // Remove existing role assignments
      await connection.execute(`
        DELETE ur FROM user_roles ur
        JOIN user_profiles up ON ur.user_id = up.id
        WHERE up.email = ?
      `, [testUser.email]);

      // Add Super Admin role
      await connection.execute(`
        INSERT INTO user_roles (id, user_id, role_id) 
        SELECT UUID(), up.id, ?
        FROM user_profiles up 
        WHERE up.email = ?
      `, [superAdminRole[0].id, testUser.email]);
      
      console.log('✓ Assigned Super Admin role to test user');
    }

    // Update other test users with Argon2 passwords
    console.log('\nUpdating existing test users with Argon2 passwords...');
    
    const [testUsers] = await connection.execute(`
      SELECT id, email FROM user_profiles 
      WHERE email LIKE '%@lolc.com' AND email != 'admin@lolc.com'
      LIMIT 10
    `);

    let updatedCount = 0;
    for (const user of testUsers) {
      try {
        await connection.execute(`
          UPDATE user_profiles 
          SET password_hash = ? 
          WHERE id = ?
        `, [testPasswordHash, user.id]);
        updatedCount++;
      } catch (error) {
        console.log(`  - Could not update ${user.email}: ${error.message}`);
      }
    }

    console.log(`✓ Updated passwords for ${updatedCount} existing test users`);

    // Show test user summary
    console.log('\n📊 Test Users Ready for Login:');
    const [users] = await connection.execute(`
      SELECT 
        up.email,
        up.full_name,
        up.organizational_level,
        COALESCE(r.name, 'No Role') as role_name
      FROM user_profiles up
      LEFT JOIN user_roles ur ON up.id = ur.user_id
      LEFT JOIN roles r ON ur.role_id = r.id
      WHERE (up.email = ? OR up.email LIKE '%@lolc.com') 
        AND up.status = 'active'
      ORDER BY up.email
      LIMIT 15
    `, [testUser.email]);

    console.log('\n🔑 Login Credentials:');
    console.log('─'.repeat(80));
    console.log('Email'.padEnd(35) + ' | Level'.padEnd(20) + ' | Role');
    console.log('─'.repeat(80));
    
    users.forEach(user => {
      console.log(`${user.email.padEnd(35)} | ${user.organizational_level.padEnd(20)} | ${user.role_name}`);
    });

    console.log('\n🎉 Test users are ready!');
    console.log('\n🚀 Testing Instructions:');
    console.log(`1. Primary test user: ${testUser.email}`);
    console.log(`2. Password: "${testPassword}"`);
    console.log('3. This user has Super Admin privileges for full testing');
    console.log('4. Other @lolc.com users also use the same password');
    console.log('5. Run API tests: node Test/test-hierarchy-api.cjs');

  } catch (error) {
    console.error('❌ Failed to setup Argon2 test users:', error);
  } finally {
    if (connection) {
      await connection.end();
      console.log('\nDatabase connection closed');
    }
  }
}

setupArgon2TestUsers();
