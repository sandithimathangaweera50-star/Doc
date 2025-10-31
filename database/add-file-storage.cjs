require('dotenv').config({ path: '../.env' });
const mysql = require('mysql2/promise');

async function addFileStorage() {
  let connection;
  
  try {
    connection = await mysql.createConnection({
      host: process.env.DB_HOST,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME
    });

    console.log('🔄 Adding file storage fields...');

    // Check existing columns first
    const [existingColumns] = await connection.execute(`
      SELECT COLUMN_NAME 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'content_items'
    `, [process.env.DB_NAME]);

    const columnNames = existingColumns.map(col => col.COLUMN_NAME);
    console.log('📋 Existing columns:', columnNames);

    // Add file storage columns if they don't exist
    const columnsToAdd = [
      { name: 'file_data', sql: 'ALTER TABLE content_items ADD COLUMN file_data LONGBLOB' },
      { name: 'file_name', sql: 'ALTER TABLE content_items ADD COLUMN file_name VARCHAR(255)' },
      { name: 'file_type', sql: 'ALTER TABLE content_items ADD COLUMN file_type VARCHAR(100)' }
    ];

    for (const column of columnsToAdd) {
      if (!columnNames.includes(column.name)) {
        try {
          await connection.execute(column.sql);
          console.log('✅ Added column:', column.name);
        } catch (error) {
          console.log('❌ Error adding column:', column.name, error.message);
        }
      } else {
        console.log('⏭️  Column already exists:', column.name);
      }
    }

    // Update the ENUM type
    try {
      await connection.execute("ALTER TABLE content_items MODIFY COLUMN type ENUM('document', 'video', 'article', 'report', 'image', 'link', 'other') NOT NULL");
      console.log('✅ Updated content type ENUM to include "other"');
    } catch (error) {
      console.log('❌ Error updating ENUM:', error.message);
    }

    // Verify the schema
    const [columns] = await connection.execute(`
      SELECT COLUMN_NAME, COLUMN_TYPE 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'content_items' 
      AND COLUMN_NAME IN ('file_data', 'file_name', 'file_type', 'type')
    `, [process.env.DB_NAME]);

    console.log('📋 File storage fields:');
    columns.forEach(col => {
      console.log(`  ${col.COLUMN_NAME}: ${col.COLUMN_TYPE}`);
    });

  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

addFileStorage();