const mysql = require('mysql2/promise');
require('dotenv').config({ path: '../.env' });

async function migrateZonesToManyToMany() {
  let connection;
  
  try {
    console.log('🔄 Starting migration of zone data to many-to-many relationship...');
    
    // Create database connection
    connection = await mysql.createConnection({
      host: process.env.DB_HOST,
      port: process.env.DB_PORT,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME
    });

    console.log('✅ Database connected successfully');

    // Get all content items with zone_id assignments
    const [contentWithZones] = await connection.execute(
      'SELECT id, zone_id FROM content_items WHERE zone_id IS NOT NULL'
    );

    console.log(`📊 Found ${contentWithZones.length} content items with zone assignments to migrate`);

    if (contentWithZones.length === 0) {
      console.log('✨ No zone data to migrate');
      return;
    }

    // Migrate each content item's zone assignment to the content_zones table
    for (const content of contentWithZones) {
      const contentZoneId = `cz_migration_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      // Check if this assignment already exists
      const [existing] = await connection.execute(
        'SELECT id FROM content_zones WHERE content_id = ? AND zone_id = ?',
        [content.id, content.zone_id]
      );

      if (existing.length === 0) {
        // Insert into content_zones table
        await connection.execute(
          'INSERT INTO content_zones (id, content_id, zone_id, created_at) VALUES (?, ?, ?, NOW())',
          [contentZoneId, content.id, content.zone_id]
        );
        console.log(`✅ Migrated content ${content.id} -> zone ${content.zone_id}`);
      } else {
        console.log(`⚠️  Content ${content.id} -> zone ${content.zone_id} already exists in content_zones`);
      }
    }

    console.log('🎉 Zone migration completed successfully!');
    console.log('📝 Note: The zone_id field in content_items can now be removed if desired');

  } catch (error) {
    console.error('❌ Migration failed:', error.message);
    console.error('Stack trace:', error.stack);
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
      console.log('🔌 Database connection closed');
    }
  }
}

// Run the migration
migrateZonesToManyToMany();