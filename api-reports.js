/**
 * Reports API Routes
 * Handles activity report generation, filtering, and exports
 */

import express from 'express';
import { v4 as uuidv4 } from 'uuid';
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

const router = express.Router();

// Utility function to get database connection
async function getConnection() {
  return await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'lolc',
  });
}

// Middleware to check permissions
async function checkPermission(req, res, next, permissionName) {
  const userId = req.user?.id;
  
  if (!userId) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const connection = await getConnection();
  try {
    const [permissions] = await connection.execute(`
      SELECT COUNT(*) as has_permission
      FROM user_roles ur
      JOIN role_permissions rp ON ur.role_id = rp.role_id
      JOIN permissions p ON rp.permission_id = p.id
      WHERE ur.user_id = ? AND p.name = ?
    `, [userId, permissionName]);

    if (permissions[0].has_permission === 0) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }

    next();
  } finally {
    await connection.end();
  }
}

/**
 * GET /api/reports
 * Get list of reports with optional filtering
 */
router.get('/', async (req, res) => {
  const connection = await getConnection();
  const userId = req.user?.id;
  const { report_type, status, date_from, date_to, limit = 50, offset = 0 } = req.query;

  try {
    let query = `
      SELECT 
        r.*,
        u.full_name as generated_by_name,
        u.email as generated_by_email
      FROM reports r
      JOIN user_profiles u ON r.generated_by = u.id
      WHERE 1=1
    `;
    const params = [];

    // Filter by report type
    if (report_type) {
      query += ` AND r.report_type = ?`;
      params.push(report_type);
    }

    // Filter by status
    if (status) {
      query += ` AND r.status = ?`;
      params.push(status);
    }

    // Filter by date range
    if (date_from) {
      query += ` AND r.generated_at >= ?`;
      params.push(date_from);
    }

    if (date_to) {
      query += ` AND r.generated_at <= ?`;
      params.push(date_to);
    }

    // Check user permissions and add appropriate filters
    const [permissions] = await connection.execute(`
      SELECT p.name
      FROM user_roles ur
      JOIN role_permissions rp ON ur.role_id = rp.role_id
      JOIN permissions p ON rp.permission_id = p.id
      WHERE ur.user_id = ? AND p.category = 'reports'
    `, [userId]);

    const hasViewAll = permissions.some(p => p.name === 'reports.view_all');
    
    if (!hasViewAll) {
      // User can only see their own reports or reports shared with them
      query += ` AND (r.generated_by = ? OR r.is_public = TRUE OR JSON_CONTAINS(r.shared_with, ?, '$'))`;
      params.push(userId, `"${userId}"`);
    }

    query += ` ORDER BY r.generated_at DESC LIMIT ? OFFSET ?`;
    params.push(parseInt(limit), parseInt(offset));

    const [reports] = await connection.execute(query, params);

    // Get total count
    let countQuery = `SELECT COUNT(*) as total FROM reports r WHERE 1=1`;
    const countParams = [];
    
    if (report_type) {
      countQuery += ` AND r.report_type = ?`;
      countParams.push(report_type);
    }
    if (status) {
      countQuery += ` AND r.status = ?`;
      countParams.push(status);
    }
    if (date_from) {
      countQuery += ` AND r.generated_at >= ?`;
      countParams.push(date_from);
    }
    if (date_to) {
      countQuery += ` AND r.generated_at <= ?`;
      countParams.push(date_to);
    }

    if (!hasViewAll) {
      countQuery += ` AND (r.generated_by = ? OR r.is_public = TRUE OR JSON_CONTAINS(r.shared_with, ?, '$'))`;
      countParams.push(userId, `"${userId}"`);
    }

    const [countResult] = await connection.execute(countQuery, countParams);

    res.json({
      reports,
      total: countResult[0].total,
      limit: parseInt(limit),
      offset: parseInt(offset)
    });

  } catch (error) {
    console.error('Error fetching reports:', error);
    res.status(500).json({ error: 'Failed to fetch reports' });
  } finally {
    await connection.end();
  }
});

/**
 * POST /api/reports/generate
 * Generate a new report based on filters
 */
router.post('/generate', async (req, res) => {
  const connection = await getConnection();
  const userId = req.user?.id;
  const { 
    title,
    description,
    report_type,
    filters,
    auto_export
  } = req.body;

  try {
    // Validate required fields
    if (!title || !report_type || !filters) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Check permissions based on report scope
    const requiredPermission = getRequiredPermission(report_type, filters);
    const [permissions] = await connection.execute(`
      SELECT COUNT(*) as has_permission
      FROM user_roles ur
      JOIN role_permissions rp ON ur.role_id = rp.role_id
      JOIN permissions p ON rp.permission_id = p.id
      WHERE ur.user_id = ? AND p.name = ?
    `, [userId, requiredPermission]);

    if (permissions[0].has_permission === 0) {
      return res.status(403).json({ error: 'Insufficient permissions to generate this report' });
    }

    const reportId = uuidv4();

    // Insert report record
    await connection.execute(`
      INSERT INTO reports (
        id, title, description, report_type, filters, 
        generated_by, status, exported_as
      ) VALUES (?, ?, ?, ?, ?, ?, 'generating', 'none')
    `, [reportId, title, description, report_type, JSON.stringify(filters), userId]);

    // Generate report data based on type and filters
    const reportData = await generateReportData(connection, report_type, filters, userId);

    // Update report with generated data
    await connection.execute(`
      UPDATE reports 
      SET report_data = ?, status = 'completed', generated_at = NOW()
      WHERE id = ?
    `, [JSON.stringify(reportData), reportId]);

    // Retrieve the complete report
    const [reports] = await connection.execute(`
      SELECT r.*, u.full_name as generated_by_name
      FROM reports r
      JOIN user_profiles u ON r.generated_by = u.id
      WHERE r.id = ?
    `, [reportId]);

    res.status(201).json({
      message: 'Report generated successfully',
      report: reports[0]
    });

  } catch (error) {
    console.error('Error generating report:', error);
    res.status(500).json({ error: 'Failed to generate report' });
  } finally {
    await connection.end();
  }
});

/**
 * GET /api/reports/:id
 * Get specific report details
 */
router.get('/:id', async (req, res) => {
  const connection = await getConnection();
  const userId = req.user?.id;
  const { id } = req.params;

  try {
    const [reports] = await connection.execute(`
      SELECT r.*, u.full_name as generated_by_name, u.email as generated_by_email
      FROM reports r
      JOIN user_profiles u ON r.generated_by = u.id
      WHERE r.id = ?
    `, [id]);

    if (reports.length === 0) {
      return res.status(404).json({ error: 'Report not found' });
    }

    const report = reports[0];

    // Check access permissions
    const hasAccess = await checkReportAccess(connection, userId, report);
    
    if (!hasAccess) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Log access
    await connection.execute(`
      INSERT INTO report_access_logs (id, report_id, user_id, action, accessed_at)
      VALUES (?, ?, ?, 'view', NOW())
    `, [uuidv4(), id, userId]);

    res.json(report);

  } catch (error) {
    console.error('Error fetching report:', error);
    res.status(500).json({ error: 'Failed to fetch report' });
  } finally {
    await connection.end();
  }
});

/**
 * POST /api/reports/:id/export
 * Export report as PDF or Excel
 */
router.post('/:id/export', async (req, res) => {
  const connection = await getConnection();
  const userId = req.user?.id;
  const { id } = req.params;
  const { format } = req.body; // 'pdf' or 'excel'

  try {
    // Validate format
    if (!['pdf', 'excel'].includes(format)) {
      return res.status(400).json({ error: 'Invalid export format. Use "pdf" or "excel"' });
    }

    // Check export permission
    const [permissions] = await connection.execute(`
      SELECT COUNT(*) as has_permission
      FROM user_roles ur
      JOIN role_permissions rp ON ur.role_id = rp.role_id
      JOIN permissions p ON rp.permission_id = p.id
      WHERE ur.user_id = ? AND p.name = ?
    `, [userId, `reports.export_${format}`]);

    if (permissions[0].has_permission === 0) {
      return res.status(403).json({ error: `Insufficient permissions to export as ${format}` });
    }

    // Get report
    const [reports] = await connection.execute(`
      SELECT * FROM reports WHERE id = ?
    `, [id]);

    if (reports.length === 0) {
      return res.status(404).json({ error: 'Report not found' });
    }

    const report = reports[0];

    // Check access
    const hasAccess = await checkReportAccess(connection, userId, report);
    if (!hasAccess) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Generate export file
    const exportResult = await exportReport(report, format);

    // Update report export tracking
    await connection.execute(`
      UPDATE reports 
      SET 
        export_count = export_count + 1,
        last_exported_at = NOW(),
        exported_as = CASE 
          WHEN exported_as = 'none' THEN ?
          WHEN exported_as != ? AND exported_as != 'both' THEN 'both'
          ELSE exported_as
        END,
        ${format}_file_path = ?
      WHERE id = ?
    `, [format, format, exportResult.filePath, id]);

    // Log export
    await connection.execute(`
      INSERT INTO report_access_logs (id, report_id, user_id, action, accessed_at)
      VALUES (?, ?, ?, ?, NOW())
    `, [uuidv4(), id, userId, `export_${format}`]);

    res.json({
      message: `Report exported successfully as ${format}`,
      download_url: exportResult.downloadUrl,
      file_path: exportResult.filePath
    });

  } catch (error) {
    console.error('Error exporting report:', error);
    res.status(500).json({ error: 'Failed to export report' });
  } finally {
    await connection.end();
  }
});

/**
 * DELETE /api/reports/:id
 * Delete a report
 */
router.delete('/:id', async (req, res) => {
  const connection = await getConnection();
  const userId = req.user?.id;
  const { id } = req.params;

  try {
    const [reports] = await connection.execute(`
      SELECT * FROM reports WHERE id = ?
    `, [id]);

    if (reports.length === 0) {
      return res.status(404).json({ error: 'Report not found' });
    }

    const report = reports[0];

    // Check if user can delete this report
    const canDelete = report.generated_by === userId;
    
    if (!canDelete) {
      // Check if user has delete_any permission
      const [permissions] = await connection.execute(`
        SELECT COUNT(*) as has_permission
        FROM user_roles ur
        JOIN role_permissions rp ON ur.role_id = rp.role_id
        JOIN permissions p ON rp.permission_id = p.id
        WHERE ur.user_id = ? AND p.name = 'reports.delete_any'
      `, [userId]);

      if (permissions[0].has_permission === 0) {
        return res.status(403).json({ error: 'Access denied' });
      }
    }

    // Delete report
    await connection.execute(`DELETE FROM reports WHERE id = ?`, [id]);

    res.json({ message: 'Report deleted successfully' });

  } catch (error) {
    console.error('Error deleting report:', error);
    res.status(500).json({ error: 'Failed to delete report' });
  } finally {
    await connection.end();
  }
});

/**
 * GET /api/reports/analytics/summary
 * Get report analytics summary
 */
router.get('/analytics/summary', async (req, res) => {
  const connection = await getConnection();
  const { date_from, date_to } = req.query;

  try {
    let query = `
      SELECT * FROM report_analytics_view
      WHERE 1=1
    `;
    const params = [];

    if (date_from) {
      query += ` AND report_date >= ?`;
      params.push(date_from);
    }

    if (date_to) {
      query += ` AND report_date <= ?`;
      params.push(date_to);
    }

    query += ` ORDER BY report_date DESC`;

    const [analytics] = await connection.execute(query, params);

    res.json(analytics);

  } catch (error) {
    console.error('Error fetching analytics:', error);
    res.status(500).json({ error: 'Failed to fetch analytics' });
  } finally {
    await connection.end();
  }
});

// Helper functions

function getRequiredPermission(reportType, filters) {
  // Determine required permission based on report scope
  if (filters.zone_ids && filters.zone_ids.length > 0) {
    return 'reports.generate_zone';
  } else if (filters.branch_ids && filters.branch_ids.length > 0) {
    return 'reports.generate_branch';
  } else if (filters.team_ids && filters.team_ids.length > 0) {
    return 'reports.generate_team';
  } else {
    return 'reports.generate_own';
  }
}

async function checkReportAccess(connection, userId, report) {
  // Check if user has access to this report
  if (report.generated_by === userId || report.is_public) {
    return true;
  }

  // Check if shared with user
  if (report.shared_with) {
    const sharedWith = JSON.parse(report.shared_with);
    if (sharedWith.includes(userId)) {
      return true;
    }
  }

  // Check if user has view_all permission
  const [permissions] = await connection.execute(`
    SELECT COUNT(*) as has_permission
    FROM user_roles ur
    JOIN role_permissions rp ON ur.role_id = rp.role_id
    JOIN permissions p ON rp.permission_id = p.id
    WHERE ur.user_id = ? AND p.name = 'reports.view_all'
  `, [userId]);

  return permissions[0].has_permission > 0;
}

async function generateReportData(connection, reportType, filters, userId) {
  let query = `
    SELECT 
      al.*,
      u.full_name as user_name,
      u.email as user_email,
      u.employee_code,
      t.name as team_name,
      b.name as branch_name,
      z.name as zone_name
    FROM activity_logs al
    JOIN user_profiles u ON al.user_id = u.id
    LEFT JOIN teams t ON al.team_id = t.id
    LEFT JOIN branches b ON al.branch_id = b.id
    LEFT JOIN zones z ON al.zone_id = z.id
    WHERE 1=1
  `;
  
  const params = [];

  // Apply filters
  if (filters.team_ids && filters.team_ids.length > 0) {
    query += ` AND al.team_id IN (${filters.team_ids.map(() => '?').join(',')})`;
    params.push(...filters.team_ids);
  }

  if (filters.branch_ids && filters.branch_ids.length > 0) {
    query += ` AND al.branch_id IN (${filters.branch_ids.map(() => '?').join(',')})`;
    params.push(...filters.branch_ids);
  }

  if (filters.zone_ids && filters.zone_ids.length > 0) {
    query += ` AND al.zone_id IN (${filters.zone_ids.map(() => '?').join(',')})`;
    params.push(...filters.zone_ids);
  }

  if (filters.advisor_ids && filters.advisor_ids.length > 0) {
    query += ` AND al.user_id IN (${filters.advisor_ids.map(() => '?').join(',')})`;
    params.push(...filters.advisor_ids);
  }

  if (filters.category) {
    query += ` AND al.category = ?`;
    params.push(filters.category);
  }

  if (filters.status) {
    query += ` AND al.status = ?`;
    params.push(filters.status);
  }

  // Date range filtering
  if (filters.date_from) {
    query += ` AND al.created_at >= ?`;
    params.push(filters.date_from);
  }

  if (filters.date_to) {
    query += ` AND al.created_at <= ?`;
    params.push(filters.date_to);
  }

  // Handle period type (daily, weekly, monthly, yearly)
  if (filters.period_type) {
    const dateCondition = getPeriodDateCondition(filters.period_type);
    if (dateCondition) {
      query += ` AND ${dateCondition}`;
    }
  }

  query += ` ORDER BY al.created_at DESC`;

  const [activities] = await connection.execute(query, params);

  // Generate aggregated statistics
  const stats = calculateReportStatistics(activities, reportType);

  return {
    activities,
    statistics: stats,
    filters: filters,
    generated_at: new Date().toISOString()
  };
}

function getPeriodDateCondition(periodType) {
  const now = new Date();
  
  switch (periodType) {
    case 'today':
      return `DATE(al.created_at) = CURDATE()`;
    case 'yesterday':
      return `DATE(al.created_at) = DATE_SUB(CURDATE(), INTERVAL 1 DAY)`;
    case 'this_week':
      return `YEARWEEK(al.created_at, 1) = YEARWEEK(CURDATE(), 1)`;
    case 'last_week':
      return `YEARWEEK(al.created_at, 1) = YEARWEEK(DATE_SUB(CURDATE(), INTERVAL 1 WEEK), 1)`;
    case 'this_month':
      return `YEAR(al.created_at) = YEAR(CURDATE()) AND MONTH(al.created_at) = MONTH(CURDATE())`;
    case 'last_month':
      return `YEAR(al.created_at) = YEAR(DATE_SUB(CURDATE(), INTERVAL 1 MONTH)) AND MONTH(al.created_at) = MONTH(DATE_SUB(CURDATE(), INTERVAL 1 MONTH))`;
    case 'this_year':
      return `YEAR(al.created_at) = YEAR(CURDATE())`;
    case 'last_year':
      return `YEAR(al.created_at) = YEAR(DATE_SUB(CURDATE(), INTERVAL 1 YEAR))`;
    default:
      return null;
  }
}

function calculateReportStatistics(activities, reportType) {
  const stats = {
    total_activities: activities.length,
    by_status: {},
    by_category: {},
    by_team: {},
    by_branch: {},
    by_zone: {},
    by_user: {},
    approved_count: 0,
    pending_count: 0,
    rejected_count: 0,
    draft_count: 0
  };

  activities.forEach(activity => {
    // Count by status
    stats.by_status[activity.status] = (stats.by_status[activity.status] || 0) + 1;
    
    // Count by category
    stats.by_category[activity.category] = (stats.by_category[activity.category] || 0) + 1;
    
    // Count by team
    if (activity.team_name) {
      stats.by_team[activity.team_name] = (stats.by_team[activity.team_name] || 0) + 1;
    }
    
    // Count by branch
    if (activity.branch_name) {
      stats.by_branch[activity.branch_name] = (stats.by_branch[activity.branch_name] || 0) + 1;
    }
    
    // Count by zone
    if (activity.zone_name) {
      stats.by_zone[activity.zone_name] = (stats.by_zone[activity.zone_name] || 0) + 1;
    }
    
    // Count by user
    if (activity.user_name) {
      if (!stats.by_user[activity.user_name]) {
        stats.by_user[activity.user_name] = {
          count: 0,
          email: activity.user_email,
          employee_code: activity.employee_code
        };
      }
      stats.by_user[activity.user_name].count++;
    }

    // Status counts
    switch (activity.status) {
      case 'approved':
        stats.approved_count++;
        break;
      case 'pending':
        stats.pending_count++;
        break;
      case 'rejected':
        stats.rejected_count++;
        break;
      case 'draft':
        stats.draft_count++;
        break;
    }
  });

  return stats;
}

async function exportReport(report, format) {
  // This is a placeholder for actual export functionality
  // In production, you would use libraries like:
  // - pdfkit or puppeteer for PDF generation
  // - exceljs or xlsx for Excel generation
  
  const fileName = `report_${report.id}_${Date.now()}.${format === 'pdf' ? 'pdf' : 'xlsx'}`;
  const filePath = `/exports/${fileName}`;
  
  // TODO: Implement actual file generation
  // For now, return mock data
  
  return {
    filePath: filePath,
    downloadUrl: `/api/reports/download/${fileName}`
  };
}

export default router;
