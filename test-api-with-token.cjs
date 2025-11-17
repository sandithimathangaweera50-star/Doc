const http = require('http');
const mysql = require('mysql2/promise');
require('dotenv').config();

async function testAPIWithToken() {
  let connection;

  try {
    // First, get a valid token by simulating login
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT) || 3306,
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'lolc'
    });

    console.log('🔍 Testing API with actual token...');

    // Get user info to simulate token creation
    const [users] = await connection.execute(`
      SELECT id, email FROM user_profiles WHERE email = 'admin@lolc.com'
    `);

    if (users.length === 0) {
      console.error('❌ User not found!');
      return;
    }

    const userId = users[0].id;
    console.log(`👤 User ID: ${userId}`);

    // Create a simple mock token (in real app this would be JWT)
    const mockToken = Buffer.from(JSON.stringify({ id: userId, email: 'admin@lolc.com' })).toString('base64');
    console.log(`🔑 Mock Token: ${mockToken.substring(0, 20)}...`);

    // Test the permissions endpoint
    console.log('\n📡 Testing /api/reports/permissions...');
    
    const permissionsResponse = await makeAPIRequest('/api/reports/permissions', mockToken);
    console.log('📊 Permissions Response:', permissionsResponse.substring(0, 500));

    // Test the dashboard endpoint
    console.log('\n📡 Testing /api/reports/dashboard...');
    
    const dashboardResponse = await makeAPIRequest('/api/reports/dashboard?startDate=2025-11-01&endDate=2025-11-14', mockToken);
    console.log('📈 Dashboard Response:', dashboardResponse.substring(0, 500));

  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

function makeAPIRequest(path, token) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: 3001,
      path: path,
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      timeout: 10000
    };

    const req = http.request(options, (res) => {
      let body = '';
      
      res.on('data', (chunk) => {
        body += chunk;
      });
      
      res.on('end', () => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve(body);
        } else {
          reject(new Error(`HTTP ${res.statusCode}: ${body}`));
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

    req.end();
  });
}

testAPIWithToken();
