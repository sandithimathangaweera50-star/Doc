const mysql = require('mysql2/promise');
require('dotenv').config();

async function createHierarchyViews() {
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
    console.log('Creating hierarchy views...\n');

    // Create team hierarchy view
    await connection.execute(`
      CREATE OR REPLACE VIEW team_hierarchy_view AS
      SELECT 
        t.id as team_id,
        t.name as team_name,
        t.description as team_description,
        tl.id as team_leader_id,
        tl.full_name as team_leader_name,
        tl.email as team_leader_email,
        b.id as branch_id,
        b.name as branch_name,
        bm.id as branch_manager_id,
        bm.full_name as branch_manager_name,
        COUNT(tm.user_id) as team_member_count
      FROM teams t
      LEFT JOIN user_profiles tl ON t.team_leader_id = tl.id
      LEFT JOIN branches b ON t.branch_id = b.id
      LEFT JOIN user_profiles bm ON b.branch_manager_id = bm.id
      LEFT JOIN team_members tm ON t.id = tm.team_id AND tm.status = 'active'
      WHERE t.status = 'active'
      GROUP BY t.id, t.name, t.description, tl.id, tl.full_name, tl.email, 
               b.id, b.name, bm.id, bm.full_name
    `);
    console.log('✓ Team hierarchy view created');

    // Create branch hierarchy view
    await connection.execute(`
      CREATE OR REPLACE VIEW branch_hierarchy_view AS
      SELECT 
        b.id as branch_id,
        b.name as branch_name,
        b.code as branch_code,
        b.address as branch_address,
        bm.id as branch_manager_id,
        bm.full_name as branch_manager_name,
        bm.email as branch_manager_email,
        r.id as region_id,
        r.name as region_name,
        rm.id as regional_manager_id,
        rm.full_name as regional_manager_name,
        z.id as zone_id,
        z.name as zone_name,
        zm.id as zonal_manager_id,
        zm.full_name as zonal_manager_name,
        COUNT(DISTINCT t.id) as team_count,
        COUNT(DISTINCT tm.user_id) as total_members
      FROM branches b
      LEFT JOIN user_profiles bm ON b.branch_manager_id = bm.id
      LEFT JOIN regions r ON b.regional_manager_id = r.regional_manager_id
      LEFT JOIN user_profiles rm ON r.regional_manager_id = rm.id
      LEFT JOIN zones z ON b.zone_id = z.id
      LEFT JOIN user_profiles zm ON z.zonal_manager_id = zm.id
      LEFT JOIN teams t ON b.id = t.branch_id AND t.status = 'active'
      LEFT JOIN team_members tm ON t.id = tm.team_id AND tm.status = 'active'
      WHERE b.status = 'active'
      GROUP BY b.id, b.name, b.code, b.address, bm.id, bm.full_name, bm.email,
               r.id, r.name, rm.id, rm.full_name, z.id, z.name, zm.id, zm.full_name
    `);
    console.log('✓ Branch hierarchy view created');

    // Create user hierarchy view
    await connection.execute(`
      CREATE OR REPLACE VIEW user_hierarchy_view AS
      SELECT 
        up.id,
        up.email,
        up.full_name,
        up.organizational_level,
        up.status,
        up.employee_code,
        t.id as team_id,
        t.name as team_name,
        b.id as branch_id,
        b.name as branch_name,
        r.id as region_id,
        r.name as region_name,
        z.id as zone_id,
        z.name as zone_name,
        manager.full_name as manager_name,
        tm.role as team_role
      FROM user_profiles up
      LEFT JOIN teams t ON up.team_id = t.id
      LEFT JOIN branches b ON up.branch_id = b.id
      LEFT JOIN regions r ON up.region_id = r.id
      LEFT JOIN zones z ON up.zone_id = z.id
      LEFT JOIN user_profiles manager ON up.reports_to = manager.id
      LEFT JOIN team_members tm ON up.id = tm.user_id AND tm.status = 'active'
      WHERE up.status = 'active'
    `);
    console.log('✓ User hierarchy view created');

    console.log('\n🎉 All hierarchy views created successfully!');

  } catch (error) {
    console.error('❌ Failed to create views:', error);
  } finally {
    if (connection) {
      await connection.end();
      console.log('Database connection closed');
    }
  }
}

createHierarchyViews();
