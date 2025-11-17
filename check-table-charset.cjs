const mysql = require('mysql2/promise');
require('dotenv').config();

async function checkCharset() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'lolc'
  });

  const [result] = await connection.execute(`
    SELECT TABLE_NAME, ENGINE, TABLE_COLLATION
    FROM information_schema.TABLES
    WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'user_profiles'
  `, [process.env.DB_NAME || 'lolc']);
  
  console.log('user_profiles table info:');
  console.table(result);
  
  const [colInfo] = await connection.execute(`
    SELECT COLUMN_NAME, CHARACTER_SET_NAME, COLLATION_NAME
    FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'user_profiles' AND COLUMN_NAME = 'id'
  `, [process.env.DB_NAME || 'lolc']);
  
  console.log('\nuser_profiles.id column info:');
  console.table(colInfo);
  
  await connection.end();
}

checkCharset();
