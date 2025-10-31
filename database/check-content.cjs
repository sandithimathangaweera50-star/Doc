const mysql = require('mysql2/promise');

async function checkDatabase() {
  let connection;
  
  try {
    connection = await mysql.createConnection({
      host: 'localhost',
      port: 3306,
      user: 'root',
      password: 'ds2046sm',
      database: 'lolc'
    });

    console.log('Connected to database');

    // Check content_items table
    console.log('\n=== CONTENT ITEMS ===');
    const [contentItems] = await connection.execute(`
      SELECT id, title, type, status, required_level, blacklisted, created_at 
      FROM content_items 
      ORDER BY created_at DESC
      LIMIT 10
    `);
    
    if (contentItems.length === 0) {
      console.log('No content items found');
    } else {
      console.table(contentItems);
    }

    // Check content_types table
    console.log('\n=== CONTENT TYPES ===');
    const [contentTypes] = await connection.execute(`
      SELECT * FROM content_types ORDER BY value
    `);
    
    if (contentTypes.length === 0) {
      console.log('No content types found');
    } else {
      console.table(contentTypes);
    }

    // Check content_categories table
    console.log('\n=== CONTENT CATEGORIES ===');
    const [categories] = await connection.execute(`
      SELECT * FROM content_categories ORDER BY name
    `);
    
    if (categories.length === 0) {
      console.log('No content categories found');
    } else {
      console.table(categories);
    }

    // Insert some test data if content_items is empty
    if (contentItems.length === 0) {
      console.log('\nInserting test content...');
      await connection.execute(`
        INSERT INTO content_items (id, title, description, type, required_level, status, created_at, updated_at)
        VALUES 
        (UUID(), 'Test Document', 'This is a test document', 'document', 1, 'published', NOW(), NOW()),
        (UUID(), 'Test Article', 'This is a test article', 'article', 2, 'published', NOW(), NOW())
      `);
      console.log('Test content inserted');
    }

  } catch (error) {
    console.error('Database error:', error);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

checkDatabase();