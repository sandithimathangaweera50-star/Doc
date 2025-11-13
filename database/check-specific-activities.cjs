const mysql = require('mysql2/promise');
require('dotenv').config();

async function checkSpecificActivities() {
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
    console.log('Checking specific activities from your screenshot...\n');

    // Check for the specific activities you showed
    const specificTitles = [
      'Mobile Banking App Enhancement',
      'Cross-Border Banking Solutions', 
      'Trade Finance Facility'
    ];

    console.log('Step 1: Checking specific activities from screenshot...');
    
    for (const title of specificTitles) {
      const [activities] = await connection.execute(`
        SELECT 
          al.id,
          al.title,
          al.user_id,
          up.full_name as user_name,
          up.email,
          up.organizational_level,
          t.name as team_name,
          al.category,
          al.status,
          al.created_at
        FROM activity_logs al
        LEFT JOIN user_profiles up ON al.user_id = up.id
        LEFT JOIN teams t ON al.team_id = t.id
        WHERE al.title LIKE ?
        ORDER BY al.created_at DESC
      `, [`%${title}%`]);

      if (activities.length > 0) {
        console.log(`\n📋 "${title}":`);
        activities.forEach(activity => {
          console.log(`  ID: ${activity.id}`);
          console.log(`  User ID: ${activity.user_id}`);
          console.log(`  User Name: ${activity.user_name || 'NULL'}`);
          console.log(`  Email: ${activity.email || 'NULL'}`);
          console.log(`  Level: ${activity.organizational_level || 'NULL'}`);
          console.log(`  Team: ${activity.team_name || 'NULL'}`);
          console.log(`  Created: ${activity.created_at}`);
          console.log(`  ---`);
        });
      } else {
        console.log(`\n❌ No activity found with title containing "${title}"`);
      }
    }

    // Check all activities from November 8th
    console.log('\nStep 2: All activities from Nov 8, 2025...');
    
    const [nov8Activities] = await connection.execute(`
      SELECT 
        al.title,
        up.full_name as user_name,
        up.email,
        up.organizational_level,
        t.name as team_name,
        al.category,
        al.status,
        TIME(al.created_at) as created_time
      FROM activity_logs al
      LEFT JOIN user_profiles up ON al.user_id = up.id
      LEFT JOIN teams t ON al.team_id = t.id
      WHERE DATE(al.created_at) = '2025-11-08'
      ORDER BY al.created_at DESC
    `);

    console.log(`\nFound ${nov8Activities.length} activities from Nov 8, 2025:`);
    console.log('Title | User | Email | Level | Team | Time');
    console.log('------|------|-------|-------|------|-----');
    
    nov8Activities.forEach(activity => {
      const title = activity.title.length > 25 ? activity.title.substring(0, 25) + '...' : activity.title;
      const user = (activity.user_name || 'NULL').padEnd(15);
      const email = (activity.email || 'NULL').padEnd(20);
      const level = (activity.organizational_level || 'NULL').padEnd(12);
      const team = (activity.team_name || 'NULL').padEnd(15);
      const time = activity.created_time;
      
      console.log(`${title.padEnd(28)} | ${user} | ${email} | ${level} | ${team} | ${time}`);
    });

    // Check what the API endpoint returns
    console.log('\nStep 3: Testing API endpoint response...');
    
    const [apiResponse] = await connection.execute(`
      SELECT 
        al.*,
        up.full_name as user_name,
        up.email as user_email,
        up.employee_code,
        up.organizational_level,
        t.name as team_name,
        b.name as branch_name,
        z.name as zone_name,
        r.name as region_name
      FROM activity_logs al
      JOIN user_profiles up ON al.user_id = up.id
      LEFT JOIN teams t ON al.team_id = t.id
      LEFT JOIN branches b ON al.branch_id = b.id
      LEFT JOIN zones z ON al.zone_id = z.id
      LEFT JOIN regions r ON al.region_id = r.id
      WHERE DATE(al.created_at) = '2025-11-08'
      ORDER BY al.created_at DESC
      LIMIT 5
    `);

    console.log('\nAPI Response Sample (what frontend should receive):');
    apiResponse.forEach((activity, index) => {
      console.log(`\n${index + 1}. ${activity.title}`);
      console.log(`   user_name: "${activity.user_name}"`);
      console.log(`   user_email: "${activity.user_email}"`);
      console.log(`   team_name: "${activity.team_name}"`);
      console.log(`   organizational_level: "${activity.organizational_level}"`);
    });

    // Check if there are any admin users still in the system
    console.log('\nStep 4: Checking for admin users in system...');
    
    const [adminUsers] = await connection.execute(`
      SELECT id, full_name, email, organizational_level
      FROM user_profiles 
      WHERE full_name LIKE '%Administrator%' 
         OR full_name LIKE '%System%' 
         OR email = 'admin@lolc.com'
    `);

    console.log(`Found ${adminUsers.length} admin users:`);
    adminUsers.forEach(user => {
      console.log(`  - ${user.full_name} (${user.email}) - ${user.organizational_level}`);
    });

    console.log('\n🔍 Diagnosis:');
    if (nov8Activities.length > 0) {
      const nullUsers = nov8Activities.filter(a => !a.user_name || a.user_name === 'NULL');
      if (nullUsers.length > 0) {
        console.log(`❌ ${nullUsers.length} activities have NULL user names`);
        console.log('   This indicates user_id references are broken');
      } else {
        console.log('✅ All Nov 8 activities have proper user names in database');
        console.log('   The issue might be in frontend caching or API response');
      }
    }

    console.log('\n💡 Recommendations:');
    console.log('1. Clear browser cache and refresh the Activity Log page');
    console.log('2. Check browser developer tools for API response');
    console.log('3. Verify the API endpoint is returning correct data');
    console.log('4. Check if frontend is using cached data');

  } catch (error) {
    console.error('❌ Failed to check specific activities:', error);
  } finally {
    if (connection) {
      await connection.end();
      console.log('\nDatabase connection closed');
    }
  }
}

checkSpecificActivities();
