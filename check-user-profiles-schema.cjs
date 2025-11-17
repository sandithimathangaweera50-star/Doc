const mysql = require('mysql2/promise');
require('dotenv').config();

async function checkSchema() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'lolc'
  });

  const [result] = await connection.execute('DESCRIBE user_profiles');
  console.log('user_profiles schema:');
  console.table(result);
  
  await connection.end();
}

checkSchema();
