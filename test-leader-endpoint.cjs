// Simple test for the team leader endpoint
const http = require('http');

async function testLeaderEndpoint() {
  try {
    console.log('Testing team leader assignment endpoint...');
    
    const postData = JSON.stringify({
      leader_id: 'user_tl_002'
    });
    
    const options = {
      hostname: 'localhost',
      port: 3001,
      path: '/api/hierarchy/teams/team_alpha_main/leader',
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer test_token',
        'Content-Length': Buffer.byteLength(postData)
      }
    };
    
    const req = http.request(options, (res) => {
      console.log('Response status:', res.statusCode);
      console.log('Response headers:', res.headers);
      
      let responseBody = '';
      res.on('data', (chunk) => {
        responseBody += chunk;
      });
      
      res.on('end', () => {
        console.log('Response body:', responseBody);
        
        if (res.statusCode === 404) {
          console.log('❌ Endpoint not found - server might need restart or endpoint missing');
        } else if (res.statusCode === 401) {
          console.log('⚠️  Authentication issue - but endpoint exists');
        } else {
          console.log('✅ Endpoint exists and responding');
        }
      });
    });
    
    req.on('error', (error) => {
      console.error('❌ Error testing endpoint:', error.message);
    });
    
    req.write(postData);
    req.end();
    
  } catch (error) {
    console.error('❌ Error testing endpoint:', error.message);
  }
}

testLeaderEndpoint();
