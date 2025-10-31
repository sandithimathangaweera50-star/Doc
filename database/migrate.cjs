const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

/**
 * MySQL Migration Runner
 * 
 * This script runs database migrations in order and tracks which ones have been executed.
 * It reads migration files from the migrations directory and executes them sequentially.
 */

class MigrationRunner {
  constructor() {
    this.connection = null;
    this.migrationsPath = path.join(__dirname, 'migrations');
  }

  async connect() {
    this.connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT) || 3306,
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'rbac_system',
      multipleStatements: true
    });
    console.log('Connected to MySQL database');
  }

  async disconnect() {
    if (this.connection) {
      await this.connection.end();
      console.log('Disconnected from MySQL database');
    }
  }

  async createMigrationsTable() {
    const sql = `
      CREATE TABLE IF NOT EXISTS migrations (
        id INT AUTO_INCREMENT PRIMARY KEY,
        migration_name VARCHAR(255) UNIQUE NOT NULL,
        executed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_migrations_name (migration_name)
      )
    `;
    await this.connection.execute(sql);
    console.log('Migrations table created/verified');
  }

  async getExecutedMigrations() {
    const [rows] = await this.connection.execute(
      'SELECT migration_name FROM migrations ORDER BY migration_name'
    );
    return rows.map(row => row.migration_name);
  }

  async getMigrationFiles() {
    const files = fs.readdirSync(this.migrationsPath)
      .filter(file => file.endsWith('.sql') && file !== 'run_migrations.sql')
      .sort();
    return files;
  }

  async executeMigration(filename) {
    const filePath = path.join(this.migrationsPath, filename);
    const sql = fs.readFileSync(filePath, 'utf8');
    
    console.log(`Executing migration: ${filename}`);
    
    try {
      // Execute the migration SQL
      await this.connection.execute(sql);
      
      // Record the migration as executed
      await this.connection.execute(
        'INSERT INTO migrations (migration_name) VALUES (?) ON DUPLICATE KEY UPDATE migration_name = VALUES(migration_name)',
        [filename.replace('.sql', '')]
      );
      
      console.log(`✓ Migration ${filename} completed successfully`);
    } catch (error) {
      console.error(`✗ Migration ${filename} failed:`, error.message);
      throw error;
    }
  }

  async runMigrations() {
    try {
      await this.connect();
      await this.createMigrationsTable();
      
      const executedMigrations = await this.getExecutedMigrations();
      const migrationFiles = await this.getMigrationFiles();
      
      console.log(`Found ${migrationFiles.length} migration files`);
      console.log(`${executedMigrations.length} migrations already executed`);
      
      let executed = 0;
      
      for (const file of migrationFiles) {
        const migrationName = file.replace('.sql', '');
        
        if (!executedMigrations.includes(migrationName)) {
          await this.executeMigration(file);
          executed++;
        } else {
          console.log(`⏭ Skipping already executed migration: ${file}`);
        }
      }
      
      if (executed === 0) {
        console.log('✓ All migrations are up to date');
      } else {
        console.log(`✓ Successfully executed ${executed} new migrations`);
      }
      
    } catch (error) {
      console.error('Migration failed:', error);
      process.exit(1);
    } finally {
      await this.disconnect();
    }
  }

  async rollbackMigration(migrationName) {
    // This is a basic rollback - in practice, you'd want rollback scripts
    console.log(`Rolling back migration: ${migrationName}`);
    await this.connection.execute(
      'DELETE FROM migrations WHERE migration_name = ?',
      [migrationName]
    );
    console.log(`Migration ${migrationName} removed from tracking`);
  }

  async getStatus() {
    try {
      await this.connect();
      await this.createMigrationsTable();
      
      const executedMigrations = await this.getExecutedMigrations();
      const migrationFiles = await this.getMigrationFiles();
      
      console.log('\n=== Migration Status ===');
      console.log(`Total migration files: ${migrationFiles.length}`);
      console.log(`Executed migrations: ${executedMigrations.length}`);
      
      console.log('\nMigration files:');
      for (const file of migrationFiles) {
        const migrationName = file.replace('.sql', '');
        const executed = executedMigrations.includes(migrationName);
        console.log(`  ${executed ? '✓' : '✗'} ${file}`);
      }
      
    } catch (error) {
      console.error('Error checking migration status:', error);
    } finally {
      await this.disconnect();
    }
  }
}

// Command line interface
async function main() {
  const command = process.argv[2] || 'migrate';
  const migrationRunner = new MigrationRunner();
  
  switch (command) {
    case 'migrate':
    case 'up':
      await migrationRunner.runMigrations();
      break;
      
    case 'status':
      await migrationRunner.getStatus();
      break;
      
    case 'rollback':
      const migrationName = process.argv[3];
      if (!migrationName) {
        console.error('Please specify migration name to rollback');
        process.exit(1);
      }
      await migrationRunner.connect();
      await migrationRunner.rollbackMigration(migrationName);
      await migrationRunner.disconnect();
      break;
      
    default:
      console.log('Usage:');
      console.log('  node migrate.js migrate    - Run pending migrations');
      console.log('  node migrate.js status     - Show migration status');
      console.log('  node migrate.js rollback <name> - Rollback specific migration');
      break;
  }
}

if (require.main === module) {
  main().catch(console.error);
}

module.exports = MigrationRunner;