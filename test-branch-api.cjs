// Test the branch API response
const http = require('http');

async function testBranchAPI() {
  try {
    console.log('Testing branch API response...');
    
    const options = {
      hostname: 'localhost',
      port: 3001,
      path: '/api/hierarchy/branches',
      method: 'GET',
      headers: {
        'Authorization': 'Bearer test_token'
      }
    };
    
    const req = http.request(options, (res) => {
      console.log('Response status:', res.statusCode);
      
      let responseBody = '';
      res.on('data', (chunk) => {
        responseBody += chunk;
      });
      
      res.on('end', () => {
        try {
          const data = JSON.parse(responseBody);
          console.log('\nAPI Response Structure:');
          
          if (data.success && data.data && data.data.length > 0) {
            const firstBranch = data.data[0];
            console.log('First branch object keys:', Object.keys(firstBranch));
            console.log('First branch sample:', {
              branch_id: firstBranch.branch_id || firstBranch.id,
              branch_name: firstBranch.branch_name || firstBranch.name,
              branch_code: firstBranch.branch_code || firstBranch.code,
              zone_name: firstBranch.zone_name,
              team_count: firstBranch.team_count,
              member_count: firstBranch.member_count
            });
            
            console.log('\nAll branches:');
            data.data.forEach((branch, index) => {
              const name = branch.branch_name || branch.name || 'NO NAME';
              const code = branch.branch_code || branch.code || 'No code';
              const zone = branch.zone_name || 'No zone';
              const teams = branch.team_count || 0;
              const members = branch.member_count || 0;
              
              console.log(`${index + 1}. ${name} | ${code} | ${zone} | ${teams} teams | ${members} members`);
            });
          } else {
            console.log('No branch data found or API error');
            console.log('Full response:', responseBody);
          }
        } catch (parseError) {
          console.log('Failed to parse JSON response:', parseError.message);
          console.log('Raw response:', responseBody);
        }
      });
    });
    
    req.on('error', (error) => {
      console.error('❌ Error testing API:', error.message);
    });
    
    req.end();
    
  } catch (error) {
    console.error('❌ Error testing branch API:', error.message);
  }
}

testBranchAPI();
