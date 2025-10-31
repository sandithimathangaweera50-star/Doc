const mysql = require('mysql2/promise');
require('dotenv').config({ path: '../.env' });

async function testDirectZoneInsert() {
  let connection;
  
  try {
    console.log('🔄 Testing direct zone insertion...');
    
    // Create database connection
    connection = await mysql.createConnection({
      host: process.env.DB_HOST,
      port: process.env.DB_PORT,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME
    });

    console.log('✅ Database connected successfully');

    // Check current content_zones entries
    const [currentEntries] = await connection.execute('SELECT * FROM content_zones ORDER BY created_at DESC');
    console.log('📊 Current content_zones entries:', currentEntries);

    // Test inserting multiple zones for a test content
    const testContentId = `test_content_${Date.now()}`;
    const testZones = ['zone003', 'zone005'];
    
    console.log(`🧪 Testing insertion with content ID: ${testContentId}`);
    console.log(`🎯 Test zones: ${testZones.join(', ')}`);

    // Insert test content first (using a real user ID)
    await connection.execute(
      'INSERT INTO content_items (id, title, description, type, status, required_level, created_by, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, NOW(), NOW())',
      [testContentId, 'Test Multi Zone Content', 'Testing multiple zone insertion', 'article', 'published', 1, 'u1760009950273']
    );
    console.log('✅ Test content created');

    // Insert zones one by one
    for (let i = 0; i < testZones.length; i++) {
      const zoneId = testZones[i];
      const contentZoneId = `test_cz_${Date.now()}_${i}_${Math.random().toString(36).substr(2, 9)}`;
      
      console.log(`🔄 Inserting zone ${i + 1}/${testZones.length}: ${zoneId} with ID: ${contentZoneId}`);
      
      try {
        const [result] = await connection.execute(
          'INSERT INTO content_zones (id, content_id, zone_id) VALUES (?, ?, ?)',
          [contentZoneId, testContentId, zoneId]
        );
        console.log(`✅ Successfully inserted zone ${zoneId}:`, result);
      } catch (error) {
        console.error(`❌ Error inserting zone ${zoneId}:`, error.message);
      }
    }

    // Check final state
    const [finalEntries] = await connection.execute('SELECT * FROM content_zones WHERE content_id = ?', [testContentId]);
    console.log('📊 Final content_zones entries for test content:', finalEntries);

    // Clean up test data
    await connection.execute('DELETE FROM content_zones WHERE content_id = ?', [testContentId]);
    await connection.execute('DELETE FROM content_items WHERE id = ?', [testContentId]);
    console.log('🧹 Cleaned up test data');

  } catch (error) {
    console.error('❌ Test failed:', error.message);
    console.error('Stack trace:', error.stack);
  } finally {
    if (connection) {
      await connection.end();
      console.log('🔌 Database connection closed');
    }
  }
}

// Run the test
testDirectZoneInsert();