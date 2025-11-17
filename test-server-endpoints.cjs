const http = require('http');

async function testEndpoints() {
  const endpoints = [
    '/api/reports/permissions',
    '/api/attendance/permissions'
  ];

  console.log('🔍 Testing server endpoints...');

  for (const endpoint of endpoints) {
    try {
      const response = await makeRequest(endpoint);
      console.log(`📡 ${endpoint}: ${response.status} ${response.statusText}`);
      
      if (response.status === 401) {
        console.log('  ℹ️  Endpoint exists but requires authentication (expected)');
      } else if (response.status === 404) {
        console.log('  ❌ Endpoint not found');
      } else {
        console.log(`  ✅ Endpoint responding`);
      }
    } catch (error) {
      console.log(`  ❌ ${endpoint}: ${error.message}`);
    }
  }
}

function makeRequest(path) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: 3001, // Server runs on port 3001
      path: path,
      method: 'GET',
      timeout: 5000
    };

    const req = http.request(options, (res) => {
      resolve({
        status: res.statusCode,
        statusText: res.statusMessage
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

testEndpoints();
