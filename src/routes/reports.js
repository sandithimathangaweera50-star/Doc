// Reports Routes
// Express routes for the comprehensive reporting system

import express from 'express';
import { authenticateToken } from '../middleware/auth.js';
import { checkPermissions } from '../middleware/permissions.js';
import {
  getActivitySummaryReport,
  getPerformanceReport,
  getReportTemplates,
  exportReportPDF,
  exportReportExcel,
  downloadExport,
  getExportHistory,
  getUserReportPermissions
} from '../api/reports.js';

const router = express.Router();

// Apply authentication to all routes
router.use(authenticateToken);

// Get user's report permissions and scope
router.get('/permissions', async (req, res) => {
  try {
    const permissions = await getUserReportPermissions(req.user.id);
    res.json({
      success: true,
      data: permissions
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to get report permissions',
      error: error.message
    });
  }
});

// Get activity summary report
router.get('/activity-summary', 
  checkPermissions(['reports.view_own']), 
  getActivitySummaryReport
);

// Get performance report (requires higher permissions)
router.get('/performance', 
  checkPermissions(['reports.view_performance']), 
  getPerformanceReport
);

// Get available report templates
router.get('/templates', 
  checkPermissions(['reports.view_own']), 
  getReportTemplates
);

// Export reports
router.post('/export/pdf', 
  checkPermissions(['reports.export_pdf']), 
  exportReportPDF
);

router.post('/export/excel', 
  checkPermissions(['reports.export_excel']), 
  exportReportExcel
);

// Download exported file
router.get('/download/:exportId', downloadExport);

// Get export history
router.get('/exports', 
  checkPermissions(['reports.view_own']), 
  getExportHistory
);

// Get zone-wise activity report
router.get('/zones', checkPermissions(['reports.view_zone']), async (req, res) => {
  try {
    const userId = req.user.id;
    const filters = req.query;
    
    const userPermissions = await getUserReportPermissions(userId);
    
    // Build query based on permissions
    let whereClause = "WHERE al.status != 'rejected'";
    let params = [];
    
    if (userPermissions.report_scope === 'zone' && userPermissions.zone_id) {
      whereClause += " AND al.zone_id = ?";
      params.push(userPermissions.zone_id);
    }
    
    if (filters.startDate) {
      whereClause += " AND DATE(al.created_at) >= ?";
      params.push(filters.startDate);
    }
    if (filters.endDate) {
      whereClause += " AND DATE(al.created_at) <= ?";
      params.push(filters.endDate);
    }

    const [results] = await req.db.execute(`
      SELECT 
        z.id as zone_id,
        z.name as zone_name,
        COUNT(al.id) as total_activities,
        COUNT(CASE WHEN al.status = 'approved' THEN 1 END) as approved_count,
        COUNT(CASE WHEN al.status = 'pending' THEN 1 END) as pending_count,
        COUNT(DISTINCT al.user_id) as unique_users,
        COUNT(DISTINCT al.branch_id) as branch_count
      FROM zones z
      LEFT JOIN report_activity_summary al ON z.id = al.zone_id
      ${whereClause}
      GROUP BY z.id, z.name
      ORDER BY total_activities DESC
    `, params);

    res.json({
      success: true,
      data: results,
      filters,
      scope: userPermissions.report_scope
    });

  } catch (error) {
    console.error('Error generating zone report:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate zone report',
      error: error.message
    });
  }
});

// Get branch-wise activity report
router.get('/branches', checkPermissions(['reports.view_branch']), async (req, res) => {
  try {
    const userId = req.user.id;
    const filters = req.query;
    
    const userPermissions = await getUserReportPermissions(userId);
    
    let whereClause = "WHERE al.status != 'rejected'";
    let params = [];
    
    // Apply scope filtering
    if (userPermissions.report_scope === 'branch' && userPermissions.branch_id) {
      whereClause += " AND al.branch_id = ?";
      params.push(userPermissions.branch_id);
    } else if (userPermissions.report_scope === 'zone' && userPermissions.zone_id) {
      whereClause += " AND al.zone_id = ?";
      params.push(userPermissions.zone_id);
    }
    
    if (filters.startDate) {
      whereClause += " AND DATE(al.created_at) >= ?";
      params.push(filters.startDate);
    }
    if (filters.endDate) {
      whereClause += " AND DATE(al.created_at) <= ?";
      params.push(filters.endDate);
    }
    if (filters.zoneId) {
      whereClause += " AND al.zone_id = ?";
      params.push(filters.zoneId);
    }

    const [results] = await req.db.execute(`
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
      LEFT JOIN report_activity_summary al ON b.id = al.branch_id
      ${whereClause}
      GROUP BY b.id, b.name, b.code, z.name
      ORDER BY total_activities DESC
    `, params);

    res.json({
      success: true,
      data: results,
      filters,
      scope: userPermissions.report_scope
    });

  } catch (error) {
    console.error('Error generating branch report:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate branch report',
      error: error.message
    });
  }
});

// Get team-wise activity report
router.get('/teams', checkPermissions(['reports.view_team']), async (req, res) => {
  try {
    const userId = req.user.id;
    const filters = req.query;
    
    const userPermissions = await getUserReportPermissions(userId);
    
    let whereClause = "WHERE al.status != 'rejected'";
    let params = [];
    
    // Apply scope filtering
    if (userPermissions.report_scope === 'team' && userPermissions.team_id) {
      whereClause += " AND al.team_id = ?";
      params.push(userPermissions.team_id);
    } else if (userPermissions.report_scope === 'branch' && userPermissions.branch_id) {
      whereClause += " AND al.branch_id = ?";
      params.push(userPermissions.branch_id);
    } else if (userPermissions.report_scope === 'zone' && userPermissions.zone_id) {
      whereClause += " AND al.zone_id = ?";
      params.push(userPermissions.zone_id);
    }
    
    if (filters.startDate) {
      whereClause += " AND DATE(al.created_at) >= ?";
      params.push(filters.startDate);
    }
    if (filters.endDate) {
      whereClause += " AND DATE(al.created_at) <= ?";
      params.push(filters.endDate);
    }
    if (filters.branchId) {
      whereClause += " AND al.branch_id = ?";
      params.push(filters.branchId);
    }

    const [results] = await req.db.execute(`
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
      LEFT JOIN report_activity_summary al ON t.id = al.team_id
      ${whereClause}
      GROUP BY t.id, t.name, b.name, z.name, up.full_name
      ORDER BY total_activities DESC
    `, params);

    res.json({
      success: true,
      data: results,
      filters,
      scope: userPermissions.report_scope
    });

  } catch (error) {
    console.error('Error generating team report:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate team report',
      error: error.message
    });
  }
});

// Get advisor-wise activity report
router.get('/advisors', checkPermissions(['reports.view_team']), async (req, res) => {
  try {
    const userId = req.user.id;
    const filters = req.query;
    
    const userPermissions = await getUserReportPermissions(userId);
    
    let whereClause = "WHERE al.status != 'rejected'";
    let params = [];
    
    // Apply scope filtering
    if (userPermissions.report_scope === 'own') {
      whereClause += " AND al.user_id = ?";
      params.push(userId);
    } else if (userPermissions.report_scope === 'team' && userPermissions.team_id) {
      whereClause += " AND al.team_id = ?";
      params.push(userPermissions.team_id);
    } else if (userPermissions.report_scope === 'branch' && userPermissions.branch_id) {
      whereClause += " AND al.branch_id = ?";
      params.push(userPermissions.branch_id);
    }
    
    if (filters.startDate) {
      whereClause += " AND DATE(al.created_at) >= ?";
      params.push(filters.startDate);
    }
    if (filters.endDate) {
      whereClause += " AND DATE(al.created_at) <= ?";
      params.push(filters.endDate);
    }
    if (filters.teamId) {
      whereClause += " AND al.team_id = ?";
      params.push(filters.teamId);
    }

    const [results] = await req.db.execute(`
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
      LEFT JOIN report_activity_summary al ON up.id = al.created_by
      ${whereClause}
      GROUP BY up.id, up.full_name, up.email, up.organizational_level, t.name, b.name, z.name
      HAVING total_activities > 0
      ORDER BY total_activities DESC, approval_rate DESC
    `, params);

    res.json({
      success: true,
      data: results,
      filters,
      scope: userPermissions.report_scope
    });

  } catch (error) {
    console.error('Error generating advisor report:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate advisor report',
      error: error.message
    });
  }
});

// Get dashboard summary for reports
router.get('/dashboard', checkPermissions(['reports.view_own']), async (req, res) => {
  try {
    const userId = req.user.id;
    const userPermissions = await getUserReportPermissions(userId);
    
    // Get date range (default to last 30 days)
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - 30);
    
    let whereClause = "WHERE al.status != 'rejected' AND al.created_at >= ? AND al.created_at <= ?";
    let params = [startDate.toISOString().split('T')[0], endDate.toISOString().split('T')[0]];
    
    // Apply scope filtering
    switch (userPermissions.report_scope) {
      case 'own':
        whereClause += " AND al.user_id = ?";
        params.push(userId);
        break;
      case 'team':
        if (userPermissions.team_id) {
          whereClause += " AND al.team_id = ?";
          params.push(userPermissions.team_id);
        }
        break;
      case 'branch':
        if (userPermissions.branch_id) {
          whereClause += " AND al.branch_id = ?";
          params.push(userPermissions.branch_id);
        }
        break;
      case 'zone':
        if (userPermissions.zone_id) {
          whereClause += " AND al.zone_id = ?";
          params.push(userPermissions.zone_id);
        }
        break;
    }

    // Get summary statistics
    const [summaryStats] = await req.db.execute(`
      SELECT 
        COUNT(*) as total_activities,
        COUNT(CASE WHEN al.status = 'approved' THEN 1 END) as approved_count,
        COUNT(CASE WHEN al.status = 'pending' THEN 1 END) as pending_count,
        COUNT(DISTINCT al.user_id) as active_users,
        COUNT(DISTINCT DATE(al.created_at)) as active_days
      FROM report_activity_summary al
      ${whereClause}
    `, params);

    // Get daily activity trend
    const [dailyTrend] = await req.db.execute(`
      SELECT 
        DATE(al.created_at) as activity_date,
        COUNT(*) as daily_count,
        COUNT(CASE WHEN al.status = 'approved' THEN 1 END) as approved_count
      FROM report_activity_summary al
      ${whereClause}
      GROUP BY DATE(al.created_at)
      ORDER BY activity_date DESC
      LIMIT 7
    `, params);

    // Get top performers (if user has permission)
    let topPerformers = [];
    if (userPermissions.report_scope !== 'own') {
      const [performers] = await req.db.execute(`
        SELECT 
          al.creator_name,
          COUNT(*) as activity_count,
          COUNT(CASE WHEN al.status = 'approved' THEN 1 END) as approved_count
        FROM report_activity_summary al
        ${whereClause}
        GROUP BY al.created_by, al.creator_name
        ORDER BY activity_count DESC
        LIMIT 5
      `, params);
      topPerformers = performers;
    }

    res.json({
      success: true,
      data: {
        summary: summaryStats[0],
        dailyTrend: dailyTrend.reverse(), // Show oldest to newest
        topPerformers,
        dateRange: {
          startDate: startDate.toISOString().split('T')[0],
          endDate: endDate.toISOString().split('T')[0]
        },
        scope: userPermissions.report_scope
      }
    });

  } catch (error) {
    console.error('Error generating dashboard data:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate dashboard data',
      error: error.message
    });
  }
});

export default router;
