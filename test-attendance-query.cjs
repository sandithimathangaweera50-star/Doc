const mysql = require('mysql2/promise');
require('dotenv').config();

async function testQuery() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'lolc'
  });

  console.log('Testing attendance queries...\n');
  
  // 1. Check if records exist
  const [records] = await connection.execute(`SELECT COUNT(*) as count FROM attendance_records`);
  console.log(`Total attendance records: ${records[0].count}`);
  
  // 2. Test the exact query from the endpoint
  const userId = '550e8400-e29b-41d4-a716-446655440000'; // admin user
  
  // Check permissions
  const [permissions] = await connection.execute(`
    SELECT COUNT(*) as has_permission
    FROM user_roles ur
    JOIN role_permissions rp ON ur.role_id = rp.role_id
    WHERE ur.user_id = ? AND rp.permission_id = 'p066'
  `, [userId]);
  
  console.log(`\nUser has see_attendance permission: ${permissions[0].has_permission > 0 ? 'YES' : 'NO'}`);
  
  if (permissions[0].has_permission === 0) {
    console.log('❌ User does not have see_attendance permission!');
    await connection.end();
    return;
  }
  
  // 3. Test records query
  const startDate = '2025-11-09';
  const endDate = '2025-11-16';
  
  const [recordsQuery] = await connection.execute(`
    SELECT 
      ar.id,
      ar.user_id,
      ar.attendance_date,
      ar.status,
      ar.first_activity_time,
      ar.last_activity_time,
      ar.total_activities,
      ar.notes,
      ar.updated_by,
      ar.updated_at_custom as updated_at,
      ar.created_at,
      up.full_name as user_name,
      up.email as user_email,
      up.organizational_level,
      t.name as team_name,
      b.name as branch_name,
      z.name as zone_name,
      updater.full_name as updated_by_name,
      DAYNAME(ar.attendance_date) as day_name
    FROM attendance_records ar
    JOIN user_profiles up ON ar.user_id = up.id
    LEFT JOIN teams t ON up.team_id = t.id
    LEFT JOIN branches b ON up.branch_id = b.id
    LEFT JOIN zones z ON up.zone_id = z.id
    LEFT JOIN user_profiles updater ON ar.updated_by = updater.id
    WHERE 1=1 AND ar.attendance_date >= ? AND ar.attendance_date <= ?
    ORDER BY ar.attendance_date DESC, up.full_name ASC
    LIMIT 50 OFFSET 0
  `, [startDate, endDate]);
  
  console.log(`\nRecords found with date filter (${startDate} to ${endDate}): ${recordsQuery.length}`);
  
  if (recordsQuery.length > 0) {
    console.log('\nSample records:');
    console.table(recordsQuery.slice(0, 5).map(r => ({
      date: r.attendance_date,
      user: r.user_name,
      status: r.status,
      activities: r.total_activities
    })));
  } else {
    console.log('\n❌ No records found! Checking without date filter...');
    
    const [allRecords] = await connection.execute(`
      SELECT 
        ar.attendance_date,
        up.full_name,
        ar.status,
        ar.total_activities
      FROM attendance_records ar
      JOIN user_profiles up ON ar.user_id = up.id
      ORDER BY ar.attendance_date DESC
    `);
    
    console.log(`Records without filter: ${allRecords.length}`);
    if (allRecords.length > 0) {
      console.log('\nAll records:');
      console.table(allRecords);
    }
  }
  
  await connection.end();
}

testQuery().catch(console.error);
