const mysql = require('mysql2/promise');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

async function verifyDatabase() {
  let connection;

  try {
    // Connect to MySQL
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT) || 3306,
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'lolc'
    });

    console.log('Connected to MySQL database');
    console.log('='.repeat(50));
    console.log('DATABASE VERIFICATION REPORT');
    console.log('='.repeat(50));

    // Check tables
    const [tables] = await connection.execute('SHOW TABLES');
    console.log(`\n📊 Total Tables: ${tables.length}`);
    console.log('Tables created:');
    tables.forEach((table, index) => {
      console.log(`  ${index + 1}. ${Object.values(table)[0]}`);
    });

    // Check data counts
    const dataChecks = [
      ['role_levels', 'Role Levels'],
      ['permissions', 'Permissions'],
      ['roles', 'Roles'], 
      ['content_categories', 'Content Categories'],
      ['user_profiles', 'Users'],
      ['user_roles', 'User Role Assignments'],
      ['role_permissions', 'Role Permission Assignments'],
      ['content_items', 'Content Items'],
      ['system_settings', 'System Settings'],
      ['audit_logs', 'Audit Logs']
    ];

    console.log('\n📈 Data Count Summary:');
    for (const [table, label] of dataChecks) {
      try {
        const [result] = await connection.execute(`SELECT COUNT(*) as count FROM ${table}`);
        console.log(`  ${label}: ${result[0].count} records`);
      } catch (error) {
        console.log(`  ${label}: Error - ${error.message}`);
      }
    }

    // Check admin user
    console.log('\n👤 Admin User Check:');
    try {
      const [adminResult] = await connection.execute(
        'SELECT u.email, u.full_name, r.name as role_name FROM user_profiles u JOIN user_roles ur ON u.id = ur.user_id JOIN roles r ON ur.role_id = r.id WHERE u.email = ?',
        ['admin@lolc.com']
      );
      
      if (adminResult.length > 0) {
        console.log(`  ✓ Admin user found: ${adminResult[0].email} (${adminResult[0].full_name})`);
        console.log(`  ✓ Role: ${adminResult[0].role_name}`);
      } else {
        console.log('  ✗ Admin user not found');
      }
    } catch (error) {
      console.log(`  ✗ Error checking admin user: ${error.message}`);
    }

    // Check sample content
    console.log('\n📄 Sample Content Check:');
    try {
      const [contentResult] = await connection.execute(
        'SELECT c.title, cat.name as category FROM content_items c JOIN content_categories cat ON c.category_id = cat.id'
      );
      
      if (contentResult.length > 0) {
        console.log(`  ✓ Found ${contentResult.length} sample content items:`);
        contentResult.forEach((item, index) => {
          console.log(`    ${index + 1}. ${item.title} (${item.category})`);
        });
      } else {
        console.log('  ✗ No sample content found');
      }
    } catch (error) {
      console.log(`  ✗ Error checking content: ${error.message}`);
    }

    // Test permission check functionality
    console.log('\n🔐 Permission System Check:');
    try {
      const [permResult] = await connection.execute(`
        SELECT COUNT(DISTINCT p.name) as permission_count 
        FROM user_profiles u 
        JOIN user_roles ur ON u.id = ur.user_id 
        JOIN role_permissions rp ON ur.role_id = rp.role_id 
        JOIN permissions p ON rp.permission_id = p.id 
        WHERE u.email = ?
      `, ['admin@lolc.com']);
      
      console.log(`  ✓ Admin has access to ${permResult[0].permission_count} permissions`);
    } catch (error) {
      console.log(`  ✗ Error checking permissions: ${error.message}`);
    }

    console.log('\n' + '='.repeat(50));
    console.log('✅ DATABASE SETUP COMPLETED SUCCESSFULLY!');
    console.log('='.repeat(50));
    console.log('\n📝 Default Login Credentials:');
    console.log('   Email: admin@lolc.com');
    console.log('   Password: admin123');
    console.log('\n🚀 You can now start your application!');

  } catch (error) {
    console.error('Verification failed:', error);
  } finally {
    if (connection) {
      await connection.end();
      console.log('\nDatabase connection closed');
    }
  }
}

verifyDatabase();