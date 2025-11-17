require('dotenv').config({ path: '../.env' });
const mysql = require('mysql2/promise');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

async function checkTables() {
  let connection;
  
  try {
    connection = await mysql.createConnection({
      host: process.env.DB_HOST,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME
    });

    // Show all tables
    const [allTables] = await connection.execute('SHOW TABLES');
    console.log('📋 All tables:');
    allTables.forEach(table => {
      console.log(`  ${Object.values(table)[0]}`);
    });

    // Check content_items structure
    const [contentCols] = await connection.execute(`
      DESCRIBE content_items
    `);
    console.log('\n📋 content_items structure:');
    contentCols.forEach(col => {
      console.log(`  ${col.Field}: ${col.Type}`);
    });

  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

checkTables();