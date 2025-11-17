const mysql = require('mysql2/promise');
require('dotenv').config();

async function testReportsAPI() {
  let connection;

  try {
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT) || 3306,
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'lolc'
    });

    console.log('🔍 Testing Reports API logic...');

    // Get user info
    const [users] = await connection.execute("SELECT id, email FROM user_profiles WHERE email = 'admin@lolc.com'");
    if (users.length === 0) {
      console.error('❌ User admin@lolc.com not found!');
      return;
    }

    const userId = users[0].id;
    console.log(`👤 User ID: ${userId}`);

    // Simulate the API logic
    console.log('\n🔍 Simulating /api/reports/permissions logic...');

    // Get user permissions (same logic as in server)
    const [userPermissions] = await connection.execute(`
      SELECT DISTINCT p.name
      FROM user_roles ur
      JOIN role_permissions rp ON ur.role_id = rp.role_id
      JOIN permissions p ON rp.permission_id = p.id
      WHERE ur.user_id = ? AND p.category = 'Reports'
    `, [userId]);

    console.log(`📊 Found ${userPermissions.length} report permissions:`);
    userPermissions.forEach(perm => {
      console.log(`  ✅ ${perm.name}`);
    });

    // Check specific permissions
    const permissions = userPermissions.map(p => p.name);
    
    const reportPermissions = {
      can_view_reports: permissions.includes('reports.view') || permissions.includes('reports.view_own'),
      can_view_activities: permissions.includes('reports.view_own') || permissions.includes('reports.view_all'),
      can_view_performance: permissions.includes('reports.view_performance') || permissions.includes('reports.admin'),
      can_view_zones: permissions.includes('reports.view_zone') || permissions.includes('reports.view_all'),
      can_view_branches: permissions.includes('reports.view_branch') || permissions.includes('reports.view_all'),
      can_view_teams: permissions.includes('reports.view_team') || permissions.includes('reports.view_all'),
      can_view_advisors: permissions.includes('reports.view_own') || permissions.includes('reports.view_all'),
      can_export: permissions.includes('reports.export_pdf') || permissions.includes('reports.export_excel'),
      report_scope: getReportScope(permissions)
    };

    console.log('\n📋 Calculated permissions:');
    Object.entries(reportPermissions).forEach(([key, value]) => {
      console.log(`  ${key}: ${value}`);
    });

    // Check if user has any report access
    const hasAnyAccess = reportPermissions.can_view_reports || 
                        reportPermissions.can_view_activities ||
                        reportPermissions.can_view_performance;

    console.log(`\n🎯 Has any report access: ${hasAnyAccess}`);

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

function getReportScope(permissions) {
  if (permissions.includes('reports.view_all') || permissions.includes('reports.admin')) {
    return 'all';
  } else if (permissions.includes('reports.view_zone')) {
    return 'zone';
  } else if (permissions.includes('reports.view_region')) {
    return 'region';
  } else if (permissions.includes('reports.view_branch')) {
    return 'branch';
  } else if (permissions.includes('reports.view_team')) {
    return 'team';
  } else if (permissions.includes('reports.view_own')) {
    return 'own';
  }
  return 'none';
}

testReportsAPI();
