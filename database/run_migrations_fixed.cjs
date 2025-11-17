const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

async function runMigrations() {
  let connection;

  try {
    // Connect to MySQL
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT) || 3306,
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'rbac_system',
      multipleStatements: true
    });

    console.log('Connected to MySQL database');

    // Create migrations tracking table if it doesn't exist
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS migration_history (
        id INT AUTO_INCREMENT PRIMARY KEY,
        filename VARCHAR(255) NOT NULL UNIQUE,
        executed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Read and execute migration files
    const migrationsDir = path.join(__dirname, 'migrations');
    const files = fs.readdirSync(migrationsDir)
      .filter(file => file.endsWith('.sql') && file !== 'run_migrations.sql')
      .sort();

    console.log(`Found ${files.length} migration files`);

    for (const file of files) {
      // Check if migration was already executed
      const [rows] = await connection.execute(
        'SELECT filename FROM migration_history WHERE filename = ?',
        [file]
      );

      if (rows.length > 0) {
        console.log(`⏭️  ${file} already executed, skipping...`);
        continue;
      }

      const filePath = path.join(migrationsDir, file);
      const sql = fs.readFileSync(filePath, 'utf8');

      console.log(`Executing ${file}...`);

      try {
        // Use query instead of execute for complex statements
        await connection.query(sql);
        
        // Mark migration as completed
        await connection.execute(
          'INSERT INTO migration_history (filename) VALUES (?)',
          [file]
        );
        
        console.log(`✓ ${file} executed successfully`);
      } catch (error) {
        console.error(`✗ Error executing ${file}:`, error.message);
        
        // For duplicate column errors, mark as completed if it's just a duplicate
        if (error.message.includes('Duplicate column name') || 
            error.message.includes('already exists')) {
          console.log(`⚠️  ${file} contains duplicate definitions, marking as completed`);
          await connection.execute(
            'INSERT IGNORE INTO migration_history (filename) VALUES (?)',
            [file]
          );
        } else {
          // For other errors, continue but don't mark as completed
          console.log(`⚠️  Continuing with other migrations...`);
        }
      }
    }

    console.log('Migration process completed');

  } catch (error) {
    console.error('Migration failed:', error);
  } finally {
    if (connection) {
      await connection.end();
      console.log('Database connection closed');
    }
  }
}

runMigrations();
