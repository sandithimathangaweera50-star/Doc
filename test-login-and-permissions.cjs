const http = require('http');

async function testLoginAndPermissions() {
  try {
    console.log('🔍 Testing login and permissions flow...');

    // Step 1: Login to get a real JWT token
    console.log('\n🔐 Step 1: Logging in...');
    
    const loginData = JSON.stringify({
      email: 'admin@lolc.com',
      password: 'admin123' // Default password from setup
    });

    const loginResponse = await makeAPIRequest('/api/auth/login', null, 'POST', loginData);
    const loginResult = JSON.parse(loginResponse);
    
    console.log('✅ Login successful!');
    console.log('👤 User:', loginResult.data.user.email);
    console.log('🔑 Token received:', loginResult.data.token.substring(0, 20) + '...');

    const token = loginResult.data.token;

    // Step 2: Test permissions endpoint
    console.log('\n📡 Step 2: Testing /api/reports/permissions...');
    
    const permissionsResponse = await makeAPIRequest('/api/reports/permissions', token);
    const permissionsResult = JSON.parse(permissionsResponse);
    
    console.log('✅ Permissions Response:');
    console.log(JSON.stringify(permissionsResult, null, 2));

    // Step 3: Test dashboard endpoint
    console.log('\n📈 Step 3: Testing /api/reports/dashboard...');
    
    const dashboardResponse = await makeAPIRequest('/api/reports/dashboard?startDate=2025-11-01&endDate=2025-11-14', token);
    const dashboardResult = JSON.parse(dashboardResponse);
    
    console.log('✅ Dashboard Response:');
    console.log(JSON.stringify(dashboardResult, null, 2));

    // Step 4: Check what tabs should be visible
    console.log('\n🎯 Step 4: Analyzing tab visibility...');
    
    const permissions = permissionsResult.data;
    
    console.log('📊 Permission Analysis:');
    console.log(`  - can_view_activities: ${permissions.can_view_activities}`);
    console.log(`  - can_view_performance: ${permissions.can_view_performance}`);
    console.log(`  - can_view_zones: ${permissions.can_view_zones}`);
    console.log(`  - can_view_branches: ${permissions.can_view_branches}`);
    console.log(`  - can_view_teams: ${permissions.can_view_teams}`);
    console.log(`  - can_view_advisors: ${permissions.can_view_advisors}`);
    console.log(`  - can_export: ${permissions.can_export}`);
    console.log(`  - report_scope: ${permissions.report_scope}`);

    console.log('\n🎯 Expected Tabs:');
    console.log('  ✅ Dashboard (always visible)');
    if (permissions.can_view_activities) console.log('  ✅ Activity Summary');
    if (permissions.can_view_performance) console.log('  ✅ Performance');
    if (permissions.can_view_zones) console.log('  ✅ Zone Reports');
    if (permissions.can_view_branches) console.log('  ✅ Branch Reports');
    if (permissions.can_view_teams) console.log('  ✅ Team Reports');
    if (permissions.can_view_advisors) console.log('  ✅ Advisor Reports');
    if (permissions.can_export) console.log('  ✅ Export Center');

  } catch (error) {
    console.error('❌ Error:', error.message);
    if (error.message.includes('ECONNREFUSED')) {
      console.log('\n💡 Tip: Make sure the backend server is running on port 3001');
      console.log('   Run: node server.cjs');
    }
  }
}

function makeAPIRequest(path, token, method = 'GET', body = null) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: 3001,
      path: path,
      method: method,
      headers: {
        'Content-Type': 'application/json'
      },
      timeout: 10000
    };

    if (token) {
      options.headers['Authorization'] = `Bearer ${token}`;
    }

    if (body) {
      options.headers['Content-Length'] = Buffer.byteLength(body);
    }

    const req = http.request(options, (res) => {
      let responseBody = '';
      
      res.on('data', (chunk) => {
        responseBody += chunk;
      });
      
      res.on('end', () => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve(responseBody);
        } else {
          reject(new Error(`HTTP ${res.statusCode}: ${responseBody}`));
        }
      });
    });

    req.on('error', (error) => {
      reject(error);
    });

    req.on('timeout', () => {
      req.destroy();
      reject(new Error('Request timeout'));
    });

    if (body) {
      req.write(body);
    }

    req.end();
  });
}

testLoginAndPermissions();
