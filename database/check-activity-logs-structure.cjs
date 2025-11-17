const mysql = require('mysql2/promise');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

async function checkActivityLogsStructure() {
  let connection;

  try {
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT) || 3306,
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'lolc'
    });

    console.log('Checking activity_logs table structure...\n');

    // Check table structure
    const [columns] = await connection.execute('DESCRIBE activity_logs');
    console.log('📋 activity_logs columns:');
    columns.forEach(col => {
      console.log(`  ${col.Field}: ${col.Type} ${col.Null === 'YES' ? '(nullable)' : '(not null)'} ${col.Key ? `[${col.Key}]` : ''}`);
    });

    // Check sample data
    console.log('\n📊 Sample data:');
    const [sampleData] = await connection.execute('SELECT * FROM activity_logs LIMIT 3');
    if (sampleData.length > 0) {
      console.log('Sample record keys:', Object.keys(sampleData[0]));
    } else {
      console.log('No data found in activity_logs table');
    }

  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

checkActivityLogsStructure();
