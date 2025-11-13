const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

async function runHierarchyMigration() {
  let connection;

  try {
    // Connect to MySQL
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT) || 3306,
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'lolc',
      multipleStatements: true // Enable multiple statements for this migration
    });

    console.log('Connected to MySQL database');

    // Read the migration file
    const migrationPath = path.join(__dirname, 'migrations', '012_organizational_hierarchy.sql');
    const migrationSQL = fs.readFileSync(migrationPath, 'utf8');

    console.log('Running organizational hierarchy migration...');

    // Split the migration into individual statements
    const statements = migrationSQL
      .split(';')
      .map(stmt => stmt.trim())
      .filter(stmt => stmt.length > 0 && !stmt.startsWith('--'));

    let successCount = 0;
    let errorCount = 0;

    for (let i = 0; i < statements.length; i++) {
      const statement = statements[i];
      
      // Skip comments and empty statements
      if (statement.startsWith('--') || statement.trim() === '') {
        continue;
      }

      try {
        await connection.execute(statement + ';');
        successCount++;
        console.log(`✓ Statement ${i + 1}/${statements.length} executed successfully`);
      } catch (error) {
        errorCount++;
        console.error(`✗ Error executing statement ${i + 1}:`, error.message);
        console.error('Statement:', statement.substring(0, 100) + '...');
        
        // Continue with other statements even if one fails
        // This allows for partial migrations and re-running
      }
    }

    console.log('\n=== Migration Summary ===');
    console.log(`✓ Successful statements: ${successCount}`);
    console.log(`✗ Failed statements: ${errorCount}`);
    console.log(`Total statements processed: ${successCount + errorCount}`);

    if (errorCount === 0) {
      console.log('🎉 Organizational hierarchy migration completed successfully!');
    } else {
      console.log('⚠️  Migration completed with some errors. Please review the errors above.');
    }

    // Insert sample data for testing
    console.log('\nInserting sample organizational data...');
    await insertSampleData(connection);

  } catch (error) {
    console.error('Migration failed:', error);
  } finally {
    if (connection) {
      await connection.end();
      console.log('Database connection closed');
    }
  }
}

async function insertSampleData(connection) {
  try {
    // Insert sample zones
    await connection.execute(`
      INSERT IGNORE INTO zones (id, name, description, status) VALUES
      ('zone_north', 'North Zone', 'Northern region operations', 'active'),
      ('zone_south', 'South Zone', 'Southern region operations', 'active'),
      ('zone_east', 'East Zone', 'Eastern region operations', 'active'),
      ('zone_west', 'West Zone', 'Western region operations', 'active')
    `);

    // Insert sample regions
    await connection.execute(`
      INSERT IGNORE INTO regions (id, name, code, status) VALUES
      ('region_north_1', 'North Region 1', 'NR01', 'active'),
      ('region_north_2', 'North Region 2', 'NR02', 'active'),
      ('region_south_1', 'South Region 1', 'SR01', 'active'),
      ('region_south_2', 'South Region 2', 'SR02', 'active')
    `);

    // Insert sample branches
    await connection.execute(`
      INSERT IGNORE INTO branches (id, name, code, address, status, zone_id) VALUES
      ('branch_001', 'Main Branch North', 'MBN001', '123 Main St, North City', 'active', 'zone_north'),
      ('branch_002', 'Central Branch North', 'CBN002', '456 Central Ave, North City', 'active', 'zone_north'),
      ('branch_003', 'Main Branch South', 'MBS003', '789 Main St, South City', 'active', 'zone_south'),
      ('branch_004', 'Central Branch South', 'CBS004', '321 Central Ave, South City', 'active', 'zone_south')
    `);

    // Insert sample teams
    await connection.execute(`
      INSERT IGNORE INTO teams (id, name, description, status, branch_id) VALUES
      ('team_001', 'Alpha Team', 'High-performance sales team', 'active', 'branch_001'),
      ('team_002', 'Beta Team', 'Customer acquisition specialists', 'active', 'branch_001'),
      ('team_003', 'Gamma Team', 'Regional expansion team', 'active', 'branch_002'),
      ('team_004', 'Delta Team', 'Digital transformation team', 'active', 'branch_003')
    `);

    console.log('✓ Sample organizational data inserted successfully');

  } catch (error) {
    console.error('Error inserting sample data:', error.message);
  }
}

// Run the migration
runHierarchyMigration();
