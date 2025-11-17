const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const mysql = require('mysql2/promise');

async function testContentAPI() {
  try {
    console.log('Creating database connection...');
    const db = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'lolc'
    });

    console.log('Connected to database successfully');

    console.log('Testing simple query...');
    const [testRows] = await db.execute('SELECT COUNT(*) as count FROM content_items');
    console.log('Test query result:', testRows);

    console.log('Testing content query...');
    const status = 'published';
    const limit = 50;
    const offset = 0;
    
    console.log('Parameter types:', typeof status, typeof limit, typeof offset);
    const allParams = [status, limit, offset];
    console.log('Parameters:', allParams);
    console.log('Each parameter:', allParams.map(p => `${p} (${typeof p})`));
    
    // Try a simpler query first without LIMIT/OFFSET
    console.log('Testing simple query without LIMIT/OFFSET...');
    const simpleQuery = `
      SELECT c.*,
              cc.name as category_name, cc.description as category_description
      FROM content_items c
      LEFT JOIN content_categories cc ON c.category_id = cc.id
      WHERE c.status = ?
      ORDER BY c.featured DESC, c.created_at DESC
    `;
    
    const [simpleRows] = await db.execute(simpleQuery, [status]);
    console.log('Simple query successful! Rows returned:', simpleRows.length);
    
    // Now try with LIMIT only
    console.log('Testing with LIMIT only...');
    const limitQuery = `
      SELECT c.*,
              cc.name as category_name, cc.description as category_description
      FROM content_items c
      LEFT JOIN content_categories cc ON c.category_id = cc.id
      WHERE c.status = ?
      ORDER BY c.featured DESC, c.created_at DESC
      LIMIT ?
    `;
    
    // Test with user_level=1 (should return content)
    console.log('Testing with user_level=1...');
    const userLevel1Query = `
      SELECT c.*,
              cc.name as category_name, cc.description as category_description
      FROM content_items c
      LEFT JOIN content_categories cc ON c.category_id = cc.id
      WHERE c.status = ? AND c.required_level <= ?
      ORDER BY c.featured DESC, c.created_at DESC
      LIMIT 50 OFFSET 0
    `;
    
    const [userLevel1Rows] = await db.execute(userLevel1Query, ['published', 1]);
    console.log('User level 1 query successful! Rows returned:', userLevel1Rows.length);
    if (userLevel1Rows.length > 0) {
      console.log('Content accessible to Level 1 user:');
      userLevel1Rows.forEach(row => {
        console.log(`- ${row.title} (Level ${row.required_level} required, Type: ${row.type})`);
      });
    }
    
    // Test with user_level=10 (should return all content)
    console.log('\nTesting with user_level=10...');
    const userLevel10Query = `
      SELECT c.*,
              cc.name as category_name, cc.description as category_description
      FROM content_items c
      LEFT JOIN content_categories cc ON c.category_id = cc.id
      WHERE c.status = ? AND c.required_level <= ?
      ORDER BY c.featured DESC, c.created_at DESC
      LIMIT 50 OFFSET 0
    `;
    
    const [userLevel10Rows] = await db.execute(userLevel10Query, ['published', 10]);
    console.log('User level 10 query successful! Rows returned:', userLevel10Rows.length);
    if (userLevel10Rows.length > 0) {
      console.log('Content accessible to Level 10 user:');
      userLevel10Rows.forEach(row => {
        console.log(`- ${row.title} (Level ${row.required_level} required, Type: ${row.type})`);
      });
    }
    
    const sqlQuery = `
      SELECT c.*,
              cc.name as category_name, cc.description as category_description
      FROM content_items c
      LEFT JOIN content_categories cc ON c.category_id = cc.id
      WHERE c.status = ?
      ORDER BY c.featured DESC, c.created_at DESC
      LIMIT ? OFFSET ?
    `;
    
    console.log('SQL Query:', sqlQuery);
    
    const [rows] = await db.execute(sqlQuery, allParams);
    console.log('Query successful! Rows returned:', rows.length);
    if (rows.length > 0) {
      console.log('First row:', rows[0]);
    }
    
    await db.end();
    console.log('Test completed successfully!');
  } catch (error) {
    console.error('Test failed:', error);
  }
}

testContentAPI();