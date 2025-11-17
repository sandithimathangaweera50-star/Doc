const fs = require('fs');
const path = require('path');

// Read the current server file
const serverPath = path.join(__dirname, 'server.cjs');
let serverContent = fs.readFileSync(serverPath, 'utf8');

// Additional reports endpoints to add
const additionalEndpoints = `
// Additional Reports Endpoints

// Get zone-wise reports
app.get('/api/reports/zones', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const { startDate, endDate } = req.query;
    
    // Get user info for scope determination
    const [userInfo] = await db.execute(\`
      SELECT organizational_level, zone_id, branch_id, team_id
      FROM user_profiles WHERE id = ?
    \`, [userId]);
    
    const user = userInfo[0];
    let scope = user.organizational_level === 'general_manager' ? 'all' : 
                user.organizational_level === 'zonal_manager' ? 'zone' : 'own';

    let whereClause = "WHERE al.status != 'rejected'";
    let params = [];
    
    if (startDate) {
      whereClause += " AND DATE(al.created_at) >= ?";
      params.push(startDate);
    }
    if (endDate) {
      whereClause += " AND DATE(al.created_at) <= ?";
      params.push(endDate);
    }
    
    // Apply scope filtering
    if (scope === 'zone' && user.zone_id) {
      whereClause += " AND al.zone_id = ?";
      params.push(user.zone_id);
    }

    const [results] = await db.execute(\`
      SELECT 
        z.id as zone_id,
        z.name as zone_name,
        COUNT(al.id) as total_activities,
        COUNT(CASE WHEN al.status = 'approved' THEN 1 END) as approved_count,
        COUNT(CASE WHEN al.status = 'pending' THEN 1 END) as pending_count,
        COUNT(DISTINCT al.user_id) as unique_users,
        COUNT(DISTINCT al.branch_id) as branch_count
      FROM zones z
      LEFT JOIN activity_logs al ON z.id = al.zone_id
      \${whereClause}
      GROUP BY z.id, z.name
      ORDER BY total_activities DESC
    \`, params);

    res.json({
      success: true,
      data: results,
      filters: { startDate, endDate },
      scope
    });

  } catch (error) {
    console.error('Error generating zone report:', error);
    res.status(500).json({ success: false, message: 'Failed to generate zone report' });
  }
});

// Get branch-wise reports
app.get('/api/reports/branches', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const { startDate, endDate, zoneId } = req.query;
    
    // Get user info for scope determination
    const [userInfo] = await db.execute(\`
      SELECT organizational_level, zone_id, branch_id, team_id
      FROM user_profiles WHERE id = ?
    \`, [userId]);
    
    const user = userInfo[0];
    let scope = user.organizational_level === 'general_manager' ? 'all' : 
                user.organizational_level === 'zonal_manager' ? 'zone' :
                user.organizational_level === 'branch_manager' ? 'branch' : 'own';

    let whereClause = "WHERE al.status != 'rejected'";
    let params = [];
    
    if (startDate) {
      whereClause += " AND DATE(al.created_at) >= ?";
      params.push(startDate);
    }
    if (endDate) {
      whereClause += " AND DATE(al.created_at) <= ?";
      params.push(endDate);
    }
    if (zoneId) {
      whereClause += " AND al.zone_id = ?";
      params.push(zoneId);
    }
    
    // Apply scope filtering
    if (scope === 'branch' && user.branch_id) {
      whereClause += " AND al.branch_id = ?";
      params.push(user.branch_id);
    } else if (scope === 'zone' && user.zone_id) {
      whereClause += " AND al.zone_id = ?";
      params.push(user.zone_id);
    }

    const [results] = await db.execute(\`
      SELECT 
        b.id as branch_id,
        b.name as branch_name,
        b.code as branch_code,
        z.name as zone_name,
        COUNT(al.id) as total_activities,
        COUNT(CASE WHEN al.status = 'approved' THEN 1 END) as approved_count,
        COUNT(CASE WHEN al.status = 'pending' THEN 1 END) as pending_count,
        COUNT(DISTINCT al.user_id) as unique_users,
        COUNT(DISTINCT al.team_id) as team_count
      FROM branches b
      LEFT JOIN zones z ON b.zone_id = z.id
      LEFT JOIN activity_logs al ON b.id = al.branch_id
      \${whereClause}
      GROUP BY b.id, b.name, b.code, z.name
      ORDER BY total_activities DESC
    \`, params);

    res.json({
      success: true,
      data: results,
      filters: { startDate, endDate, zoneId },
      scope
    });

  } catch (error) {
    console.error('Error generating branch report:', error);
    res.status(500).json({ success: false, message: 'Failed to generate branch report' });
  }
});

// Get team-wise reports
app.get('/api/reports/teams', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const { startDate, endDate, branchId } = req.query;
    
    // Get user info for scope determination
    const [userInfo] = await db.execute(\`
      SELECT organizational_level, zone_id, branch_id, team_id
      FROM user_profiles WHERE id = ?
    \`, [userId]);
    
    const user = userInfo[0];
    let scope = user.organizational_level === 'general_manager' ? 'all' : 
                user.organizational_level === 'zonal_manager' ? 'zone' :
                user.organizational_level === 'branch_manager' ? 'branch' :
                user.organizational_level === 'team_leader' ? 'team' : 'own';

    let whereClause = "WHERE al.status != 'rejected'";
    let params = [];
    
    if (startDate) {
      whereClause += " AND DATE(al.created_at) >= ?";
      params.push(startDate);
    }
    if (endDate) {
      whereClause += " AND DATE(al.created_at) <= ?";
      params.push(endDate);
    }
    if (branchId) {
      whereClause += " AND al.branch_id = ?";
      params.push(branchId);
    }
    
    // Apply scope filtering
    if (scope === 'team' && user.team_id) {
      whereClause += " AND al.team_id = ?";
      params.push(user.team_id);
    } else if (scope === 'branch' && user.branch_id) {
      whereClause += " AND al.branch_id = ?";
      params.push(user.branch_id);
    } else if (scope === 'zone' && user.zone_id) {
      whereClause += " AND al.zone_id = ?";
      params.push(user.zone_id);
    }

    const [results] = await db.execute(\`
      SELECT 
        t.id as team_id,
        t.name as team_name,
        b.name as branch_name,
        z.name as zone_name,
        up.full_name as team_leader_name,
        COUNT(al.id) as total_activities,
        COUNT(CASE WHEN al.status = 'approved' THEN 1 END) as approved_count,
        COUNT(CASE WHEN al.status = 'pending' THEN 1 END) as pending_count,
        COUNT(DISTINCT al.user_id) as unique_members,
        ROUND(AVG(CASE WHEN al.status = 'approved' THEN 1 ELSE 0 END) * 100, 2) as approval_rate
      FROM teams t
      LEFT JOIN branches b ON t.branch_id = b.id
      LEFT JOIN zones z ON b.zone_id = z.id
      LEFT JOIN user_profiles up ON t.team_leader_id = up.id
      LEFT JOIN activity_logs al ON t.id = al.team_id
      \${whereClause}
      GROUP BY t.id, t.name, b.name, z.name, up.full_name
      ORDER BY total_activities DESC
    \`, params);

    res.json({
      success: true,
      data: results,
      filters: { startDate, endDate, branchId },
      scope
    });

  } catch (error) {
    console.error('Error generating team report:', error);
    res.status(500).json({ success: false, message: 'Failed to generate team report' });
  }
});

// Get advisor-wise reports
app.get('/api/reports/advisors', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const { startDate, endDate, teamId } = req.query;
    
    // Get user info for scope determination
    const [userInfo] = await db.execute(\`
      SELECT organizational_level, zone_id, branch_id, team_id
      FROM user_profiles WHERE id = ?
    \`, [userId]);
    
    const user = userInfo[0];
    let scope = user.organizational_level === 'general_manager' ? 'all' : 
                user.organizational_level === 'zonal_manager' ? 'zone' :
                user.organizational_level === 'branch_manager' ? 'branch' :
                user.organizational_level === 'team_leader' ? 'team' : 'own';

    let whereClause = "WHERE al.status != 'rejected'";
    let params = [];
    
    if (startDate) {
      whereClause += " AND DATE(al.created_at) >= ?";
      params.push(startDate);
    }
    if (endDate) {
      whereClause += " AND DATE(al.created_at) <= ?";
      params.push(endDate);
    }
    if (teamId) {
      whereClause += " AND al.team_id = ?";
      params.push(teamId);
    }
    
    // Apply scope filtering
    if (scope === 'own') {
      whereClause += " AND al.user_id = ?";
      params.push(userId);
    } else if (scope === 'team' && user.team_id) {
      whereClause += " AND al.team_id = ?";
      params.push(user.team_id);
    } else if (scope === 'branch' && user.branch_id) {
      whereClause += " AND al.branch_id = ?";
      params.push(user.branch_id);
    }

    const [results] = await db.execute(\`
      SELECT 
        up.id as user_id,
        up.full_name as advisor_name,
        up.email,
        up.organizational_level,
        t.name as team_name,
        b.name as branch_name,
        z.name as zone_name,
        COUNT(al.id) as total_activities,
        COUNT(CASE WHEN al.status = 'approved' THEN 1 END) as approved_count,
        COUNT(CASE WHEN al.status = 'pending' THEN 1 END) as pending_count,
        COUNT(CASE WHEN al.status = 'draft' THEN 1 END) as draft_count,
        ROUND(COUNT(CASE WHEN al.status = 'approved' THEN 1 END) * 100.0 / NULLIF(COUNT(al.id), 0), 2) as approval_rate,
        MAX(al.created_at) as last_activity_date
      FROM user_profiles up
      LEFT JOIN teams t ON up.team_id = t.id
      LEFT JOIN branches b ON up.branch_id = b.id
      LEFT JOIN zones z ON up.zone_id = z.id
      LEFT JOIN activity_logs al ON up.id = al.user_id
      \${whereClause}
      GROUP BY up.id, up.full_name, up.email, up.organizational_level, t.name, b.name, z.name
      HAVING total_activities > 0
      ORDER BY total_activities DESC, approval_rate DESC
    \`, params);

    res.json({
      success: true,
      data: results,
      filters: { startDate, endDate, teamId },
      scope
    });

  } catch (error) {
    console.error('Error generating advisor report:', error);
    res.status(500).json({ success: false, message: 'Failed to generate advisor report' });
  }
});

`;

// Find the position to insert the additional endpoints (before the health check)
const endReportsIndex = serverContent.indexOf('// ============================================================================\n// END REPORTS MODULE');
if (endReportsIndex === -1) {
  console.error('Could not find end of reports module in server file');
  process.exit(1);
}

// Insert the additional endpoints
const beforeEndReports = serverContent.substring(0, endReportsIndex);
const afterEndReports = serverContent.substring(endReportsIndex);

const newServerContent = beforeEndReports + additionalEndpoints + '\n' + afterEndReports;

// Write the updated server file
fs.writeFileSync(serverPath, newServerContent, 'utf8');

console.log('✅ Successfully added missing reports endpoints to server.cjs');
console.log('📋 Added endpoints:');
console.log('  - GET /api/reports/zones');
console.log('  - GET /api/reports/branches');
console.log('  - GET /api/reports/teams');
console.log('  - GET /api/reports/advisors');
console.log('\n🚀 Restart your server to use the new endpoints');
