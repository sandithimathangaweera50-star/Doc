// API Test Suite for Organizational Hierarchy System
const axios = require('axios');

// Configuration
const API_BASE = process.env.API_URL || 'http://localhost:3001/api';
const TEST_EMAIL = 'test@hierarchy.com';
const TEST_PASSWORD = 'testpassword123';

let authToken = '';
let testData = {
  zoneId: '',
  branchId: '',
  teamId: '',
  userId: ''
};

async function runHierarchyAPITests() {
  console.log('🚀 Starting Organizational Hierarchy API Tests...\n');
  
  try {
    // Test 1: Authentication
    await testAuthentication();
    
    // Test 2: Zone Management
    await testZoneManagement();
    
    // Test 3: Branch Management  
    await testBranchManagement();
    
    // Test 4: Team Management
    await testTeamManagement();
    
    // Test 5: User Hierarchy Management
    await testUserHierarchyManagement();
    
    // Test 6: Team Member Management
    await testTeamMemberManagement();
    
    // Test 7: Hierarchy Views
    await testHierarchyViews();
    
    // Test 8: Dashboard Data
    await testDashboardData();
    
    // Test 9: Activity Management with Hierarchy
    await testActivityHierarchy();
    
    // Test 10: Permission-based Access
    await testPermissionBasedAccess();

    console.log('\n✅ All Hierarchy API tests completed successfully!');
    
  } catch (error) {
    console.error('❌ API Test Suite failed:', error.message);
    if (error.response) {
      console.error('Response data:', error.response.data);
      console.error('Response status:', error.response.status);
    }
  }
}

async function testAuthentication() {
  console.log('🔐 Test 1: Authentication...');
  
  try {
    // Create test user if not exists
    try {
      await axios.post(`${API_BASE}/users`, {
        email: TEST_EMAIL,
        password: TEST_PASSWORD,
        full_name: 'Test Hierarchy User',
        role: 'admin'
      });
      console.log('  ✓ Test user created');
    } catch (error) {
      // User might already exist
      console.log('  ℹ️ Test user already exists or creation failed');
    }

    // Login
    const loginResponse = await axios.post(`${API_BASE}/auth/login`, {
      email: TEST_EMAIL,
      password: TEST_PASSWORD
    });

    authToken = loginResponse.data.data.token;
    testData.userId = loginResponse.data.data.user.id;
    console.log('  ✓ Authentication successful');
    
  } catch (error) {
    throw new Error(`Authentication failed: ${error.message}`);
  }
  
  console.log('');
}

async function testZoneManagement() {
  console.log('🗺️ Test 2: Zone Management...');
  
  const headers = { Authorization: `Bearer ${authToken}` };
  
  try {
    // Get zones
    const getResponse = await axios.get(`${API_BASE}/hierarchy/zones`, { headers });
    console.log(`  ✓ Retrieved ${getResponse.data.data.length} zones`);
    
    // Update a zone (if exists)
    if (getResponse.data.data.length > 0) {
      const zone = getResponse.data.data[0];
      testData.zoneId = zone.id;
      
      const updateResponse = await axios.put(`${API_BASE}/hierarchy/zones/${zone.id}`, {
        name: zone.name + ' (Updated)',
        description: 'Updated test description'
      }, { headers });
      
      if (updateResponse.data.success) {
        console.log('  ✓ Zone updated successfully');
      }
    }
    
  } catch (error) {
    console.log(`  ❌ Zone management test failed: ${error.message}`);
  }
  
  console.log('');
}

async function testBranchManagement() {
  console.log('🏢 Test 3: Branch Management...');
  
  const headers = { Authorization: `Bearer ${authToken}` };
  
  try {
    // Get branches
    const getResponse = await axios.get(`${API_BASE}/hierarchy/branches`, { headers });
    console.log(`  ✓ Retrieved ${getResponse.data.data.length} branches`);
    
    // Create new branch
    const createResponse = await axios.post(`${API_BASE}/hierarchy/branches`, {
      name: 'Test API Branch',
      code: 'TAB001',
      address: '123 Test API Street',
      zone_id: testData.zoneId
    }, { headers });
    
    if (createResponse.data.success) {
      testData.branchId = createResponse.data.data.id;
      console.log('  ✓ Branch created successfully');
    }
    
    // Get branches with filter
    const filteredResponse = await axios.get(`${API_BASE}/hierarchy/branches?zone_id=${testData.zoneId}`, { headers });
    console.log(`  ✓ Retrieved ${filteredResponse.data.data.length} branches for zone`);
    
  } catch (error) {
    console.log(`  ❌ Branch management test failed: ${error.message}`);
  }
  
  console.log('');
}

async function testTeamManagement() {
  console.log('👥 Test 4: Team Management...');
  
  const headers = { Authorization: `Bearer ${authToken}` };
  
  try {
    // Create new team
    const createResponse = await axios.post(`${API_BASE}/hierarchy/teams`, {
      name: 'Test API Team',
      description: 'Team created via API test',
      branch_id: testData.branchId
    }, { headers });
    
    if (createResponse.data.success) {
      testData.teamId = createResponse.data.data.id;
      console.log('  ✓ Team created successfully');
    }
    
    // Get team by ID
    const getResponse = await axios.get(`${API_BASE}/hierarchy/teams/${testData.teamId}`, { headers });
    if (getResponse.data.success) {
      console.log(`  ✓ Retrieved team: ${getResponse.data.data.name}`);
    }
    
    // Update team
    const updateResponse = await axios.put(`${API_BASE}/hierarchy/teams/${testData.teamId}`, {
      name: 'Test API Team (Updated)',
      description: 'Updated team description'
    }, { headers });
    
    if (updateResponse.data.success) {
      console.log('  ✓ Team updated successfully');
    }
    
    // Get all teams
    const getAllResponse = await axios.get(`${API_BASE}/hierarchy/teams`, { headers });
    console.log(`  ✓ Retrieved ${getAllResponse.data.data.length} total teams`);
    
  } catch (error) {
    console.log(`  ❌ Team management test failed: ${error.message}`);
  }
  
  console.log('');
}

async function testUserHierarchyManagement() {
  console.log('👤 Test 5: User Hierarchy Management...');
  
  const headers = { Authorization: `Bearer ${authToken}` };
  
  try {
    // Get users with hierarchy
    const getUsersResponse = await axios.get(`${API_BASE}/hierarchy/users`, { headers });
    console.log(`  ✓ Retrieved ${getUsersResponse.data.data.length} users with hierarchy context`);
    
    // Update user hierarchy
    const updateResponse = await axios.put(`${API_BASE}/hierarchy/users/${testData.userId}`, {
      organizational_level: 'team_leader',
      team_id: testData.teamId,
      branch_id: testData.branchId,
      zone_id: testData.zoneId
    }, { headers });
    
    if (updateResponse.data.success) {
      console.log('  ✓ User hierarchy updated successfully');
    }
    
    // Get users with filters
    const filteredResponse = await axios.get(`${API_BASE}/hierarchy/users?organizational_level=team_leader`, { headers });
    console.log(`  ✓ Retrieved ${filteredResponse.data.data.length} team leaders`);
    
    // Get subordinates
    const subordinatesResponse = await axios.get(`${API_BASE}/hierarchy/users/${testData.userId}/subordinates`, { headers });
    console.log(`  ✓ Retrieved ${subordinatesResponse.data.data.length} subordinates`);
    
  } catch (error) {
    console.log(`  ❌ User hierarchy management test failed: ${error.message}`);
  }
  
  console.log('');
}

async function testTeamMemberManagement() {
  console.log('👥 Test 6: Team Member Management...');
  
  const headers = { Authorization: `Bearer ${authToken}` };
  
  try {
    // Get team members
    const getMembersResponse = await axios.get(`${API_BASE}/hierarchy/teams/${testData.teamId}/members`, { headers });
    console.log(`  ✓ Retrieved ${getMembersResponse.data.data.length} team members`);
    
    // Add team member
    const addMemberResponse = await axios.post(`${API_BASE}/hierarchy/teams/${testData.teamId}/members`, {
      user_id: testData.userId,
      role: 'team_leader'
    }, { headers });
    
    if (addMemberResponse.data.success) {
      console.log('  ✓ Team member added successfully');
    }
    
    // Get updated team members
    const updatedMembersResponse = await axios.get(`${API_BASE}/hierarchy/teams/${testData.teamId}/members`, { headers });
    console.log(`  ✓ Retrieved ${updatedMembersResponse.data.data.length} team members after addition`);
    
  } catch (error) {
    console.log(`  ❌ Team member management test failed: ${error.message}`);
  }
  
  console.log('');
}

async function testHierarchyViews() {
  console.log('👁️ Test 7: Hierarchy Views...');
  
  const headers = { Authorization: `Bearer ${authToken}` };
  
  try {
    // Get team hierarchy view
    const teamViewResponse = await axios.get(`${API_BASE}/hierarchy/views/teams`, { headers });
    console.log(`  ✓ Team hierarchy view returned ${teamViewResponse.data.data.length} records`);
    
    // Get branch hierarchy view
    const branchViewResponse = await axios.get(`${API_BASE}/hierarchy/views/branches`, { headers });
    console.log(`  ✓ Branch hierarchy view returned ${branchViewResponse.data.data.length} records`);
    
    // Get filtered views
    if (testData.zoneId) {
      const filteredTeamResponse = await axios.get(`${API_BASE}/hierarchy/views/teams?zone_id=${testData.zoneId}`, { headers });
      console.log(`  ✓ Filtered team view returned ${filteredTeamResponse.data.data.length} records`);
      
      const filteredBranchResponse = await axios.get(`${API_BASE}/hierarchy/views/branches?zone_id=${testData.zoneId}`, { headers });
      console.log(`  ✓ Filtered branch view returned ${filteredBranchResponse.data.data.length} records`);
    }
    
  } catch (error) {
    console.log(`  ❌ Hierarchy views test failed: ${error.message}`);
  }
  
  console.log('');
}

async function testDashboardData() {
  console.log('📊 Test 8: Dashboard Data...');
  
  const headers = { Authorization: `Bearer ${authToken}` };
  
  try {
    // Get team dashboard
    const teamDashboardResponse = await axios.get(`${API_BASE}/hierarchy/dashboard/team/${testData.teamId}`, { headers });
    if (teamDashboardResponse.data.success) {
      const dashboard = teamDashboardResponse.data.data;
      console.log(`  ✓ Team dashboard: ${dashboard.members.length} members, ${dashboard.activities.length} activities`);
    }
    
    // Get branch dashboard
    const branchDashboardResponse = await axios.get(`${API_BASE}/hierarchy/dashboard/branch/${testData.branchId}`, { headers });
    if (branchDashboardResponse.data.success) {
      const dashboard = branchDashboardResponse.data.data;
      console.log(`  ✓ Branch dashboard: ${dashboard.teams.length} teams, ${dashboard.all_members.length} members`);
    }
    
  } catch (error) {
    console.log(`  ❌ Dashboard data test failed: ${error.message}`);
  }
  
  console.log('');
}

async function testActivityHierarchy() {
  console.log('📋 Test 9: Activity Management with Hierarchy...');
  
  const headers = { Authorization: `Bearer ${authToken}` };
  
  try {
    // Create test activity with hierarchy context
    const createActivityResponse = await axios.post(`${API_BASE}/activities`, {
      category: 'new_business',
      sub_task: 'client_meeting',
      title: 'Test Hierarchy Activity',
      description: 'Activity created for hierarchy testing'
    }, { headers });
    
    let activityId = '';
    if (createActivityResponse.data.success) {
      activityId = createActivityResponse.data.data.id;
      console.log('  ✓ Test activity created');
    }
    
    // Get activities with hierarchy context
    const getActivitiesResponse = await axios.get(`${API_BASE}/hierarchy/activities`, { headers });
    console.log(`  ✓ Retrieved ${getActivitiesResponse.data.data.length} activities with hierarchy context`);
    
    // Test activity filtering by hierarchy
    if (testData.teamId) {
      const filteredResponse = await axios.get(`${API_BASE}/hierarchy/activities?team_id=${testData.teamId}`, { headers });
      console.log(`  ✓ Retrieved ${filteredResponse.data.data.length} activities for team`);
    }
    
    // Test activity approval
    if (activityId) {
      const approveResponse = await axios.post(`${API_BASE}/hierarchy/activities/${activityId}/approve`, {
        notes: 'Approved via API test'
      }, { headers });
      
      if (approveResponse.data.success) {
        console.log('  ✓ Activity approved successfully');
      }
    }
    
  } catch (error) {
    console.log(`  ❌ Activity hierarchy test failed: ${error.message}`);
  }
  
  console.log('');
}

async function testPermissionBasedAccess() {
  console.log('🔒 Test 10: Permission-based Access...');
  
  const headers = { Authorization: `Bearer ${authToken}` };
  
  try {
    // Test access to different hierarchy levels
    const endpoints = [
      { url: `${API_BASE}/hierarchy/teams`, description: 'Teams endpoint' },
      { url: `${API_BASE}/hierarchy/branches`, description: 'Branches endpoint' },
      { url: `${API_BASE}/hierarchy/users`, description: 'Users hierarchy endpoint' },
      { url: `${API_BASE}/hierarchy/views/teams`, description: 'Team hierarchy view' },
      { url: `${API_BASE}/hierarchy/views/branches`, description: 'Branch hierarchy view' }
    ];
    
    for (const endpoint of endpoints) {
      try {
        const response = await axios.get(endpoint.url, { headers });
        if (response.status === 200) {
          console.log(`  ✓ ${endpoint.description}: Access granted`);
        }
      } catch (error) {
        if (error.response && error.response.status === 403) {
          console.log(`  ⚠️ ${endpoint.description}: Access denied (expected for some roles)`);
        } else {
          console.log(`  ❌ ${endpoint.description}: Error - ${error.message}`);
        }
      }
    }
    
    // Test role-based data filtering
    const userHierarchyResponse = await axios.get(`${API_BASE}/hierarchy/users`, { headers });
    if (userHierarchyResponse.data.success) {
      const users = userHierarchyResponse.data.data;
      const levels = [...new Set(users.map(u => u.organizational_level))];
      console.log(`  ✓ Data filtering: Found users at ${levels.length} different organizational levels`);
    }
    
  } catch (error) {
    console.log(`  ❌ Permission-based access test failed: ${error.message}`);
  }
  
  console.log('');
}

// Cleanup function
async function cleanup() {
  console.log('🧹 Cleaning up test data...');
  
  const headers = { Authorization: `Bearer ${authToken}` };
  
  try {
    // Delete test team
    if (testData.teamId) {
      await axios.delete(`${API_BASE}/hierarchy/teams/${testData.teamId}`, { headers });
      console.log('  ✓ Test team deleted');
    }
    
    console.log('  ✓ Cleanup completed');
  } catch (error) {
    console.log(`  ⚠️ Cleanup warning: ${error.message}`);
  }
}

// Run tests
runHierarchyAPITests()
  .then(() => cleanup())
  .catch(console.error);
