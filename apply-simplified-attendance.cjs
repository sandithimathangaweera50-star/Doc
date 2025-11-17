// Script to apply simplified attendance migration
const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

async function applyMigration() {
  let connection;
  
  try {
    console.log('🔌 Connecting to database...');
    
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'lolc',
      multipleStatements: true
    });

    console.log('✅ Connected to database');

    // Read the migration file
    const migrationPath = path.join(__dirname, 'database', 'migrations', '015_simplified_attendance.sql');
    const migrationSQL = fs.readFileSync(migrationPath, 'utf8');

    console.log('📄 Applying simplified attendance migration...');
    
    // Split into sections based on DELIMITER
    const sections = migrationSQL.split(/DELIMITER\s+\/\//i);
    
    // Process first section (before any DELIMITER //)
    if (sections[0]) {
      const statements = sections[0]
        .split(';')
        .map(s => s.trim())
        .filter(s => s && !s.startsWith('--'));
      
      for (const stmt of statements) {
        if (stmt) {
          try {
            const preview = stmt.substring(0, 100).replace(/\s+/g, ' ');
            await connection.query(stmt);
            console.log('✓', preview);
          } catch (error) {
            if (stmt.includes('DROP')) {
              console.log('  (DROP statement - ignoring error)');
            } else {
              console.error('Error executing:', stmt.substring(0, 100));
              throw error;
            }
          }
        }
      }
    }
    
    // Process trigger section (between DELIMITER // and DELIMITER ;)
    if (sections.length > 1) {
      const triggerSection = sections[1].split(/DELIMITER\s+;/i)[0];
      if (triggerSection && triggerSection.trim()) {
        // Remove any remaining // delimiters
        const cleanTrigger = triggerSection.replace(/\/\/\s*$/g, '').trim();
        try {
          await connection.query(cleanTrigger);
          console.log('✓ Created trigger');
        } catch (error) {
          if (error.code === 'ER_TRG_ALREADY_EXISTS') {
            console.log('  (Trigger already exists - skipping)');
          } else if (!triggerSection.includes('DROP')) {
            throw error;
          }
        }
      }
      
      // Process remaining statements after trigger
      const remaining = sections[1].split(/DELIMITER\s+;/i)[1];
      if (remaining) {
        const statements = remaining
          .split(';')
          .map(s => s.trim())
          .filter(s => s && !s.startsWith('--') && s.length > 5);
        
        for (const stmt of statements) {
          try {
            await connection.query(stmt);
            console.log('✓ Executed statement');
          } catch (error) {
            console.error('Error executing:', stmt.substring(0, 100));
            throw error;
          }
        }
      }
    }

    console.log('✅ Migration applied successfully!');
    
    // Verify the changes
    const [permissions] = await connection.execute(`
      SELECT id, name, description FROM permissions WHERE id IN ('p065', 'p066')
    `);
    
    console.log('\n📋 Attendance Permissions:');
    permissions.forEach(p => {
      console.log(`  ${p.id}: ${p.name} - ${p.description}`);
    });

    const [rolePerms] = await connection.execute(`
      SELECT r.name as role_name, p.name as permission_name
      FROM role_permissions rp
      JOIN roles r ON rp.role_id = r.id
      JOIN permissions p ON rp.permission_id = p.id
      WHERE p.id IN ('p065', 'p066')
      ORDER BY r.name, p.name
    `);
    
    console.log('\n🔐 Role Permission Assignments:');
    rolePerms.forEach(rp => {
      console.log(`  ${rp.role_name}: ${rp.permission_name}`);
    });

    const [recordCount] = await connection.execute(`
      SELECT COUNT(*) as count FROM attendance_records
    `);
    
    console.log(`\n📊 Sample attendance records created: ${recordCount[0].count}`);

    console.log('\n✨ Simplified attendance system is ready!');
    console.log('\n📝 Summary:');
    console.log('  - has_attendance (p065): Users are auto-marked present on first activity');
    console.log('  - see_attendance (p066): Users can view and update attendance records');
    console.log('  - Trigger created: auto_mark_attendance_on_first_activity');
    console.log('  - View created: attendance_summary');

  } catch (error) {
    console.error('❌ Error applying migration:', error.message);
    console.error(error);
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
      console.log('\n🔌 Database connection closed');
    }
  }
}

applyMigration();
