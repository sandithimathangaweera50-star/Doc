require('dotenv').config({ path: '../.env' });
const mysql = require('mysql2/promise');

async function addOtherContentType() {
  let connection;
  
  try {
    connection = await mysql.createConnection({
      host: process.env.DB_HOST,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME
    });

    console.log('🔄 Adding "other" content type...');

    // Check if "other" content type already exists
    const [existingTypes] = await connection.execute(`
      SELECT id FROM content_types WHERE name = 'other'
    `);

    if (existingTypes.length === 0) {
      await connection.execute(`
        INSERT INTO content_types (name, description, icon, sort_order) 
        VALUES ('other', 'Other file types and attachments', 'file', 8)
      `);
      console.log('✅ Added "other" content type');
    } else {
      console.log('⏭️  "other" content type already exists');
    }

    // Display all content types
    const [allTypes] = await connection.execute(`
      SELECT id, name, description FROM content_types ORDER BY sort_order
    `);

    console.log('📋 All content types:');
    allTypes.forEach(type => {
      console.log(`  ${type.id}: ${type.name} - ${type.description}`);
    });

  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

addOtherContentType();