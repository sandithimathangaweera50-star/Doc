require('dotenv').config({ path: '../.env' });
const mysql = require('mysql2/promise');

async function testContentTables() {
  let connection;
  
  try {
    connection = await mysql.createConnection({
      host: process.env.DB_HOST,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME
    });

    console.log('🔍 Testing content tables...');

    // Check if content_categories table exists
    console.log('\n=== CONTENT_CATEGORIES TABLE ===');
    try {
      const [desc] = await connection.execute('DESCRIBE content_categories');
      console.log('✅ Table exists with columns:');
      desc.forEach(col => console.log(`  ${col.Field}: ${col.Type}`));
      
      // Check current data
      const [rows] = await connection.execute('SELECT COUNT(*) as count FROM content_categories');
      console.log(`Current rows: ${rows[0].count}`);
      
      // Test insert
      console.log('\n📝 Testing category insert...');
      await connection.execute(
        'INSERT IGNORE INTO content_categories (id, name, description) VALUES (?, ?, ?)',
        ['test-cat-1', 'Test Category', 'A test category']
      );
      console.log('✅ Insert successful');
      
      // Check data again
      const [allRows] = await connection.execute('SELECT * FROM content_categories');
      console.log('All categories:');
      allRows.forEach(row => console.log(`  ${row.name}: ${row.description}`));
      
    } catch (error) {
      console.log('❌ Error with content_categories:', error.message);
    }

    // Check content_items table for types
    console.log('\n=== CONTENT TYPES (from content_items ENUM) ===');
    try {
      const [typeInfo] = await connection.execute(`
        SELECT COLUMN_TYPE 
        FROM INFORMATION_SCHEMA.COLUMNS 
        WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'content_items' AND COLUMN_NAME = 'type'
      `, [process.env.DB_NAME]);
      
      if (typeInfo.length > 0) {
        const enumString = typeInfo[0].COLUMN_TYPE;
        console.log('✅ ENUM definition:', enumString);
        
        const enumValues = enumString
          .replace(/enum\(|\)/g, '')
          .split(',')
          .map(val => val.replace(/'/g, '').trim());
        
        console.log('Available content types:');
        enumValues.forEach(type => console.log(`  - ${type}`));
      } else {
        console.log('❌ No ENUM found for content_items.type');
      }
    } catch (error) {
      console.log('❌ Error checking content types:', error.message);
    }

  } catch (error) {
    console.error('❌ Database connection error:', error.message);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

testContentTables();