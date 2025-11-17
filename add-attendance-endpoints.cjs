const fs = require('fs');
const path = require('path');

// Read the current server file
const serverPath = path.join(__dirname, 'server.cjs');
let serverContent = fs.readFileSync(serverPath, 'utf8');

// Attendance API endpoints to add
const attendanceEndpoints = `
// ============================================================================
// ATTENDANCE MODULE API ENDPOINTS
// ============================================================================

// Get user attendance permissions
app.get('/api/attendance/permissions', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    
    // Get user's attendance permissions
    const [permissions] = await db.execute(\`
      SELECT ap.*, up.organizational_level, up.zone_id, up.branch_id, up.team_id
      FROM attendance_permissions ap
      JOIN user_profiles up ON ap.user_id = up.id
      WHERE ap.user_id = ?
    \`, [userId]);

    if (permissions.length === 0) {
      // Default permissions based on organizational level
      const [userInfo] = await db.execute(\`
        SELECT organizational_level, zone_id, branch_id, team_id
        FROM user_profiles WHERE id = ?
      \`, [userId]);

      if (userInfo.length > 0) {
        const user = userInfo[0];
        let scope = 'own';
        let canUpdate = false;
        
        switch (user.organizational_level) {
          case 'general_manager': scope = 'all'; canUpdate = true; break;
          case 'zonal_manager': scope = 'zone'; canUpdate = true; break;
          case 'regional_manager': scope = 'region'; canUpdate = true; break;
          case 'branch_manager': scope = 'branch'; canUpdate = true; break;
          case 'team_leader': scope = 'team'; canUpdate = true; break;
          case 'arsm': scope = 'team'; canUpdate = false; break;
          default: scope = 'own'; canUpdate = false;
        }

        return res.json({
          success: true,
          data: {
            can_view_attendance: true,
            can_update_attendance: canUpdate,
            attendance_scope: scope,
            ...user
          }
        });
      }
    }

    res.json({ success: true, data: permissions[0] });
  } catch (error) {
    console.error('Error getting attendance permissions:', error);
    res.status(500).json({ success: false, message: 'Failed to get permissions' });
  }
});

// Get attendance records with filtering
app.get('/api/attendance/records', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const { startDate, endDate, userFilter, status, page = 1, limit = 50 } = req.query;
    
    // Get user permissions
    const [userInfo] = await db.execute(\`
      SELECT ap.*, up.organizational_level, up.zone_id, up.branch_id, up.team_id
      FROM user_profiles up
      LEFT JOIN attendance_permissions ap ON up.id = ap.user_id
      WHERE up.id = ?
    \`, [userId]);
    
    if (userInfo.length === 0) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    
    const user = userInfo[0];
    let scope = user.attendance_scope || 'own';
    
    // Default scope if not set
    if (!user.attendance_scope) {
      switch (user.organizational_level) {
        case 'general_manager': scope = 'all'; break;
        case 'zonal_manager': scope = 'zone'; break;
        case 'regional_manager': scope = 'region'; break;
        case 'branch_manager': scope = 'branch'; break;
        case 'team_leader': scope = 'team'; break;
        case 'arsm': scope = 'team'; break;
        default: scope = 'own';
      }
    }

    // Build WHERE clause based on scope
    let whereClause = 'WHERE 1=1';
    let params = [];
    
    // Apply scope filtering
    switch (scope) {
      case 'own':
        whereClause += ' AND ar.user_id = ?';
        params.push(userId);
        break;
      case 'team':
        if (user.team_id) {
          whereClause += ' AND up.team_id = ?';
          params.push(user.team_id);
        }
        break;
      case 'branch':
        if (user.branch_id) {
          whereClause += ' AND up.branch_id = ?';
          params.push(user.branch_id);
        }
        break;
      case 'zone':
        if (user.zone_id) {
          whereClause += ' AND up.zone_id = ?';
          params.push(user.zone_id);
        }
        break;
      case 'all':
        // No additional filtering
        break;
    }
    
    // Apply date filters
    if (startDate) {
      whereClause += ' AND ar.attendance_date >= ?';
      params.push(startDate);
    }
    if (endDate) {
      whereClause += ' AND ar.attendance_date <= ?';
      params.push(endDate);
    }
    
    // Apply user filter
    if (userFilter) {
      whereClause += ' AND (up.full_name LIKE ? OR up.email LIKE ?)';
      params.push(\`%\${userFilter}%\`, \`%\${userFilter}%\`);
    }
    
    // Apply status filter
    if (status) {
      whereClause += ' AND ar.status = ?';
      params.push(status);
    }

    // Get total count
    const [countResult] = await db.execute(\`
      SELECT COUNT(*) as total
      FROM attendance_records ar
      JOIN user_profiles up ON ar.user_id = up.id
      LEFT JOIN teams t ON up.team_id = t.id
      LEFT JOIN branches b ON up.branch_id = b.id
      LEFT JOIN zones z ON up.zone_id = z.id
      \${whereClause}
    \`, params);

    // Get paginated results
    const offset = (page - 1) * limit;
    const [records] = await db.execute(\`
      SELECT 
        ar.*,
        up.full_name as user_name,
        up.email as user_email,
        up.organizational_level,
        t.name as team_name,
        b.name as branch_name,
        z.name as zone_name,
        DAYNAME(ar.attendance_date) as day_name
      FROM attendance_records ar
      JOIN user_profiles up ON ar.user_id = up.id
      LEFT JOIN teams t ON up.team_id = t.id
      LEFT JOIN branches b ON up.branch_id = b.id
      LEFT JOIN zones z ON up.zone_id = z.id
      \${whereClause}
      ORDER BY ar.attendance_date DESC, up.full_name ASC
      LIMIT ? OFFSET ?
    \`, [...params, parseInt(limit), parseInt(offset)]);

    res.json({
      success: true,
      data: {
        records,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total: countResult[0].total,
          totalPages: Math.ceil(countResult[0].total / limit)
        },
        filters: { startDate, endDate, userFilter, status },
        scope
      }
    });

  } catch (error) {
    console.error('Error fetching attendance records:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch attendance records' });
  }
});

// Update attendance record
app.put('/api/attendance/records/:recordId', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const { recordId } = req.params;
    const { status, notes, checkInTime, checkOutTime } = req.body;
    
    // Get user permissions
    const [userInfo] = await db.execute(\`
      SELECT ap.*, up.organizational_level
      FROM user_profiles up
      LEFT JOIN attendance_permissions ap ON up.id = ap.user_id
      WHERE up.id = ?
    \`, [userId]);
    
    if (userInfo.length === 0) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    
    const user = userInfo[0];
    const canUpdate = user.can_update_attendance !== false; // Default to true if not set
    
    if (!canUpdate) {
      return res.status(403).json({ success: false, message: 'No permission to update attendance' });
    }

    // Get the attendance record
    const [record] = await db.execute(\`
      SELECT ar.*, up.team_id, up.branch_id, up.zone_id
      FROM attendance_records ar
      JOIN user_profiles up ON ar.user_id = up.id
      WHERE ar.id = ?
    \`, [recordId]);
    
    if (record.length === 0) {
      return res.status(404).json({ success: false, message: 'Attendance record not found' });
    }
    
    const attendanceRecord = record[0];
    
    // Check if user has permission to update this specific record
    let hasPermission = false;
    const scope = user.attendance_scope || 'own';
    
    switch (scope) {
      case 'own':
        hasPermission = attendanceRecord.user_id === userId;
        break;
      case 'team':
        hasPermission = attendanceRecord.team_id === user.team_id;
        break;
      case 'branch':
        hasPermission = attendanceRecord.branch_id === user.branch_id;
        break;
      case 'zone':
        hasPermission = attendanceRecord.zone_id === user.zone_id;
        break;
      case 'all':
        hasPermission = true;
        break;
    }
    
    if (!hasPermission) {
      return res.status(403).json({ success: false, message: 'No permission to update this attendance record' });
    }

    // Update the record
    await db.execute(\`
      UPDATE attendance_records 
      SET 
        status = ?,
        notes = ?,
        check_in_time = ?,
        check_out_time = ?,
        is_manually_updated = TRUE,
        updated_by = ?,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    \`, [status, notes, checkInTime, checkOutTime, userId, recordId]);

    // Get updated record
    const [updatedRecord] = await db.execute(\`
      SELECT 
        ar.*,
        up.full_name as user_name,
        up.email as user_email,
        updater.full_name as updated_by_name
      FROM attendance_records ar
      JOIN user_profiles up ON ar.user_id = up.id
      LEFT JOIN user_profiles updater ON ar.updated_by = updater.id
      WHERE ar.id = ?
    \`, [recordId]);

    res.json({
      success: true,
      data: updatedRecord[0],
      message: 'Attendance record updated successfully'
    });

  } catch (error) {
    console.error('Error updating attendance record:', error);
    res.status(500).json({ success: false, message: 'Failed to update attendance record' });
  }
});

// Get attendance summary/dashboard
app.get('/api/attendance/summary', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const { startDate, endDate } = req.query;
    
    // Get user permissions and scope
    const [userInfo] = await db.execute(\`
      SELECT ap.*, up.organizational_level, up.zone_id, up.branch_id, up.team_id
      FROM user_profiles up
      LEFT JOIN attendance_permissions ap ON up.id = ap.user_id
      WHERE up.id = ?
    \`, [userId]);
    
    const user = userInfo[0];
    let scope = user.attendance_scope || 'own';
    
    // Default scope
    if (!user.attendance_scope) {
      switch (user.organizational_level) {
        case 'general_manager': scope = 'all'; break;
        case 'zonal_manager': scope = 'zone'; break;
        case 'regional_manager': scope = 'region'; break;
        case 'branch_manager': scope = 'branch'; break;
        case 'team_leader': scope = 'team'; break;
        default: scope = 'own';
      }
    }

    // Build WHERE clause
    let whereClause = 'WHERE 1=1';
    let params = [];
    
    // Apply scope filtering
    switch (scope) {
      case 'own':
        whereClause += ' AND ar.user_id = ?';
        params.push(userId);
        break;
      case 'team':
        if (user.team_id) {
          whereClause += ' AND up.team_id = ?';
          params.push(user.team_id);
        }
        break;
      case 'branch':
        if (user.branch_id) {
          whereClause += ' AND up.branch_id = ?';
          params.push(user.branch_id);
        }
        break;
      case 'zone':
        if (user.zone_id) {
          whereClause += ' AND up.zone_id = ?';
          params.push(user.zone_id);
        }
        break;
    }
    
    // Apply date filters
    if (startDate) {
      whereClause += ' AND ar.attendance_date >= ?';
      params.push(startDate);
    }
    if (endDate) {
      whereClause += ' AND ar.attendance_date <= ?';
      params.push(endDate);
    }

    // Get summary statistics
    const [summaryStats] = await db.execute(\`
      SELECT 
        COUNT(*) as total_records,
        COUNT(CASE WHEN ar.status = 'present' THEN 1 END) as present_count,
        COUNT(CASE WHEN ar.status = 'absent' THEN 1 END) as absent_count,
        COUNT(CASE WHEN ar.status = 'late' THEN 1 END) as late_count,
        COUNT(CASE WHEN ar.status = 'half_day' THEN 1 END) as half_day_count,
        COUNT(CASE WHEN ar.status = 'leave' THEN 1 END) as leave_count,
        COUNT(DISTINCT ar.user_id) as unique_users,
        COUNT(DISTINCT ar.attendance_date) as unique_dates
      FROM attendance_records ar
      JOIN user_profiles up ON ar.user_id = up.id
      \${whereClause}
    \`, params);

    // Get daily attendance trend
    const [dailyTrend] = await db.execute(\`
      SELECT 
        ar.attendance_date,
        COUNT(*) as total_records,
        COUNT(CASE WHEN ar.status = 'present' THEN 1 END) as present_count,
        COUNT(CASE WHEN ar.status = 'absent' THEN 1 END) as absent_count,
        ROUND(COUNT(CASE WHEN ar.status = 'present' THEN 1 END) * 100.0 / COUNT(*), 1) as attendance_rate
      FROM attendance_records ar
      JOIN user_profiles up ON ar.user_id = up.id
      \${whereClause}
      GROUP BY ar.attendance_date
      ORDER BY ar.attendance_date DESC
      LIMIT 7
    \`, params);

    // Get attendance by organizational level (if scope allows)
    let levelBreakdown = [];
    if (scope !== 'own') {
      const [levelStats] = await db.execute(\`
        SELECT 
          up.organizational_level,
          COUNT(*) as total_records,
          COUNT(CASE WHEN ar.status = 'present' THEN 1 END) as present_count,
          ROUND(COUNT(CASE WHEN ar.status = 'present' THEN 1 END) * 100.0 / COUNT(*), 1) as attendance_rate
        FROM attendance_records ar
        JOIN user_profiles up ON ar.user_id = up.id
        \${whereClause}
        GROUP BY up.organizational_level
        ORDER BY attendance_rate DESC
      \`, params);
      levelBreakdown = levelStats;
    }

    res.json({
      success: true,
      data: {
        summary: summaryStats[0],
        dailyTrend: dailyTrend.reverse(),
        levelBreakdown,
        filters: { startDate, endDate },
        scope
      }
    });

  } catch (error) {
    console.error('Error generating attendance summary:', error);
    res.status(500).json({ success: false, message: 'Failed to generate attendance summary' });
  }
});

// Mark attendance automatically when first activity is created
app.post('/api/attendance/auto-mark', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const { activityDate } = req.body;
    
    const attendanceDate = activityDate ? activityDate.split('T')[0] : new Date().toISOString().split('T')[0];
    
    // Check if attendance already exists
    const [existing] = await db.execute(\`
      SELECT id FROM attendance_records 
      WHERE user_id = ? AND attendance_date = ?
    \`, [userId, attendanceDate]);
    
    if (existing.length === 0) {
      // Create new attendance record
      const attendanceId = \`att_\${Date.now()}_\${Math.random().toString(36).substr(2, 8)}\`;
      const now = new Date();
      
      await db.execute(\`
        INSERT INTO attendance_records 
        (id, user_id, attendance_date, status, first_activity_time, total_activities, is_auto_marked)
        VALUES (?, ?, ?, 'present', ?, 1, TRUE)
      \`, [attendanceId, userId, attendanceDate, now]);
      
      res.json({
        success: true,
        data: { id: attendanceId, status: 'present', attendance_date: attendanceDate },
        message: 'Attendance marked automatically'
      });
    } else {
      // Update existing record
      await db.execute(\`
        UPDATE attendance_records 
        SET 
          last_activity_time = CURRENT_TIMESTAMP,
          total_activities = total_activities + 1
        WHERE user_id = ? AND attendance_date = ?
      \`, [userId, attendanceDate]);
      
      res.json({
        success: true,
        message: 'Attendance updated with new activity'
      });
    }

  } catch (error) {
    console.error('Error auto-marking attendance:', error);
    res.status(500).json({ success: false, message: 'Failed to mark attendance' });
  }
});

// Get users for attendance filtering (based on scope)
app.get('/api/attendance/users', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    
    // Get user permissions
    const [userInfo] = await db.execute(\`
      SELECT ap.*, up.organizational_level, up.zone_id, up.branch_id, up.team_id
      FROM user_profiles up
      LEFT JOIN attendance_permissions ap ON up.id = ap.user_id
      WHERE up.id = ?
    \`, [userId]);
    
    const user = userInfo[0];
    let scope = user.attendance_scope || 'own';
    
    // Build WHERE clause based on scope
    let whereClause = 'WHERE up.status = "active"';
    let params = [];
    
    switch (scope) {
      case 'own':
        whereClause += ' AND up.id = ?';
        params.push(userId);
        break;
      case 'team':
        if (user.team_id) {
          whereClause += ' AND up.team_id = ?';
          params.push(user.team_id);
        }
        break;
      case 'branch':
        if (user.branch_id) {
          whereClause += ' AND up.branch_id = ?';
          params.push(user.branch_id);
        }
        break;
      case 'zone':
        if (user.zone_id) {
          whereClause += ' AND up.zone_id = ?';
          params.push(user.zone_id);
        }
        break;
      case 'all':
        // No additional filtering
        break;
    }

    const [users] = await db.execute(\`
      SELECT 
        up.id,
        up.full_name,
        up.email,
        up.organizational_level,
        t.name as team_name,
        b.name as branch_name,
        z.name as zone_name
      FROM user_profiles up
      LEFT JOIN teams t ON up.team_id = t.id
      LEFT JOIN branches b ON up.branch_id = b.id
      LEFT JOIN zones z ON up.zone_id = z.id
      \${whereClause}
      ORDER BY up.full_name
    \`, params);

    res.json({
      success: true,
      data: users,
      scope
    });

  } catch (error) {
    console.error('Error fetching users for attendance:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch users' });
  }
});

// ============================================================================
// END ATTENDANCE MODULE
// ============================================================================
`;

// Find the position to insert the attendance endpoints (before the health check)
const healthCheckIndex = serverContent.indexOf('// Health check endpoint');
if (healthCheckIndex === -1) {
  console.error('Could not find health check endpoint in server file');
  process.exit(1);
}

// Insert the attendance endpoints
const beforeHealthCheck = serverContent.substring(0, healthCheckIndex);
const afterHealthCheck = serverContent.substring(healthCheckIndex);

const newServerContent = beforeHealthCheck + attendanceEndpoints + '\n' + afterHealthCheck;

// Write the updated server file
fs.writeFileSync(serverPath, newServerContent, 'utf8');

console.log('✅ Successfully added attendance endpoints to server.cjs');
console.log('📋 Added endpoints:');
console.log('  - GET /api/attendance/permissions');
console.log('  - GET /api/attendance/records');
console.log('  - PUT /api/attendance/records/:recordId');
console.log('  - GET /api/attendance/summary');
console.log('  - POST /api/attendance/auto-mark');
console.log('  - GET /api/attendance/users');
console.log('\n🚀 Restart your server to use the new endpoints');
