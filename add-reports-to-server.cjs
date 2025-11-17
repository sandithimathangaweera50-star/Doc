const fs = require('fs');
const path = require('path');

// Read the current server file
const serverPath = path.join(__dirname, 'server.cjs');
let serverContent = fs.readFileSync(serverPath, 'utf8');

// Reports API endpoints to add
const reportsEndpoints = `
// ============================================================================
// REPORTS MODULE API ENDPOINTS
// ============================================================================

// Get user report permissions
app.get('/api/reports/permissions', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    
    // Get user's organizational info
    const [userInfo] = await db.execute(\`
      SELECT up.organizational_level, up.zone_id, up.branch_id, up.team_id, up.region_id,
             rp.report_scope, rp.can_view_activities, rp.can_view_performance,
             rp.can_view_financial, rp.can_export, rp.can_schedule
      FROM user_profiles up
      LEFT JOIN report_permissions rp ON up.id = rp.user_id
      WHERE up.id = ?
    \`, [userId]);

    if (userInfo.length === 0) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const user = userInfo[0];
    
    // Set default permissions if none exist
    if (!user.report_scope) {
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
    }

    res.json({ success: true, data: user });
  } catch (error) {
    console.error('Error getting report permissions:', error);
    res.status(500).json({ success: false, message: 'Failed to get permissions' });
  }
});

// Get dashboard data
app.get('/api/reports/dashboard', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const { startDate, endDate } = req.query;
    
    // Get user permissions
    const [userInfo] = await db.execute(\`
      SELECT organizational_level, zone_id, branch_id, team_id, region_id
      FROM user_profiles WHERE id = ?
    \`, [userId]);
    
    if (userInfo.length === 0) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    
    const user = userInfo[0];
    let scope = 'own';
    switch (user.organizational_level) {
      case 'general_manager': scope = 'all'; break;
      case 'zonal_manager': scope = 'zone'; break;
      case 'regional_manager': scope = 'region'; break;
      case 'branch_manager': scope = 'branch'; break;
      case 'team_leader': scope = 'team'; break;
      default: scope = 'own';
    }

    // Build WHERE clause based on scope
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
    switch (scope) {
      case 'own':
        whereClause += " AND al.user_id = ?";
        params.push(userId);
        break;
      case 'team':
        if (user.team_id) {
          whereClause += " AND al.team_id = ?";
          params.push(user.team_id);
        }
        break;
      case 'branch':
        if (user.branch_id) {
          whereClause += " AND al.branch_id = ?";
          params.push(user.branch_id);
        }
        break;
      case 'zone':
        if (user.zone_id) {
          whereClause += " AND al.zone_id = ?";
          params.push(user.zone_id);
        }
        break;
    }

    // Get summary statistics
    const [summaryStats] = await db.execute(\`
      SELECT 
        COUNT(*) as total_activities,
        COUNT(CASE WHEN al.status = 'approved' THEN 1 END) as approved_count,
        COUNT(CASE WHEN al.status = 'pending' THEN 1 END) as pending_count,
        COUNT(DISTINCT al.user_id) as active_users,
        COUNT(DISTINCT DATE(al.created_at)) as active_days
      FROM activity_logs al
      \${whereClause}
    \`, params);

    // Get daily trend
    const [dailyTrend] = await db.execute(\`
      SELECT 
        DATE(al.created_at) as activity_date,
        COUNT(*) as daily_count,
        COUNT(CASE WHEN al.status = 'approved' THEN 1 END) as approved_count
      FROM activity_logs al
      \${whereClause}
      GROUP BY DATE(al.created_at)
      ORDER BY activity_date DESC
      LIMIT 7
    \`, params);

    // Get top performers (if not own scope)
    let topPerformers = [];
    if (scope !== 'own') {
      const [performers] = await db.execute(\`
        SELECT 
          up.full_name as creator_name,
          COUNT(*) as activity_count,
          COUNT(CASE WHEN al.status = 'approved' THEN 1 END) as approved_count
        FROM activity_logs al
        JOIN user_profiles up ON al.user_id = up.id
        \${whereClause}
        GROUP BY al.user_id, up.full_name
        ORDER BY activity_count DESC
        LIMIT 5
      \`, params);
      topPerformers = performers;
    }

    res.json({
      success: true,
      data: {
        summary: summaryStats[0],
        dailyTrend: dailyTrend.reverse(),
        topPerformers,
        dateRange: { startDate, endDate },
        scope
      }
    });

  } catch (error) {
    console.error('Error generating dashboard data:', error);
    res.status(500).json({ success: false, message: 'Failed to generate dashboard data' });
  }
});

// Get activity summary report
app.get('/api/reports/activity-summary', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const { startDate, endDate, groupBy = 'zone' } = req.query;
    
    // Get user info for scope determination
    const [userInfo] = await db.execute(\`
      SELECT organizational_level, zone_id, branch_id, team_id
      FROM user_profiles WHERE id = ?
    \`, [userId]);
    
    const user = userInfo[0];
    let scope = user.organizational_level === 'general_manager' ? 'all' : 
                user.organizational_level === 'zonal_manager' ? 'zone' : 
                user.organizational_level === 'branch_manager' ? 'branch' : 'own';

    // Build base query with scope filtering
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
    
    // Apply scope
    if (scope === 'own') {
      whereClause += " AND al.user_id = ?";
      params.push(userId);
    } else if (scope === 'zone' && user.zone_id) {
      whereClause += " AND al.zone_id = ?";
      params.push(user.zone_id);
    } else if (scope === 'branch' && user.branch_id) {
      whereClause += " AND al.branch_id = ?";
      params.push(user.branch_id);
    }

    // Get summary
    const [summary] = await db.execute(\`
      SELECT 
        COUNT(*) as total_activities,
        COUNT(CASE WHEN al.status = 'approved' THEN 1 END) as approved_count,
        COUNT(CASE WHEN al.status = 'pending' THEN 1 END) as pending_count,
        COUNT(DISTINCT al.user_id) as unique_users
      FROM activity_logs al
      \${whereClause}
    \`, params);

    // Get breakdown by groupBy parameter
    let groupColumn, groupName;
    switch (groupBy) {
      case 'zone':
        groupColumn = 'z.id';
        groupName = 'z.name';
        break;
      case 'branch':
        groupColumn = 'b.id';
        groupName = 'b.name';
        break;
      case 'team':
        groupColumn = 't.id';
        groupName = 't.name';
        break;
      default:
        groupColumn = 'z.id';
        groupName = 'z.name';
    }

    const [breakdown] = await db.execute(\`
      SELECT 
        \${groupColumn} as group_id,
        \${groupName} as group_name,
        COUNT(al.id) as total_activities,
        COUNT(CASE WHEN al.status = 'approved' THEN 1 END) as approved_count,
        COUNT(CASE WHEN al.status = 'pending' THEN 1 END) as pending_count
      FROM activity_logs al
      LEFT JOIN zones z ON al.zone_id = z.id
      LEFT JOIN branches b ON al.branch_id = b.id
      LEFT JOIN teams t ON al.team_id = t.id
      \${whereClause}
      GROUP BY \${groupColumn}, \${groupName}
      ORDER BY total_activities DESC
    \`, params);

    res.json({
      success: true,
      data: {
        summary: summary[0],
        breakdown,
        filters: { startDate, endDate, groupBy },
        scope
      }
    });

  } catch (error) {
    console.error('Error generating activity summary:', error);
    res.status(500).json({ success: false, message: 'Failed to generate activity summary' });
  }
});

// Export endpoints would go here (simplified for now)
app.post('/api/reports/export/excel', authenticateToken, async (req, res) => {
  res.json({ 
    success: true, 
    data: { 
      message: 'Excel export feature coming soon',
      exportId: 'exp_' + Date.now(),
      downloadUrl: '/api/reports/download/placeholder'
    }
  });
});

app.post('/api/reports/export/pdf', authenticateToken, async (req, res) => {
  res.json({ 
    success: true, 
    data: { 
      message: 'PDF export feature coming soon',
      exportId: 'exp_' + Date.now(),
      downloadUrl: '/api/reports/download/placeholder'
    }
  });
});

app.get('/api/reports/exports', authenticateToken, async (req, res) => {
  res.json({
    success: true,
    data: {
      exports: [],
      pagination: { page: 1, limit: 10, total: 0, totalPages: 0 }
    }
  });
});

// ============================================================================
// END REPORTS MODULE
// ============================================================================
`;

// Find the position to insert the reports endpoints (before the health check)
const healthCheckIndex = serverContent.indexOf('// Health check endpoint');
if (healthCheckIndex === -1) {
  console.error('Could not find health check endpoint in server file');
  process.exit(1);
}

// Insert the reports endpoints
const beforeHealthCheck = serverContent.substring(0, healthCheckIndex);
const afterHealthCheck = serverContent.substring(healthCheckIndex);

const newServerContent = beforeHealthCheck + reportsEndpoints + '\n' + afterHealthCheck;

// Write the updated server file
fs.writeFileSync(serverPath, newServerContent, 'utf8');

console.log('✅ Successfully added reports endpoints to server.cjs');
console.log('📋 Added endpoints:');
console.log('  - GET /api/reports/permissions');
console.log('  - GET /api/reports/dashboard');
console.log('  - GET /api/reports/activity-summary');
console.log('  - POST /api/reports/export/excel');
console.log('  - POST /api/reports/export/pdf');
console.log('  - GET /api/reports/exports');
console.log('\n🚀 Restart your server to use the new endpoints');
