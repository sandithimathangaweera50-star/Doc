import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';

export function TestHierarchy() {
  const [testResults, setTestResults] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  const runTests = async () => {
    setLoading(true);
    setTestResults([]);
    const results: string[] = [];

    try {
      // Test 1: Check if API is accessible
      results.push('🧪 Testing API accessibility...');
      
      const response = await fetch('/api/test');
      if (response.ok) {
        results.push('✅ API server is accessible');
      } else {
        results.push('❌ API server not accessible');
      }

      // Test 2: Check authentication
      results.push('🧪 Testing authentication...');
      const token = localStorage.getItem('auth_token');
      if (token) {
        results.push('✅ Auth token found');
      } else {
        results.push('❌ No auth token found');
      }

      // Test 3: Test hierarchy endpoints
      if (token) {
        results.push('🧪 Testing hierarchy endpoints...');
        
        try {
          const teamsResponse = await fetch('/api/hierarchy/teams', {
            headers: {
              'Authorization': `Bearer ${token}`
            }
          });
          
          if (teamsResponse.ok) {
            const teamsData = await teamsResponse.json();
            results.push(`✅ Teams endpoint working - found ${teamsData.data?.length || 0} teams`);
          } else {
            const errorText = await teamsResponse.text();
            results.push(`❌ Teams endpoint failed: ${errorText}`);
          }
        } catch (error) {
          results.push(`❌ Teams endpoint error: ${error}`);
        }

        try {
          const branchesResponse = await fetch('/api/hierarchy/branches', {
            headers: {
              'Authorization': `Bearer ${token}`
            }
          });
          
          if (branchesResponse.ok) {
            const branchesData = await branchesResponse.json();
            results.push(`✅ Branches endpoint working - found ${branchesData.data?.length || 0} branches`);
          } else {
            const errorText = await branchesResponse.text();
            results.push(`❌ Branches endpoint failed: ${errorText}`);
          }
        } catch (error) {
          results.push(`❌ Branches endpoint error: ${error}`);
        }

        try {
          const usersResponse = await fetch('/api/hierarchy/users', {
            headers: {
              'Authorization': `Bearer ${token}`
            }
          });
          
          if (usersResponse.ok) {
            const usersData = await usersResponse.json();
            results.push(`✅ Users hierarchy endpoint working - found ${usersData.data?.length || 0} users`);
          } else {
            const errorText = await usersResponse.text();
            results.push(`❌ Users hierarchy endpoint failed: ${errorText}`);
          }
        } catch (error) {
          results.push(`❌ Users hierarchy endpoint error: ${error}`);
        }
      }

      results.push('🎉 Test completed!');
      
    } catch (error) {
      results.push(`❌ Test failed: ${error}`);
    }

    setTestResults(results);
    setLoading(false);
  };

  useEffect(() => {
    runTests();
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Hierarchy System Test</h1>
        <p className="text-gray-600 mt-2">
          Testing the organizational hierarchy system functionality
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Test Results</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <Button onClick={runTests} disabled={loading}>
              {loading ? 'Running Tests...' : 'Run Tests Again'}
            </Button>
            
            <div className="bg-gray-50 p-4 rounded-lg">
              <pre className="text-sm whitespace-pre-wrap">
                {testResults.join('\n')}
              </pre>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Quick Navigation Test</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <p className="text-sm text-gray-600 mb-4">
              Test these URLs to verify the hierarchy system is working:
            </p>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <h4 className="font-medium text-gray-900 mb-2">Desktop URLs:</h4>
                <ul className="text-sm space-y-1">
                  <li>
                    <a href="/hierarchy" className="text-blue-600 hover:underline">
                      /hierarchy - Main Dashboard
                    </a>
                  </li>
                  <li>
                    <a href="/hierarchy/teams" className="text-blue-600 hover:underline">
                      /hierarchy/teams - Team Management
                    </a>
                  </li>
                </ul>
              </div>
              
              <div>
                <h4 className="font-medium text-gray-900 mb-2">Android URLs:</h4>
                <ul className="text-sm space-y-1">
                  <li>
                    <a href="/android/hierarchy" className="text-blue-600 hover:underline">
                      /android/hierarchy - Mobile Dashboard
                    </a>
                  </li>
                  <li>
                    <a href="/android/hierarchy/teams" className="text-blue-600 hover:underline">
                      /android/hierarchy/teams - Mobile Team Management
                    </a>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
