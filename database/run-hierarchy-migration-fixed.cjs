const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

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
      multipleStatements: false
    });

    console.log('Connected to MySQL database');

    // Execute migration statements in correct order
    const migrationStatements = [
      // 1. Create teams table
      `CREATE TABLE IF NOT EXISTS teams (
        id VARCHAR(36) PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        description TEXT,
        team_leader_id VARCHAR(36),
        branch_id VARCHAR(36),
        status ENUM('active', 'inactive') DEFAULT 'active',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_teams_leader (team_leader_id),
        INDEX idx_teams_branch (branch_id),
        INDEX idx_teams_status (status)
      )`,

      // 2. Create branches table
      `CREATE TABLE IF NOT EXISTS branches (
        id VARCHAR(36) PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        code VARCHAR(20) UNIQUE,
        address TEXT,
        branch_manager_id VARCHAR(36),
        regional_manager_id VARCHAR(36),
        zone_id VARCHAR(36),
        status ENUM('active', 'inactive') DEFAULT 'active',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_branches_manager (branch_manager_id),
        INDEX idx_branches_regional (regional_manager_id),
        INDEX idx_branches_zone (zone_id),
        INDEX idx_branches_code (code),
        INDEX idx_branches_status (status)
      )`,

      // 3. Create regions table
      `CREATE TABLE IF NOT EXISTS regions (
        id VARCHAR(36) PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        code VARCHAR(20) UNIQUE,
        regional_manager_id VARCHAR(36),
        zonal_manager_id VARCHAR(36),
        status ENUM('active', 'inactive') DEFAULT 'active',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_regions_manager (regional_manager_id),
        INDEX idx_regions_zonal (zonal_manager_id),
        INDEX idx_regions_code (code),
        INDEX idx_regions_status (status)
      )`,

      // 4. Update zones table to include managers and status
      `ALTER TABLE zones 
       ADD COLUMN IF NOT EXISTS zonal_manager_id VARCHAR(36),
       ADD COLUMN IF NOT EXISTS general_manager_id VARCHAR(36),
       ADD COLUMN IF NOT EXISTS status ENUM('active', 'inactive') DEFAULT 'active'`,

      // 5. Add indexes to zones table
      `CREATE INDEX IF NOT EXISTS idx_zones_zonal_manager ON zones (zonal_manager_id)`,
      `CREATE INDEX IF NOT EXISTS idx_zones_general_manager ON zones (general_manager_id)`,
      `CREATE INDEX IF NOT EXISTS idx_zones_status ON zones (status)`,

      // 6. Update user_profiles table with hierarchy fields
      `ALTER TABLE user_profiles 
       ADD COLUMN IF NOT EXISTS team_id VARCHAR(36),
       ADD COLUMN IF NOT EXISTS branch_id VARCHAR(36),
       ADD COLUMN IF NOT EXISTS region_id VARCHAR(36),
       ADD COLUMN IF NOT EXISTS zone_id VARCHAR(36),
       ADD COLUMN IF NOT EXISTS organizational_level ENUM('advisor', 'arsm', 'team_leader', 'branch_manager', 'regional_manager', 'zonal_manager', 'general_manager') DEFAULT 'advisor',
       ADD COLUMN IF NOT EXISTS reports_to VARCHAR(36)`,

      // 7. Add indexes to user_profiles
      `CREATE INDEX IF NOT EXISTS idx_user_profiles_team ON user_profiles (team_id)`,
      `CREATE INDEX IF NOT EXISTS idx_user_profiles_branch ON user_profiles (branch_id)`,
      `CREATE INDEX IF NOT EXISTS idx_user_profiles_region ON user_profiles (region_id)`,
      `CREATE INDEX IF NOT EXISTS idx_user_profiles_zone ON user_profiles (zone_id)`,
      `CREATE INDEX IF NOT EXISTS idx_user_profiles_level ON user_profiles (organizational_level)`,
      `CREATE INDEX IF NOT EXISTS idx_user_profiles_reports_to ON user_profiles (reports_to)`,

      // 8. Create team_members table
      `CREATE TABLE IF NOT EXISTS team_members (
        id VARCHAR(36) PRIMARY KEY,
        team_id VARCHAR(36) NOT NULL,
        user_id VARCHAR(36) NOT NULL,
        role ENUM('advisor', 'arsm', 'assistant') DEFAULT 'advisor',
        joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        status ENUM('active', 'inactive') DEFAULT 'active',
        UNIQUE KEY unique_team_member (team_id, user_id),
        INDEX idx_team_members_team (team_id),
        INDEX idx_team_members_user (user_id),
        INDEX idx_team_members_role (role),
        INDEX idx_team_members_status (status)
      )`,

      // 9. Add foreign key constraints after all tables are created
      `ALTER TABLE teams ADD CONSTRAINT IF NOT EXISTS fk_teams_leader 
       FOREIGN KEY (team_leader_id) REFERENCES user_profiles(id) ON DELETE SET NULL`,
      
      `ALTER TABLE teams ADD CONSTRAINT IF NOT EXISTS fk_teams_branch 
       FOREIGN KEY (branch_id) REFERENCES branches(id) ON DELETE SET NULL`,

      `ALTER TABLE branches ADD CONSTRAINT IF NOT EXISTS fk_branches_manager 
       FOREIGN KEY (branch_manager_id) REFERENCES user_profiles(id) ON DELETE SET NULL`,
       
      `ALTER TABLE branches ADD CONSTRAINT IF NOT EXISTS fk_branches_regional 
       FOREIGN KEY (regional_manager_id) REFERENCES user_profiles(id) ON DELETE SET NULL`,
       
      `ALTER TABLE branches ADD CONSTRAINT IF NOT EXISTS fk_branches_zone 
       FOREIGN KEY (zone_id) REFERENCES zones(id) ON DELETE SET NULL`,

      `ALTER TABLE regions ADD CONSTRAINT IF NOT EXISTS fk_regions_manager 
       FOREIGN KEY (regional_manager_id) REFERENCES user_profiles(id) ON DELETE SET NULL`,
       
      `ALTER TABLE regions ADD CONSTRAINT IF NOT EXISTS fk_regions_zonal 
       FOREIGN KEY (zonal_manager_id) REFERENCES user_profiles(id) ON DELETE SET NULL`,

      `ALTER TABLE zones ADD CONSTRAINT IF NOT EXISTS fk_zones_zonal_manager 
       FOREIGN KEY (zonal_manager_id) REFERENCES user_profiles(id) ON DELETE SET NULL`,
       
      `ALTER TABLE zones ADD CONSTRAINT IF NOT EXISTS fk_zones_general_manager 
       FOREIGN KEY (general_manager_id) REFERENCES user_profiles(id) ON DELETE SET NULL`,

      `ALTER TABLE user_profiles ADD CONSTRAINT IF NOT EXISTS fk_user_profiles_team 
       FOREIGN KEY (team_id) REFERENCES teams(id) ON DELETE SET NULL`,
       
      `ALTER TABLE user_profiles ADD CONSTRAINT IF NOT EXISTS fk_user_profiles_branch 
       FOREIGN KEY (branch_id) REFERENCES branches(id) ON DELETE SET NULL`,
       
      `ALTER TABLE user_profiles ADD CONSTRAINT IF NOT EXISTS fk_user_profiles_region 
       FOREIGN KEY (region_id) REFERENCES regions(id) ON DELETE SET NULL`,
       
      `ALTER TABLE user_profiles ADD CONSTRAINT IF NOT EXISTS fk_user_profiles_zone 
       FOREIGN KEY (zone_id) REFERENCES zones(id) ON DELETE SET NULL`,
       
      `ALTER TABLE user_profiles ADD CONSTRAINT IF NOT EXISTS fk_user_profiles_reports_to 
       FOREIGN KEY (reports_to) REFERENCES user_profiles(id) ON DELETE SET NULL`,

      `ALTER TABLE team_members ADD CONSTRAINT IF NOT EXISTS fk_team_members_team 
       FOREIGN KEY (team_id) REFERENCES teams(id) ON DELETE CASCADE`,
       
      `ALTER TABLE team_members ADD CONSTRAINT IF NOT EXISTS fk_team_members_user 
       FOREIGN KEY (user_id) REFERENCES user_profiles(id) ON DELETE CASCADE`,

      // 10. Update activity_logs table with hierarchy context
      `ALTER TABLE activity_logs
       ADD COLUMN IF NOT EXISTS team_id VARCHAR(36),
       ADD COLUMN IF NOT EXISTS branch_id VARCHAR(36),
       ADD COLUMN IF NOT EXISTS region_id VARCHAR(36),
       ADD COLUMN IF NOT EXISTS zone_id VARCHAR(36)`,

      // 11. Add indexes to activity_logs
      `CREATE INDEX IF NOT EXISTS idx_activity_logs_team ON activity_logs (team_id)`,
      `CREATE INDEX IF NOT EXISTS idx_activity_logs_branch ON activity_logs (branch_id)`,
      `CREATE INDEX IF NOT EXISTS idx_activity_logs_region ON activity_logs (region_id)`,
      `CREATE INDEX IF NOT EXISTS idx_activity_logs_zone ON activity_logs (zone_id)`,

      // 12. Add foreign key constraints to activity_logs
      `ALTER TABLE activity_logs ADD CONSTRAINT IF NOT EXISTS fk_activity_logs_team 
       FOREIGN KEY (team_id) REFERENCES teams(id) ON DELETE SET NULL`,
       
      `ALTER TABLE activity_logs ADD CONSTRAINT IF NOT EXISTS fk_activity_logs_branch 
       FOREIGN KEY (branch_id) REFERENCES branches(id) ON DELETE SET NULL`,
       
      `ALTER TABLE activity_logs ADD CONSTRAINT IF NOT EXISTS fk_activity_logs_region 
       FOREIGN KEY (region_id) REFERENCES regions(id) ON DELETE SET NULL`,
       
      `ALTER TABLE activity_logs ADD CONSTRAINT IF NOT EXISTS fk_activity_logs_zone 
       FOREIGN KEY (zone_id) REFERENCES zones(id) ON DELETE SET NULL`
    ];

    console.log('Running organizational hierarchy migration...');

    let successCount = 0;
    let errorCount = 0;

    for (let i = 0; i < migrationStatements.length; i++) {
      const statement = migrationStatements[i];
      
      try {
        await connection.execute(statement);
        successCount++;
        console.log(`✓ Statement ${i + 1}/${migrationStatements.length} executed successfully`);
      } catch (error) {
        errorCount++;
        console.error(`✗ Error executing statement ${i + 1}:`, error.message);
        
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

    // Insert hierarchy permissions
    console.log('\nInserting hierarchy permissions...');
    await insertHierarchyPermissions(connection);

    // Insert organizational roles
    console.log('\nInserting organizational roles...');
    await insertOrganizationalRoles(connection);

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

async function insertHierarchyPermissions(connection) {
  try {
    const permissions = [
      { id: 'p038', name: 'hierarchy.view_own_team', description: 'View own team members and their activities', category: 'Hierarchy Management' },
      { id: 'p039', name: 'hierarchy.view_branch_teams', description: 'View all teams within own branch', category: 'Hierarchy Management' },
      { id: 'p040', name: 'hierarchy.view_region_branches', description: 'View all branches within own region', category: 'Hierarchy Management' },
      { id: 'p041', name: 'hierarchy.view_zone_regions', description: 'View all regions within own zone', category: 'Hierarchy Management' },
      { id: 'p042', name: 'hierarchy.view_all', description: 'View entire organizational hierarchy', category: 'Hierarchy Management' },
      { id: 'p043', name: 'hierarchy.manage_teams', description: 'Manage teams and team assignments', category: 'Hierarchy Management' },
      { id: 'p044', name: 'hierarchy.manage_branches', description: 'Manage branches and branch assignments', category: 'Hierarchy Management' },
      { id: 'p045', name: 'hierarchy.manage_regions', description: 'Manage regions and regional assignments', category: 'Hierarchy Management' },
      { id: 'p046', name: 'hierarchy.manage_zones', description: 'Manage zones and zonal assignments', category: 'Hierarchy Management' },
      { id: 'p047', name: 'activities.approve_team', description: 'Approve activities for team members', category: 'Activity Management' },
      { id: 'p048', name: 'activities.approve_branch', description: 'Approve activities for branch members', category: 'Activity Management' },
      { id: 'p049', name: 'activities.approve_region', description: 'Approve activities for regional members', category: 'Activity Management' },
      { id: 'p050', name: 'activities.approve_zone', description: 'Approve activities for zonal members', category: 'Activity Management' }
    ];

    for (const permission of permissions) {
      await connection.execute(`
        INSERT IGNORE INTO permissions (id, name, description, category) VALUES (?, ?, ?, ?)
      `, [permission.id, permission.name, permission.description, permission.category]);
    }

    console.log(`✓ ${permissions.length} hierarchy permissions inserted`);
  } catch (error) {
    console.error('Error inserting permissions:', error.message);
  }
}

async function insertOrganizationalRoles(connection) {
  try {
    // Insert role levels
    const roleLevels = [
      { id: 'rl007', level_number: 7, name: 'General Manager', description: 'Highest level with complete system access' },
      { id: 'rl006', level_number: 6, name: 'Zonal Manager', description: 'Zone-level management with multi-regional oversight' },
      { id: 'rl005', level_number: 5, name: 'Regional Manager', description: 'Regional-level management with multi-branch oversight' },
      { id: 'rl004', level_number: 4, name: 'Branch Manager', description: 'Branch-level management with team oversight' },
      { id: 'rl003', level_number: 3, name: 'Team Leader', description: 'Team leadership with advisor management' },
      { id: 'rl002', level_number: 2, name: 'ARSM', description: 'Assistant Regional Sales Manager' },
      { id: 'rl001', level_number: 1, name: 'Advisor', description: 'Front-line advisor role' }
    ];

    for (const level of roleLevels) {
      await connection.execute(`
        INSERT IGNORE INTO role_levels (id, level_number, name, description) VALUES (?, ?, ?, ?)
      `, [level.id, level.level_number, level.name, level.description]);
    }

    // Insert organizational roles
    const roles = [
      { id: 'r007', name: 'General Manager', description: 'General Manager with complete organizational oversight', level_id: 'rl007', is_system_role: true },
      { id: 'r008', name: 'Zonal Manager', description: 'Zonal Manager with zone-wide oversight', level_id: 'rl006', is_system_role: true },
      { id: 'r009', name: 'Regional Manager', description: 'Regional Manager with regional oversight', level_id: 'rl005', is_system_role: true },
      { id: 'r010', name: 'Branch Manager', description: 'Branch Manager with branch-level oversight', level_id: 'rl004', is_system_role: true },
      { id: 'r011', name: 'Team Leader', description: 'Team Leader with team management responsibilities', level_id: 'rl003', is_system_role: true },
      { id: 'r012', name: 'ARSM', description: 'Assistant Regional Sales Manager', level_id: 'rl002', is_system_role: true },
      { id: 'r013', name: 'Advisor', description: 'Front-line advisor role', level_id: 'rl001', is_system_role: true }
    ];

    for (const role of roles) {
      await connection.execute(`
        INSERT IGNORE INTO roles (id, name, description, level_id, is_system_role) VALUES (?, ?, ?, ?, ?)
      `, [role.id, role.name, role.description, role.level_id, role.is_system_role]);
    }

    console.log(`✓ ${roleLevels.length} role levels and ${roles.length} organizational roles inserted`);
  } catch (error) {
    console.error('Error inserting roles:', error.message);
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
