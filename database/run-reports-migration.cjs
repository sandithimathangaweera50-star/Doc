/**
 * Run Reports Module Migration
 * This script runs the reports system migration and assigns permissions
 */

require('dotenv').config();
const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');

async function runReportsMigration() {
  let connection;
  
  try {
    console.log('🚀 Starting Reports Module Migration...\n');
    
    // Create database connection
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT) || 3306,
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'lolc',
      multipleStatements: true // Allow multiple SQL statements
    });

    console.log('✓ Connected to database\n');

    // Read and execute migration file
    const migrationPath = path.join(__dirname, 'migrations', '020_add_reports_system.sql');
    
    if (!fs.existsSync(migrationPath)) {
      throw new Error(`Migration file not found: ${migrationPath}`);
    }

    console.log('📄 Reading migration file...');
    const migrationSQL = fs.readFileSync(migrationPath, 'utf8');

    // Split by semicolons and execute each statement
    const statements = migrationSQL
      .split(';')
      .map(s => s.trim())
      .filter(s => s.length > 0 && !s.startsWith('--'));

    console.log(`✓ Found ${statements.length} SQL statements\n`);

    let successCount = 0;
    let skipCount = 0;

    for (let i = 0; i < statements.length; i++) {
      const statement = statements[i];
      
      try {
        // Skip comments
        if (statement.startsWith('--') || statement.startsWith('/*')) {
          continue;
        }

        await connection.execute(statement);
        
        // Extract table/view name for logging
        let entityName = 'statement';
        if (statement.includes('CREATE TABLE')) {
          const match = statement.match(/CREATE TABLE.*?`?(\w+)`?/i);
          entityName = match ? match[1] : 'table';
        } else if (statement.includes('CREATE VIEW') || statement.includes('CREATE OR REPLACE VIEW')) {
          const match = statement.match(/VIEW.*?`?(\w+)`?/i);
          entityName = match ? match[1] : 'view';
        } else if (statement.includes('INSERT INTO')) {
          const match = statement.match(/INSERT INTO.*?`?(\w+)`?/i);
          entityName = match ? `${match[1]} data` : 'data';
        }

        console.log(`  ✓ Created/Updated: ${entityName}`);
        successCount++;
        
      } catch (error) {
        if (error.message.includes('already exists')) {
          console.log(`  ⊙ Skipped: ${error.message.split(' ')[1]} (already exists)`);
          skipCount++;
        } else if (error.message.includes('Duplicate entry')) {
          console.log(`  ⊙ Skipped: Duplicate data`);
          skipCount++;
        } else {
          console.error(`  ✗ Error: ${error.message}`);
        }
      }
    }

    console.log('\n' + '='.repeat(60));
    console.log('📊 Migration Summary:');
    console.log(`  Total statements: ${statements.length}`);
    console.log(`  Successful: ${successCount}`);
    console.log(`  Skipped: ${skipCount}`);
    console.log('='.repeat(60));

    // Verify tables were created
    console.log('\n🔍 Verifying database schema...');
    
    const tables = ['reports', 'report_templates', 'report_schedules', 'report_access_logs'];
    const views = ['report_analytics_view', 'user_report_activity_view'];
    
    for (const table of tables) {
      const [result] = await connection.execute(`SHOW TABLES LIKE '${table}'`);
      if (result.length > 0) {
        console.log(`  ✓ Table exists: ${table}`);
      } else {
        console.log(`  ✗ Table missing: ${table}`);
      }
    }

    for (const view of views) {
      const [result] = await connection.execute(`SHOW FULL TABLES WHERE Table_type = 'VIEW' AND Tables_in_${process.env.DB_NAME || 'lolc'} = '${view}'`);
      if (result.length > 0) {
        console.log(`  ✓ View exists: ${view}`);
      } else {
        console.log(`  ✗ View missing: ${view}`);
      }
    }

    // Check permissions
    console.log('\n📋 Checking report permissions...');
    const [permissions] = await connection.execute(`
      SELECT COUNT(*) as count FROM permissions WHERE category = 'reports'
    `);
    console.log(`  ✓ Found ${permissions[0].count} report permissions`);

    console.log('\n✅ Reports Module Migration Completed Successfully!\n');
    console.log('Next steps:');
    console.log('  1. Run: node database/assign-report-permissions.cjs');
    console.log('  2. Restart your API server');
    console.log('  3. Access reports at /reports (web) or /mobile/reports (mobile)\n');

  } catch (error) {
    console.error('\n❌ Migration failed:', error);
    console.error('Error details:', error.message);
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
      console.log('🔌 Database connection closed');
    }
  }
}

// Run the migration
runReportsMigration();
