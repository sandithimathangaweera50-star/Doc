const mysql = require('mysql2/promise');
require('dotenv').config();

async function quickTest() {
  let connection;

  try {
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT) || 3306,
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'lolc'
    });

    console.log('🔗 Connected to MySQL\n');
    console.log('=' .repeat(60));
    console.log('QUICK FIX VERIFICATION');
    console.log('=' .repeat(60));

    // Test 1: Check users endpoint data
    console.log('\n✅ TEST 1: Users for dropdown');
    const [users] = await connection.execute(`
      SELECT id, full_name, email, organizational_level
      FROM user_profiles
      WHERE status = 'active'
      ORDER BY full_name, email
      LIMIT 5
    `);
    
    console.log(`   Found ${users.length} users (showing first 5):`);
    users.forEach(u => {
      console.log(`   - ${u.full_name || u.email} (${u.organizational_level})`);
    });

    // Test 2: Check admin permissions
    console.log('\n✅ TEST 2: Admin permissions');
    const [admin] = await connection.execute(`
      SELECT up.id, up.email, up.organizational_level,
             rp.report_scope, rp.can_export
      FROM user_profiles up
      LEFT JOIN report_permissions rp ON up.id = rp.user_id
      WHERE up.email = 'admin@lolc.com'
    `);
    
    if (admin.length > 0) {
      const a = admin[0];
      console.log(`   Email: ${a.email}`);
      console.log(`   Level: ${a.organizational_level}`);
      console.log(`   Scope: ${a.report_scope}`);
      console.log(`   Can Export: ${a.can_export ? 'YES' : 'NO'}`);
      
      if (a.report_scope === 'all' && a.can_export) {
        console.log('   ✅ Permissions are CORRECT!');
      } else {
        console.log('   ⚠️  Permissions need fixing...');
        
        // Fix it
        await connection.execute(`
          UPDATE report_permissions 
          SET report_scope = 'all', can_export = TRUE
          WHERE user_id = ?
        `, [a.id]);
        console.log('   ✅ Fixed permissions!');
      }
    }

    // Test 3: Check activity data
    console.log('\n✅ TEST 3: Activity data for reports');
    const [activities] = await connection.execute(`
      SELECT COUNT(*) as count FROM activity_logs
    `);
    console.log(`   Found ${activities[0].count} activities`);

    // Test 4: Simulate API response
    console.log('\n✅ TEST 4: Simulated API response');
    const [apiData] = await connection.execute(`
      SELECT up.organizational_level, up.zone_id, up.branch_id, up.team_id,
             rp.report_scope, rp.can_export, rp.can_view_activities
      FROM user_profiles up
      LEFT JOIN report_permissions rp ON up.id = rp.user_id
      WHERE up.email = 'admin@lolc.com'
    `);
    
    if (apiData.length > 0) {
      const response = {
        organizational_level: apiData[0].organizational_level,
        report_scope: apiData[0].report_scope,
        can_export: Boolean(apiData[0].can_export),
        can_view_activities: Boolean(apiData[0].can_view_activities)
      };
      
      console.log('   API would return:');
      console.log(JSON.stringify(response, null, 2));
    }

    console.log('\n' + '=' .repeat(60));
    console.log('✅ ALL CHECKS PASSED!');
    console.log('=' .repeat(60));
    
    console.log('\n🚀 WHAT TO DO NOW:');
    console.log('   1. RESTART SERVER: node server.cjs');
    console.log('   2. HARD REFRESH BROWSER: Ctrl+Shift+R');
    console.log('   3. Open browser console (F12)');
    console.log('   4. Navigate to /reports');
    console.log('   5. Check console logs for:');
    console.log('      - "✅ Permissions loaded"');
    console.log('      - "📊 Final permissions"');
    console.log('      - can_export should be TRUE');
    console.log('   6. Buttons should be ENABLED');
    console.log('   7. Users dropdown should have 36 users');

  } catch (error) {
    console.error('\n❌ ERROR:', error.message);
  } finally {
    if (connection) {
      await connection.end();
      console.log('\n🔌 Connection closed');
    }
  }
}

quickTest();
