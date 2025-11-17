const mysql = require('mysql2/promise');
require('dotenv').config();

async function checkUserOrgLevel() {
  let connection;

  try {
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT) || 3306,
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'lolc'
    });

    console.log('🔍 Checking Super Admin organizational level...');

    // Get user info
    const [users] = await connection.execute(`
      SELECT id, email, organizational_level, zone_id, branch_id, team_id, region_id
      FROM user_profiles 
      WHERE email = 'admin@lolc.com'
    `);

    if (users.length === 0) {
      console.error('❌ User admin@lolc.com not found!');
      return;
    }

    const user = users[0];
    console.log('👤 User Details:');
    console.log(`  ID: ${user.id}`);
    console.log(`  Email: ${user.email}`);
    console.log(`  Organizational Level: ${user.organizational_level}`);
    console.log(`  Zone ID: ${user.zone_id}`);
    console.log(`  Branch ID: ${user.branch_id}`);
    console.log(`  Team ID: ${user.team_id}`);
    console.log(`  Region ID: ${user.region_id}`);

    // Check what scope this would give
    let scope = 'own';
    switch (user.organizational_level) {
      case 'general_manager': scope = 'all'; break;
      case 'zonal_manager': scope = 'zone'; break;
      case 'regional_manager': scope = 'region'; break;
      case 'branch_manager': scope = 'branch'; break;
      case 'team_leader': scope = 'team'; break;
      default: scope = 'own';
    }

    console.log(`\n📊 Calculated scope based on org level: ${scope}`);

    // If organizational level is not set properly, update it
    if (!user.organizational_level || user.organizational_level === 'advisor') {
      console.log('\n🔧 Updating Super Admin organizational level to general_manager...');
      
      await connection.execute(`
        UPDATE user_profiles 
        SET organizational_level = 'general_manager'
        WHERE email = 'admin@lolc.com'
      `);
      
      console.log('✅ Updated organizational level to general_manager');
      console.log('📊 New scope: all');
    }

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

checkUserOrgLevel();
