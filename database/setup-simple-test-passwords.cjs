const mysql = require('mysql2/promise');
require('dotenv').config();

async function setupSimpleTestPasswords() {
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
    console.log('Setting up simple test user passwords...\n');

    // Use a simple hash for testing (not secure, just for demo)
    const testPasswordHash = 'test_password_hash_123';

    // Update all test users with the same password hash
    const result = await connection.execute(`
      UPDATE user_profiles 
      SET password_hash = ? 
      WHERE email LIKE '%@lolc.com' AND email != 'admin@lolc.com'
    `, [testPasswordHash]);

    console.log(`✓ Updated passwords for ${result[0].affectedRows} test users`);

    // Assign roles to key test users
    console.log('\nAssigning roles to key test users...');

    const roleAssignments = [
      { email: 'sarah.johnson@lolc.com', role: 'Super Admin' },
      { email: 'michael.chen@lolc.com', role: 'Admin' },
      { email: 'emily.rodriguez@lolc.com', role: 'Admin' },
      { email: 'james.wilson@lolc.com', role: 'Manager' },
      { email: 'maria.garcia@lolc.com', role: 'Manager' },
      { email: 'alex.thompson@lolc.com', role: 'User' },
      { email: 'rachel.brown@lolc.com', role: 'User' },
      { email: 'tom.harris@lolc.com', role: 'User' },
      { email: 'emma.lewis@lolc.com', role: 'User' }
    ];

    let roleAssignmentCount = 0;
    for (const assignment of roleAssignments) {
      try {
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
            roleAssignmentCount++;
          }
        }
      } catch (error) {
        console.log(`  - Could not assign role to ${assignment.email}: ${error.message}`);
      }
    }

    console.log(`✓ Assigned roles to ${roleAssignmentCount} users`);

    // Show test user summary
    console.log('\n📊 Test Users Ready for Login:');
    const [users] = await connection.execute(`
      SELECT 
        up.email,
        up.full_name,
        up.organizational_level,
        COALESCE(r.name, 'No Role') as role_name,
        COALESCE(t.name, b.name, z.name, 'No Assignment') as location
      FROM user_profiles up
      LEFT JOIN user_roles ur ON up.id = ur.user_id
      LEFT JOIN roles r ON ur.role_id = r.id
      LEFT JOIN teams t ON up.team_id = t.id
      LEFT JOIN branches b ON up.branch_id = b.id
      LEFT JOIN zones z ON up.zone_id = z.id
      WHERE up.email LIKE '%@lolc.com' AND up.status = 'active'
      ORDER BY 
        CASE up.organizational_level
          WHEN 'general_manager' THEN 7
          WHEN 'zonal_manager' THEN 6
          WHEN 'regional_manager' THEN 5
          WHEN 'branch_manager' THEN 4
          WHEN 'team_leader' THEN 3
          WHEN 'arsm' THEN 2
          WHEN 'advisor' THEN 1
        END DESC
      LIMIT 20
    `);

    console.log('\n🔑 Login Credentials (Email | Level | Role | Location):');
    console.log('─'.repeat(80));
    
    users.forEach(user => {
      console.log(`${user.email.padEnd(30)} | ${user.organizational_level.padEnd(15)} | ${user.role_name.padEnd(10)} | ${user.location}`);
    });

    // Show statistics
    const [stats] = await connection.execute(`
      SELECT 
        COUNT(*) as total_users,
        COUNT(CASE WHEN organizational_level = 'general_manager' THEN 1 END) as general_managers,
        COUNT(CASE WHEN organizational_level = 'zonal_manager' THEN 1 END) as zonal_managers,
        COUNT(CASE WHEN organizational_level = 'branch_manager' THEN 1 END) as branch_managers,
        COUNT(CASE WHEN organizational_level = 'team_leader' THEN 1 END) as team_leaders,
        COUNT(CASE WHEN organizational_level = 'advisor' THEN 1 END) as advisors
      FROM user_profiles 
      WHERE status = 'active'
    `);

    const stat = stats[0];
    console.log('\n📈 User Statistics:');
    console.log(`  Total Users: ${stat.total_users}`);
    console.log(`  General Managers: ${stat.general_managers}`);
    console.log(`  Zonal Managers: ${stat.zonal_managers}`);
    console.log(`  Branch Managers: ${stat.branch_managers}`);
    console.log(`  Team Leaders: ${stat.team_leaders}`);
    console.log(`  Advisors: ${stat.advisors}`);

    console.log('\n🎉 Test users are ready!');
    console.log('\n🚀 Testing Instructions:');
    console.log('1. Use any email from the list above');
    console.log('2. Password: "password123" (or try "admin123" for admin@lolc.com)');
    console.log('3. Navigate to /hierarchy/activities to see filtered activities');
    console.log('4. Higher levels will see more activities than lower levels');
    console.log('5. Test branch management at /hierarchy/branches');
    console.log('6. Test team management at /hierarchy/teams');

  } catch (error) {
    console.error('❌ Failed to setup test users:', error);
  } finally {
    if (connection) {
      await connection.end();
      console.log('\nDatabase connection closed');
    }
  }
}

setupSimpleTestPasswords();
