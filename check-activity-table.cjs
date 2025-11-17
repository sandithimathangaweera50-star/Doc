const mysql = require('mysql2/promise');
require('dotenv').config();

async function checkTable() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'lolc'
  });

  const [columns] = await connection.execute('DESCRIBE activity_logs');
  console.log('activity_logs table structure:');
  console.table(columns);
  
  await connection.end();
}

checkTable();
