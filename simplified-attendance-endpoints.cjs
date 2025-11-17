// ============================================================================
// SIMPLIFIED ATTENDANCE MODULE
// Two permissions: has_attendance (tracked users) and see_attendance (viewers/updaters)
// ============================================================================

// Get user attendance permissions (simplified)
function getAttendancePermissions() {
  return async (req, res) => {
    try {
      const userId = req.user.userId || req.user.id;
      
      // Check user permissions - has_attendance (p065) or see_attendance (p066)
      const [permissions] = await req.app.locals.db.execute(`
        SELECT DISTINCT p.id, p.name, p.description
        FROM user_roles ur
        JOIN role_permissions rp ON ur.role_id = rp.role_id
        JOIN permissions p ON rp.permission_id = p.id
        WHERE ur.user_id = ? 
        AND p.id IN ('p065', 'p066')
        AND ur.status = 'active'
      `, [userId]);

      const hasAttendance = permissions.some(p => p.id === 'p065'); // has_attendance
      const seeAttendance = permissions.some(p => p.id === 'p066'); // see_attendance

      // Get user organizational info
      const [userInfo] = await req.app.locals.db.execute(`
        SELECT id, full_name, email, organizational_level, zone_id, branch_id, team_id
        FROM user_profiles WHERE id = ?
      `, [userId]);

      if (userInfo.length === 0) {
        return res.status(404).json({ success: false, message: 'User not found' });
      }

      res.json({
        success: true,
        data: {
          has_attendance: hasAttendance,
          see_attendance: seeAttendance,
          user: userInfo[0]
        }
      });
    } catch (error) {
      console.error('Error getting attendance permissions:', error);
      res.status(500).json({ success: false, message: 'Failed to get permissions' });
    }
  };
}

// Get attendance records (only for see_attendance users)
function getAttendanceRecords() {
  return async (req, res) => {
    try {
      const userId = req.user.id;
      const { startDate, endDate, userFilter, status, page = 1, limit = 50 } = req.query;
      
      // Check if user has see_attendance permission
      const [permissions] = await req.app.locals.db.execute(`
        SELECT COUNT(*) as has_permission
        FROM user_roles ur
        JOIN role_permissions rp ON ur.role_id = rp.role_id
        WHERE ur.user_id = ? AND rp.permission_id = 'p066' AND ur.status = 'active'
      `, [userId]);

      if (permissions[0].has_permission === 0) {
        return res.status(403).json({ 
          success: false, 
          message: 'You do not have permission to view attendance records' 
        });
      }

      // Build WHERE clause for filters
      let whereClause = 'WHERE 1=1';
      let params = [];
      
      // Apply date filters
      if (startDate) {
        whereClause += ' AND ar.attendance_date >= ?';
        params.push(startDate);
      }
      if (endDate) {
        whereClause += ' AND ar.attendance_date <= ?';
        params.push(endDate);
      }
      
      // Apply user filter (search by name or email)
      if (userFilter) {
        whereClause += ' AND (up.full_name LIKE ? OR up.email LIKE ?)';
        params.push(`%${userFilter}%`, `%${userFilter}%`);
      }
      
      // Apply status filter
      if (status) {
        whereClause += ' AND ar.status = ?';
        params.push(status);
      }

      // Get total count
      const [countResult] = await req.app.locals.db.execute(`
        SELECT COUNT(*) as total
        FROM attendance_records ar
        JOIN user_profiles up ON ar.user_id = up.id
        ${whereClause}
      `, params);

      // Get paginated results
      const offset = (page - 1) * limit;
      const [records] = await req.app.locals.db.execute(`
        SELECT 
          ar.id,
          ar.user_id,
          ar.attendance_date,
          ar.status,
          ar.first_activity_time,
          ar.last_activity_time,
          ar.total_activities,
          ar.notes,
          ar.updated_by,
          ar.updated_at_custom as updated_at,
          ar.created_at,
          up.full_name as user_name,
          up.email as user_email,
          up.organizational_level,
          t.name as team_name,
          b.name as branch_name,
          z.name as zone_name,
          updater.full_name as updated_by_name,
          DAYNAME(ar.attendance_date) as day_name
        FROM attendance_records ar
        JOIN user_profiles up ON ar.user_id = up.id
        LEFT JOIN teams t ON up.team_id = t.id
        LEFT JOIN branches b ON up.branch_id = b.id
        LEFT JOIN zones z ON up.zone_id = z.id
        LEFT JOIN user_profiles updater ON ar.updated_by = updater.id
        ${whereClause}
        ORDER BY ar.attendance_date DESC, up.full_name ASC
        LIMIT ? OFFSET ?
      `, [...params, parseInt(limit), parseInt(offset)]);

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
          filters: { startDate, endDate, userFilter, status }
        }
      });

    } catch (error) {
      console.error('Error fetching attendance records:', error);
      res.status(500).json({ success: false, message: 'Failed to fetch attendance records' });
    }
  };
}

// Update attendance record (only for see_attendance users)
function updateAttendanceRecord() {
  return async (req, res) => {
    try {
      const userId = req.user.id;
      const { recordId } = req.params;
      const { status, notes } = req.body;
      
      // Check if user has see_attendance permission
      const [permissions] = await req.app.locals.db.execute(`
        SELECT COUNT(*) as has_permission
        FROM user_roles ur
        JOIN role_permissions rp ON ur.role_id = rp.role_id
        WHERE ur.user_id = ? AND rp.permission_id = 'p066' AND ur.status = 'active'
      `, [userId]);

      if (permissions[0].has_permission === 0) {
        return res.status(403).json({ 
          success: false, 
          message: 'You do not have permission to update attendance records' 
        });
      }

      // Get the attendance record to verify it exists
      const [record] = await req.app.locals.db.execute(`
        SELECT ar.id FROM attendance_records ar WHERE ar.id = ?
      `, [recordId]);
      
      if (record.length === 0) {
        return res.status(404).json({ success: false, message: 'Attendance record not found' });
      }

      // Update the record
      await req.app.locals.db.execute(`
        UPDATE attendance_records 
        SET 
          status = ?,
          notes = ?,
          updated_by = ?,
          updated_at_custom = CURRENT_TIMESTAMP
        WHERE id = ?
      `, [status, notes, userId, recordId]);

      // Get updated record with full details
      const [updatedRecord] = await req.app.locals.db.execute(`
        SELECT 
          ar.*,
          up.full_name as user_name,
          up.email as user_email,
          updater.full_name as updated_by_name
        FROM attendance_records ar
        JOIN user_profiles up ON ar.user_id = up.id
        LEFT JOIN user_profiles updater ON ar.updated_by = updater.id
        WHERE ar.id = ?
      `, [recordId]);

      res.json({
        success: true,
        data: updatedRecord[0],
        message: 'Attendance record updated successfully'
      });

    } catch (error) {
      console.error('Error updating attendance record:', error);
      res.status(500).json({ success: false, message: 'Failed to update attendance record' });
    }
  };
}

// Get attendance summary/dashboard (only for see_attendance users)
function getAttendanceSummary() {
  return async (req, res) => {
    try {
      const userId = req.user.id;
      const { startDate, endDate } = req.query;
      
      // Check if user has see_attendance permission
      const [permissions] = await req.app.locals.db.execute(`
        SELECT COUNT(*) as has_permission
        FROM user_roles ur
        JOIN role_permissions rp ON ur.role_id = rp.role_id
        WHERE ur.user_id = ? AND rp.permission_id = 'p066' AND ur.status = 'active'
      `, [userId]);

      if (permissions[0].has_permission === 0) {
        return res.status(403).json({ 
          success: false, 
          message: 'You do not have permission to view attendance summary' 
        });
      }

      // Build WHERE clause
      let whereClause = 'WHERE 1=1';
      let params = [];
      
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
      const [summaryStats] = await req.app.locals.db.execute(`
        SELECT 
          COUNT(*) as total_records,
          COUNT(CASE WHEN ar.status = 'present' THEN 1 END) as present_count,
          COUNT(CASE WHEN ar.status = 'absent' THEN 1 END) as absent_count,
          COUNT(DISTINCT ar.user_id) as unique_users,
          COUNT(DISTINCT ar.attendance_date) as unique_dates
        FROM attendance_records ar
        JOIN user_profiles up ON ar.user_id = up.id
        ${whereClause}
      `, params);

      // Get daily attendance trend
      const [dailyTrend] = await req.app.locals.db.execute(`
        SELECT 
          ar.attendance_date,
          COUNT(*) as total_records,
          COUNT(CASE WHEN ar.status = 'present' THEN 1 END) as present_count,
          COUNT(CASE WHEN ar.status = 'absent' THEN 1 END) as absent_count,
          ROUND(COUNT(CASE WHEN ar.status = 'present' THEN 1 END) * 100.0 / COUNT(*), 1) as attendance_rate
        FROM attendance_records ar
        JOIN user_profiles up ON ar.user_id = up.id
        ${whereClause}
        GROUP BY ar.attendance_date
        ORDER BY ar.attendance_date DESC
        LIMIT 7
      `, params);

      // Get attendance by organizational level
      const [levelBreakdown] = await req.app.locals.db.execute(`
        SELECT 
          up.organizational_level,
          COUNT(*) as total_records,
          COUNT(CASE WHEN ar.status = 'present' THEN 1 END) as present_count,
          ROUND(COUNT(CASE WHEN ar.status = 'present' THEN 1 END) * 100.0 / COUNT(*), 1) as attendance_rate
        FROM attendance_records ar
        JOIN user_profiles up ON ar.user_id = up.id
        ${whereClause}
        GROUP BY up.organizational_level
        ORDER BY attendance_rate DESC
      `, params);

      res.json({
        success: true,
        data: {
          summary: summaryStats[0],
          dailyTrend: dailyTrend.reverse(),
          levelBreakdown,
          filters: { startDate, endDate }
        }
      });

    } catch (error) {
      console.error('Error generating attendance summary:', error);
      res.status(500).json({ success: false, message: 'Failed to generate attendance summary' });
    }
  };
}

// Get users with has_attendance permission (for filtering)
function getAttendanceUsers() {
  return async (req, res) => {
    try {
      const userId = req.user.id;
      
      // Check if user has see_attendance permission
      const [permissions] = await req.app.locals.db.execute(`
        SELECT COUNT(*) as has_permission
        FROM user_roles ur
        JOIN role_permissions rp ON ur.role_id = rp.role_id
        WHERE ur.user_id = ? AND rp.permission_id = 'p066' AND ur.status = 'active'
      `, [userId]);

      if (permissions[0].has_permission === 0) {
        return res.status(403).json({ 
          success: false, 
          message: 'You do not have permission to view attendance users' 
        });
      }

      // Get all users with has_attendance permission
      const [users] = await req.app.locals.db.execute(`
        SELECT DISTINCT
          up.id,
          up.full_name,
          up.email,
          up.organizational_level,
          t.name as team_name,
          b.name as branch_name,
          z.name as zone_name
        FROM user_profiles up
        JOIN user_roles ur ON up.id = ur.user_id
        JOIN role_permissions rp ON ur.role_id = rp.role_id
        LEFT JOIN teams t ON up.team_id = t.id
        LEFT JOIN branches b ON up.branch_id = b.id
        LEFT JOIN zones z ON up.zone_id = z.id
        WHERE rp.permission_id = 'p065'
        AND up.status = 'active'
        AND ur.status = 'active'
        ORDER BY up.full_name
      `);

      res.json({
        success: true,
        data: users
      });

    } catch (error) {
      console.error('Error fetching attendance users:', error);
      res.status(500).json({ success: false, message: 'Failed to fetch users' });
    }
  };
}

module.exports = {
  getAttendancePermissions,
  getAttendanceRecords,
  updateAttendanceRecord,
  getAttendanceSummary,
  getAttendanceUsers
};
