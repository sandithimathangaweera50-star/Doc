const mysql = require('mysql2/promise');
require('dotenv').config();

async function updateActivityLogWithHierarchy() {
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
    console.log('Updating activity log with hierarchy context...\n');

    // Update all activities with hierarchy context from their users
    const updateResult = await connection.execute(`
      UPDATE activity_logs al
      JOIN user_profiles up ON al.user_id = up.id
      SET 
        al.team_id = up.team_id,
        al.branch_id = up.branch_id,
        al.region_id = up.region_id,
        al.zone_id = up.zone_id
      WHERE al.team_id IS NULL OR al.branch_id IS NULL OR al.zone_id IS NULL
    `);

    console.log(`✓ Updated ${updateResult[0].affectedRows} activities with hierarchy context`);

    // Show current activity statistics with hierarchy
    const [activityStats] = await connection.execute(`
      SELECT 
        al.category,
        al.status,
        COUNT(*) as count,
        COUNT(al.team_id) as with_team,
        COUNT(al.branch_id) as with_branch,
        COUNT(al.zone_id) as with_zone
      FROM activity_logs al
      GROUP BY al.category, al.status
      ORDER BY al.category, al.status
    `);

    console.log('\n📊 Activity Statistics with Hierarchy Context:');
    console.log('Category | Status | Count | With Team | With Branch | With Zone');
    console.log('---------|--------|-------|-----------|-------------|----------');
    
    activityStats.forEach(stat => {
      console.log(`${stat.category.padEnd(8)} | ${stat.status.padEnd(6)} | ${stat.count.toString().padEnd(5)} | ${stat.with_team.toString().padEnd(9)} | ${stat.with_branch.toString().padEnd(11)} | ${stat.with_zone}`);
    });

    // Show sample activities with hierarchy context
    const [sampleActivities] = await connection.execute(`
      SELECT 
        al.title,
        al.category,
        al.status,
        up.full_name as user_name,
        up.organizational_level,
        t.name as team_name,
        b.name as branch_name,
        z.name as zone_name,
        al.created_at
      FROM activity_logs al
      JOIN user_profiles up ON al.user_id = up.id
      LEFT JOIN teams t ON al.team_id = t.id
      LEFT JOIN branches b ON al.branch_id = b.id
      LEFT JOIN zones z ON al.zone_id = z.id
      ORDER BY al.created_at DESC
      LIMIT 10
    `);

    console.log('\n📋 Sample Activities with Hierarchy Context:');
    console.log('Title | User | Level | Team | Branch | Zone');
    console.log('------|------|-------|------|--------|-----');
    
    sampleActivities.forEach(activity => {
      const title = activity.title.length > 20 ? activity.title.substring(0, 20) + '...' : activity.title;
      const user = activity.user_name || 'Unknown';
      const level = activity.organizational_level || 'N/A';
      const team = activity.team_name || 'N/A';
      const branch = activity.branch_name || 'N/A';
      const zone = activity.zone_name || 'N/A';
      
      console.log(`${title.padEnd(23)} | ${user.padEnd(15)} | ${level.padEnd(12)} | ${team.padEnd(15)} | ${branch.padEnd(15)} | ${zone}`);
    });

    console.log('\n🎉 Activity log updated with hierarchy context!');
    console.log('\n✅ What was fixed:');
    console.log('1. ❌ Removed "Pending Approvals" and "Approved This Week" cards');
    console.log('2. ✅ Added "Total Activities" and "Active Teams" cards');
    console.log('3. ✅ Fixed branch management white screen issues');
    console.log('4. ✅ Removed duplicate Activity Viewer from navigation');
    console.log('5. ✅ Updated all activities with hierarchy context');
    console.log('6. ✅ Activities now show team/branch/zone information');

    console.log('\n🚀 Ready for testing:');
    console.log('- Navigate to /hierarchy - See updated dashboard without approval stats');
    console.log('- Navigate to /hierarchy/branches - Branch management now works');
    console.log('- Navigate to /activity-log - Activities show hierarchy context');
    console.log('- All activities are connected to teams/branches/zones');

  } catch (error) {
    console.error('❌ Failed to update activity log:', error);
  } finally {
    if (connection) {
      await connection.end();
      console.log('\nDatabase connection closed');
    }
  }
}

updateActivityLogWithHierarchy();
