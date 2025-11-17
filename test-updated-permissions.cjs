const http = require('http');

async function testPermissionsAPI() {
  console.log('🔍 Testing updated permissions APIs...');
  
  // Test both endpoints
  const endpoints = [
    '/api/reports/permissions',
    '/api/attendance/permissions'
  ];

  for (const endpoint of endpoints) {
    try {
      console.log(`\n📡 Testing ${endpoint}...`);
      
      // Make request with mock token (will fail auth but show endpoint structure)
      const response = await makeRequest(endpoint, 'Bearer mock-token');
      
      console.log(`Status: ${response.status}`);
      if (response.body) {
        console.log(`Response: ${response.body.substring(0, 200)}...`);
      }
      
      if (response.status === 401) {
        console.log('✅ Endpoint exists and requires authentication (expected)');
      } else if (response.status === 404) {
        console.log('❌ Endpoint not found');
      } else {
        console.log('✅ Endpoint responding');
      }
    } catch (error) {
      console.log(`❌ Error: ${error.message}`);
    }
  }
}

function makeRequest(path, authHeader = null) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: 3001,
      path: path,
      method: 'GET',
      headers: {},
      timeout: 5000
    };

    if (authHeader) {
      options.headers['Authorization'] = authHeader;
    }

    const req = http.request(options, (res) => {
      let body = '';
      
      res.on('data', (chunk) => {
        body += chunk;
      });
      
      res.on('end', () => {
        resolve({
          status: res.statusCode,
          statusText: res.statusMessage,
          body: body
        });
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

testPermissionsAPI();
