const mysql = require('mysql2/promise');
require('dotenv').config();

async function testPermissionsAPIDirect() {
  let connection;

  try {
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT) || 3306,
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'lolc'
    });

    console.log('🔍 Testing permissions API logic directly...');

    const userId = '550e8400-e29b-41d4-a716-446655440000'; // Super Admin user ID

    // Simulate the exact API logic
    console.log('\n📡 Simulating /api/reports/permissions...');

    // Get user's organizational info
    const [userInfo] = await connection.execute(`
      SELECT organizational_level, zone_id, branch_id, team_id, region_id
      FROM user_profiles
      WHERE id = ?
    `, [userId]);

    console.log('👤 User Info Query Result:', userInfo[0]);

    const user = userInfo[0];
    
    // Check if user has role-based report permissions (Super Admin, etc.)
    const [rolePermissions] = await connection.execute(`
      SELECT DISTINCT p.name
      FROM user_roles ur
      JOIN role_permissions rp ON ur.role_id = rp.role_id
      JOIN permissions p ON rp.permission_id = p.id
      WHERE ur.user_id = ? AND p.category = 'Reports'
    `, [userId]);

    const permissions = rolePermissions.map(p => p.name);
    console.log('🔐 Role Permissions:', permissions);
    
    // Check if user is Super Admin or has admin permissions
    const isAdmin = permissions.includes('reports.admin') || permissions.includes('reports.view_all');
    console.log('👑 Is Admin:', isAdmin);
    
    let finalPermissions;
    
    // Set permissions based on role permissions or organizational level
    if (isAdmin || permissions.length > 0) {
      // User has role-based permissions (Super Admin, etc.)
      user.report_scope = isAdmin ? 'all' : getReportScope(permissions);
      user.can_view_activities = permissions.includes('reports.view_own') || permissions.includes('reports.view_all') || isAdmin;
      user.can_view_performance = permissions.includes('reports.view_performance') || isAdmin;
      user.can_view_financial = permissions.includes('reports.view_financial') || isAdmin;
      user.can_export = permissions.includes('reports.export_pdf') || permissions.includes('reports.export_excel') || isAdmin;
      user.can_schedule = permissions.includes('reports.schedule') || isAdmin;
      user.can_view_zones = permissions.includes('reports.view_zone') || permissions.includes('reports.view_all') || isAdmin;
      user.can_view_branches = permissions.includes('reports.view_branch') || permissions.includes('reports.view_all') || isAdmin;
      user.can_view_teams = permissions.includes('reports.view_team') || permissions.includes('reports.view_all') || isAdmin;
      user.can_view_advisors = permissions.includes('reports.view_own') || permissions.includes('reports.view_all') || isAdmin;
      finalPermissions = user;
    } else {
      // Fallback to organizational level permissions
      let scope = 'own';
      switch (user.organizational_level) {
        case 'general_manager': scope = 'all'; break;
        case 'zonal_manager': scope = 'zone'; break;
        case 'regional_manager': scope = 'region'; break;
        case 'branch_manager': scope = 'branch'; break;
        case 'team_leader': scope = 'team'; break;
        default: scope = 'own';
      }
      
      user.report_scope = scope;
      user.can_view_activities = true;
      user.can_view_performance = ['general_manager', 'zonal_manager', 'regional_manager', 'branch_manager'].includes(user.organizational_level);
      user.can_view_financial = user.organizational_level === 'general_manager';
      user.can_export = true;
      user.can_schedule = ['general_manager', 'zonal_manager'].includes(user.organizational_level);
      user.can_view_zones = scope !== 'own';
      user.can_view_branches = ['all', 'zone', 'region', 'branch'].includes(scope);
      user.can_view_teams = ['all', 'zone', 'region', 'branch', 'team'].includes(scope);
      user.can_view_advisors = true;
      finalPermissions = user;
    }

    console.log('\n✅ Final Permissions Object:');
    console.log(JSON.stringify(finalPermissions, null, 2));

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

testPermissionsAPIDirect();
