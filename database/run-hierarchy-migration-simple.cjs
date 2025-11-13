const mysql = require('mysql2/promise');
require('dotenv').config();

async function runHierarchyMigration() {
  let connection;

  try {
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT) || 3306,
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'lolc',
      multipleStatements: false
    });

    console.log('Connected to MySQL database');
    console.log('Running organizational hierarchy migration...\n');

    // Step 1: Create basic tables
    console.log('Step 1: Creating basic tables...');
    
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS teams (
        id VARCHAR(36) PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        description TEXT,
        team_leader_id VARCHAR(36),
        branch_id VARCHAR(36),
        status ENUM('active', 'inactive') DEFAULT 'active',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);
    console.log('✓ Teams table created');

    await connection.execute(`
      CREATE TABLE IF NOT EXISTS branches (
        id VARCHAR(36) PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        code VARCHAR(20) UNIQUE,
        address TEXT,
        branch_manager_id VARCHAR(36),
        regional_manager_id VARCHAR(36),
        zone_id VARCHAR(36),
        status ENUM('active', 'inactive') DEFAULT 'active',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);
    console.log('✓ Branches table created');

    await connection.execute(`
      CREATE TABLE IF NOT EXISTS regions (
        id VARCHAR(36) PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        code VARCHAR(20) UNIQUE,
        regional_manager_id VARCHAR(36),
        zonal_manager_id VARCHAR(36),
        status ENUM('active', 'inactive') DEFAULT 'active',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);
    console.log('✓ Regions table created');

    await connection.execute(`
      CREATE TABLE IF NOT EXISTS team_members (
        id VARCHAR(36) PRIMARY KEY,
        team_id VARCHAR(36) NOT NULL,
        user_id VARCHAR(36) NOT NULL,
        role ENUM('advisor', 'arsm', 'assistant') DEFAULT 'advisor',
        joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        status ENUM('active', 'inactive') DEFAULT 'active',
        UNIQUE KEY unique_team_member (team_id, user_id)
      )
    `);
    console.log('✓ Team members table created');

    // Step 2: Add columns to existing tables
    console.log('\nStep 2: Adding columns to existing tables...');
    
    // Add columns to zones table
    try {
      await connection.execute(`ALTER TABLE zones ADD COLUMN zonal_manager_id VARCHAR(36)`);
      console.log('✓ Added zonal_manager_id to zones');
    } catch (e) { console.log('  - zonal_manager_id already exists in zones'); }
    
    try {
      await connection.execute(`ALTER TABLE zones ADD COLUMN general_manager_id VARCHAR(36)`);
      console.log('✓ Added general_manager_id to zones');
    } catch (e) { console.log('  - general_manager_id already exists in zones'); }
    
    try {
      await connection.execute(`ALTER TABLE zones ADD COLUMN status ENUM('active', 'inactive') DEFAULT 'active'`);
      console.log('✓ Added status to zones');
    } catch (e) { console.log('  - status already exists in zones'); }

    // Add columns to user_profiles table
    const userProfileColumns = [
      { name: 'team_id', type: 'VARCHAR(36)' },
      { name: 'branch_id', type: 'VARCHAR(36)' },
      { name: 'region_id', type: 'VARCHAR(36)' },
      { name: 'zone_id', type: 'VARCHAR(36)' },
      { name: 'organizational_level', type: "ENUM('advisor', 'arsm', 'team_leader', 'branch_manager', 'regional_manager', 'zonal_manager', 'general_manager') DEFAULT 'advisor'" },
      { name: 'reports_to', type: 'VARCHAR(36)' }
    ];

    for (const column of userProfileColumns) {
      try {
        await connection.execute(`ALTER TABLE user_profiles ADD COLUMN ${column.name} ${column.type}`);
        console.log(`✓ Added ${column.name} to user_profiles`);
      } catch (e) { 
        console.log(`  - ${column.name} already exists in user_profiles`); 
      }
    }

    // Add columns to activity_logs table
    const activityColumns = [
      { name: 'team_id', type: 'VARCHAR(36)' },
      { name: 'branch_id', type: 'VARCHAR(36)' },
      { name: 'region_id', type: 'VARCHAR(36)' },
      { name: 'zone_id', type: 'VARCHAR(36)' }
    ];

    for (const column of activityColumns) {
      try {
        await connection.execute(`ALTER TABLE activity_logs ADD COLUMN ${column.name} ${column.type}`);
        console.log(`✓ Added ${column.name} to activity_logs`);
      } catch (e) { 
        console.log(`  - ${column.name} already exists in activity_logs`); 
      }
    }

    // Step 3: Insert permissions and roles
    console.log('\nStep 3: Inserting permissions and roles...');
    
    const permissions = [
      ['p038', 'hierarchy.view_own_team', 'View own team members and their activities', 'Hierarchy Management'],
      ['p039', 'hierarchy.view_branch_teams', 'View all teams within own branch', 'Hierarchy Management'],
      ['p040', 'hierarchy.view_region_branches', 'View all branches within own region', 'Hierarchy Management'],
      ['p041', 'hierarchy.view_zone_regions', 'View all regions within own zone', 'Hierarchy Management'],
      ['p042', 'hierarchy.view_all', 'View entire organizational hierarchy', 'Hierarchy Management'],
      ['p043', 'hierarchy.manage_teams', 'Manage teams and team assignments', 'Hierarchy Management'],
      ['p044', 'hierarchy.manage_branches', 'Manage branches and branch assignments', 'Hierarchy Management'],
      ['p045', 'hierarchy.manage_regions', 'Manage regions and regional assignments', 'Hierarchy Management'],
      ['p046', 'hierarchy.manage_zones', 'Manage zones and zonal assignments', 'Hierarchy Management'],
      ['p047', 'activities.approve_team', 'Approve activities for team members', 'Activity Management'],
      ['p048', 'activities.approve_branch', 'Approve activities for branch members', 'Activity Management'],
      ['p049', 'activities.approve_region', 'Approve activities for regional members', 'Activity Management'],
      ['p050', 'activities.approve_zone', 'Approve activities for zonal members', 'Activity Management']
    ];

    for (const [id, name, description, category] of permissions) {
      await connection.execute(`
        INSERT IGNORE INTO permissions (id, name, description, category) VALUES (?, ?, ?, ?)
      `, [id, name, description, category]);
    }
    console.log(`✓ ${permissions.length} hierarchy permissions inserted`);

    // Insert role levels
    const roleLevels = [
      ['rl007', 7, 'General Manager', 'Highest level with complete system access'],
      ['rl006', 6, 'Zonal Manager', 'Zone-level management with multi-regional oversight'],
      ['rl005', 5, 'Regional Manager', 'Regional-level management with multi-branch oversight'],
      ['rl004', 4, 'Branch Manager', 'Branch-level management with team oversight'],
      ['rl003', 3, 'Team Leader', 'Team leadership with advisor management'],
      ['rl002', 2, 'ARSM', 'Assistant Regional Sales Manager'],
      ['rl001', 1, 'Advisor', 'Front-line advisor role']
    ];

    for (const [id, level_number, name, description] of roleLevels) {
      await connection.execute(`
        INSERT IGNORE INTO role_levels (id, level_number, name, description) VALUES (?, ?, ?, ?)
      `, [id, level_number, name, description]);
    }
    console.log(`✓ ${roleLevels.length} role levels inserted`);

    // Insert organizational roles
    const roles = [
      ['r007', 'General Manager', 'General Manager with complete organizational oversight', 'rl007', 1],
      ['r008', 'Zonal Manager', 'Zonal Manager with zone-wide oversight', 'rl006', 1],
      ['r009', 'Regional Manager', 'Regional Manager with regional oversight', 'rl005', 1],
      ['r010', 'Branch Manager', 'Branch Manager with branch-level oversight', 'rl004', 1],
      ['r011', 'Team Leader', 'Team Leader with team management responsibilities', 'rl003', 1],
      ['r012', 'ARSM', 'Assistant Regional Sales Manager', 'rl002', 1],
      ['r013', 'Advisor', 'Front-line advisor role', 'rl001', 1]
    ];

    for (const [id, name, description, level_id, is_system_role] of roles) {
      await connection.execute(`
        INSERT IGNORE INTO roles (id, name, description, level_id, is_system_role) VALUES (?, ?, ?, ?, ?)
      `, [id, name, description, level_id, is_system_role]);
    }
    console.log(`✓ ${roles.length} organizational roles inserted`);

    // Step 4: Insert sample data
    console.log('\nStep 4: Inserting sample data...');
    
    // Sample zones
    await connection.execute(`
      INSERT IGNORE INTO zones (id, name, description) VALUES
      ('zone_north', 'North Zone', 'Northern region operations'),
      ('zone_south', 'South Zone', 'Southern region operations'),
      ('zone_east', 'East Zone', 'Eastern region operations'),
      ('zone_west', 'West Zone', 'Western region operations')
    `);
    console.log('✓ Sample zones inserted');

    // Sample regions
    await connection.execute(`
      INSERT IGNORE INTO regions (id, name, code) VALUES
      ('region_north_1', 'North Region 1', 'NR01'),
      ('region_north_2', 'North Region 2', 'NR02'),
      ('region_south_1', 'South Region 1', 'SR01'),
      ('region_south_2', 'South Region 2', 'SR02')
    `);
    console.log('✓ Sample regions inserted');

    // Sample branches
    await connection.execute(`
      INSERT IGNORE INTO branches (id, name, code, address, zone_id) VALUES
      ('branch_001', 'Main Branch North', 'MBN001', '123 Main St, North City', 'zone_north'),
      ('branch_002', 'Central Branch North', 'CBN002', '456 Central Ave, North City', 'zone_north'),
      ('branch_003', 'Main Branch South', 'MBS003', '789 Main St, South City', 'zone_south'),
      ('branch_004', 'Central Branch South', 'CBS004', '321 Central Ave, South City', 'zone_south')
    `);
    console.log('✓ Sample branches inserted');

    // Sample teams
    await connection.execute(`
      INSERT IGNORE INTO teams (id, name, description, branch_id) VALUES
      ('team_001', 'Alpha Team', 'High-performance sales team', 'branch_001'),
      ('team_002', 'Beta Team', 'Customer acquisition specialists', 'branch_001'),
      ('team_003', 'Gamma Team', 'Regional expansion team', 'branch_002'),
      ('team_004', 'Delta Team', 'Digital transformation team', 'branch_003')
    `);
    console.log('✓ Sample teams inserted');

    console.log('\n🎉 Organizational hierarchy migration completed successfully!');
    console.log('\nNext steps:');
    console.log('1. Test the database structure');
    console.log('2. Test the API endpoints');
    console.log('3. Integrate with frontend components');

  } catch (error) {
    console.error('❌ Migration failed:', error);
  } finally {
    if (connection) {
      await connection.end();
      console.log('\nDatabase connection closed');
    }
  }
}

runHierarchyMigration();
