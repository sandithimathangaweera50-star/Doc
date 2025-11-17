const mysql = require('mysql2/promise');
require('dotenv').config();

async function checkTables() {
  let connection;

  try {
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT) || 3306,
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'lolc'
    });

    console.log('🔍 Checking database tables...');

    // Show all tables
    const [tables] = await connection.execute('SHOW TABLES');
    console.log('\n📋 All Tables:');
    tables.forEach(table => {
      const tableName = Object.values(table)[0];
      console.log(`  ${tableName}`);
    });

    // Look for user-related tables
    const [userTables] = await connection.execute("SHOW TABLES LIKE '%user%'");
    console.log('\n👤 User-related Tables:');
    userTables.forEach(table => {
      const tableName = Object.values(table)[0];
      console.log(`  ${tableName}`);
    });

    // Check if there's a table with user data
    const possibleUserTables = ['users', 'user', 'accounts', 'profiles', 'user_profiles'];
    
    for (const tableName of possibleUserTables) {
      try {
        const [result] = await connection.execute(`SELECT COUNT(*) as count FROM ${tableName} LIMIT 1`);
        console.log(`\n✅ Found table: ${tableName} with ${result[0].count} records`);
        
        // Show structure
        const [structure] = await connection.execute(`DESCRIBE ${tableName}`);
        console.log(`📋 Structure of ${tableName}:`);
        structure.forEach(col => {
          console.log(`  ${col.Field}: ${col.Type}`);
        });
        break;
      } catch (error) {
        // Table doesn't exist, continue
      }
    }

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

checkTables();
