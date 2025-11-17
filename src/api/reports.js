// Reports API Module
// Comprehensive reporting system with role-based access and export capabilities

import { db } from '../config/database.js';
import { checkPermissions } from '../middleware/permissions.js';
import PDFDocument from 'pdfkit';
import ExcelJS from 'exceljs';
import fs from 'fs';
import path from 'path';

// Get user's report permissions and scope
export async function getUserReportPermissions(userId) {
  try {
    const [permissions] = await db.execute(`
      SELECT rp.*, up.organizational_level, up.zone_id, up.branch_id, up.team_id
      FROM report_permissions rp
      JOIN user_profiles up ON rp.user_id = up.id
      WHERE rp.user_id = ?
    `, [userId]);

    if (permissions.length === 0) {
      // Default permissions based on organizational level
      const [userInfo] = await db.execute(`
        SELECT organizational_level, zone_id, branch_id, team_id
        FROM user_profiles WHERE id = ?
      `, [userId]);

      if (userInfo.length > 0) {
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

        return {
          report_scope: scope,
          can_view_activities: true,
          can_view_performance: ['general_manager', 'zonal_manager', 'regional_manager', 'branch_manager'].includes(user.organizational_level),
          can_view_financial: user.organizational_level === 'general_manager',
          can_export: true,
          can_schedule: ['general_manager', 'zonal_manager'].includes(user.organizational_level),
          ...user
        };
      }
    }

    return permissions[0];
  } catch (error) {
    console.error('Error getting user report permissions:', error);
    throw error;
  }
}

// Build WHERE clause based on user permissions and filters
function buildReportWhereClause(userPermissions, filters = {}) {
  let whereConditions = ["al.status != 'rejected'"];
  let params = [];

  // Apply scope-based filtering
  switch (userPermissions.report_scope) {
    case 'own':
      whereConditions.push('al.user_id = ?');
      params.push(userPermissions.user_id);
      break;
    case 'team':
      if (userPermissions.team_id) {
        whereConditions.push('al.team_id = ?');
        params.push(userPermissions.team_id);
      }
      break;
    case 'branch':
      if (userPermissions.branch_id) {
        whereConditions.push('al.branch_id = ?');
        params.push(userPermissions.branch_id);
      }
      break;
    case 'region':
      if (userPermissions.region_id) {
        whereConditions.push('al.region_id = ?');
        params.push(userPermissions.region_id);
      }
      break;
    case 'zone':
      if (userPermissions.zone_id) {
        whereConditions.push('al.zone_id = ?');
        params.push(userPermissions.zone_id);
      }
      break;
    case 'all':
      // No additional filtering
      break;
  }

  // Apply date range filters
  if (filters.startDate) {
    whereConditions.push('DATE(al.created_at) >= ?');
    params.push(filters.startDate);
  }
  if (filters.endDate) {
    whereConditions.push('DATE(al.created_at) <= ?');
    params.push(filters.endDate);
  }

  // Apply additional filters
  if (filters.zoneId) {
    whereConditions.push('al.zone_id = ?');
    params.push(filters.zoneId);
  }
  if (filters.branchId) {
    whereConditions.push('al.branch_id = ?');
    params.push(filters.branchId);
  }
  if (filters.teamId) {
    whereConditions.push('al.team_id = ?');
    params.push(filters.teamId);
  }
  if (filters.userId) {
    whereConditions.push('al.user_id = ?');
    params.push(filters.userId);
  }
  if (filters.status) {
    whereConditions.push('al.status = ?');
    params.push(filters.status);
  }
  if (filters.category) {
    whereConditions.push('al.category = ?');
    params.push(filters.category);
  }

  return {
    whereClause: whereConditions.length > 0 ? 'WHERE ' + whereConditions.join(' AND ') : '',
    params
  };
}

// Get activity summary report
export async function getActivitySummaryReport(req, res) {
  try {
    const userId = req.user.id;
    const filters = req.query;
    
    const userPermissions = await getUserReportPermissions(userId);
    const { whereClause, params } = buildReportWhereClause(userPermissions, filters);

    // Get summary statistics
    const summaryQuery = `
      SELECT 
        COUNT(*) as total_activities,
        COUNT(CASE WHEN al.status = 'approved' THEN 1 END) as approved_count,
        COUNT(CASE WHEN al.status = 'pending' THEN 1 END) as pending_count,
        COUNT(CASE WHEN al.status = 'draft' THEN 1 END) as draft_count,
        COUNT(DISTINCT al.user_id) as unique_users,
        COUNT(DISTINCT al.team_id) as unique_teams,
        COUNT(DISTINCT al.branch_id) as unique_branches,
        COUNT(DISTINCT al.zone_id) as unique_zones
      FROM report_activity_summary al
      ${whereClause}
    `;

    const [summaryResults] = await db.execute(summaryQuery, params);

    // Get detailed breakdown
    let groupBy = filters.groupBy || 'zone';
    let groupByColumn, groupByName;
    
    switch (groupBy) {
      case 'zone':
        groupByColumn = 'al.zone_id';
        groupByName = 'al.zone_name';
        break;
      case 'branch':
        groupByColumn = 'al.branch_id';
        groupByName = 'al.branch_name';
        break;
      case 'team':
        groupByColumn = 'al.team_id';
        groupByName = 'al.team_name';
        break;
      case 'user':
        groupByColumn = 'al.created_by';
        groupByName = 'al.creator_name';
        break;
      case 'category':
        groupByColumn = 'al.category';
        groupByName = 'al.category_name';
        break;
      default:
        groupByColumn = 'al.zone_id';
        groupByName = 'al.zone_name';
    }

    const detailQuery = `
      SELECT 
        ${groupByColumn} as group_id,
        ${groupByName} as group_name,
        COUNT(*) as total_activities,
        COUNT(CASE WHEN al.status = 'approved' THEN 1 END) as approved_count,
        COUNT(CASE WHEN al.status = 'pending' THEN 1 END) as pending_count,
        COUNT(CASE WHEN al.status = 'draft' THEN 1 END) as draft_count,
        COUNT(DISTINCT al.created_by) as unique_users
      FROM report_activity_summary al
      ${whereClause}
      GROUP BY ${groupByColumn}, ${groupByName}
      ORDER BY total_activities DESC
    `;

    const [detailResults] = await db.execute(detailQuery, params);

    // Get recent activities
    const recentQuery = `
      SELECT 
        al.id, al.title, al.status, al.created_at,
        al.creator_name, al.zone_name, al.branch_name, al.team_name
      FROM report_activity_summary al
      ${whereClause}
      ORDER BY al.created_at DESC
      LIMIT 10
    `;

    const [recentActivities] = await db.execute(recentQuery, params);

    res.json({
      success: true,
      data: {
        summary: summaryResults[0],
        breakdown: detailResults,
        recentActivities,
        filters: {
          ...filters,
          scope: userPermissions.report_scope
        },
        permissions: {
          canViewPerformance: userPermissions.can_view_performance,
          canViewFinancial: userPermissions.can_view_financial,
          canExport: userPermissions.can_export,
          canSchedule: userPermissions.can_schedule
        }
      }
    });

  } catch (error) {
    console.error('Error generating activity summary report:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate activity summary report',
      error: error.message
    });
  }
}

// Get performance report
export async function getPerformanceReport(req, res) {
  try {
    const userId = req.user.id;
    const filters = req.query;
    
    const userPermissions = await getUserReportPermissions(userId);
    
    if (!userPermissions.can_view_performance) {
      return res.status(403).json({
        success: false,
        message: 'Insufficient permissions to view performance reports'
      });
    }

    const { whereClause, params } = buildReportWhereClause(userPermissions, filters);

    // Performance metrics by user
    const performanceQuery = `
      SELECT 
        al.created_by as user_id,
        al.creator_name,
        al.organizational_level,
        al.team_name,
        al.branch_name,
        al.zone_name,
        COUNT(*) as total_activities,
        COUNT(CASE WHEN al.status = 'approved' THEN 1 END) as approved_count,
        COUNT(CASE WHEN al.status = 'pending' THEN 1 END) as pending_count,
        ROUND(COUNT(CASE WHEN al.status = 'approved' THEN 1 END) * 100.0 / COUNT(*), 2) as approval_rate,
        AVG(CASE 
          WHEN al.status = 'approved' AND al.created_at IS NOT NULL 
          THEN DATEDIFF(NOW(), al.created_at) 
        END) as avg_completion_days
      FROM report_activity_summary al
      ${whereClause}
      GROUP BY al.created_by, al.creator_name, al.organizational_level, 
               al.team_name, al.branch_name, al.zone_name
      HAVING total_activities > 0
      ORDER BY approval_rate DESC, total_activities DESC
    `;

    const [performanceResults] = await db.execute(performanceQuery, params);

    // Team performance summary
    const teamPerformanceQuery = `
      SELECT 
        al.team_id,
        al.team_name,
        al.branch_name,
        al.zone_name,
        COUNT(*) as total_activities,
        COUNT(DISTINCT al.created_by) as team_members,
        COUNT(CASE WHEN al.status = 'approved' THEN 1 END) as approved_count,
        ROUND(COUNT(CASE WHEN al.status = 'approved' THEN 1 END) * 100.0 / COUNT(*), 2) as team_approval_rate
      FROM report_activity_summary al
      ${whereClause} AND al.team_id IS NOT NULL
      GROUP BY al.team_id, al.team_name, al.branch_name, al.zone_name
      ORDER BY team_approval_rate DESC, total_activities DESC
    `;

    const [teamResults] = await db.execute(teamPerformanceQuery, params);

    res.json({
      success: true,
      data: {
        individualPerformance: performanceResults,
        teamPerformance: teamResults,
        filters: {
          ...filters,
          scope: userPermissions.report_scope
        }
      }
    });

  } catch (error) {
    console.error('Error generating performance report:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate performance report',
      error: error.message
    });
  }
}

// Get available report templates
export async function getReportTemplates(req, res) {
  try {
    const userId = req.user.id;
    const userPermissions = await getUserReportPermissions(userId);

    const [templates] = await db.execute(`
      SELECT id, name, description, report_type, parameters
      FROM reports 
      WHERE is_template = TRUE 
      ORDER BY name
    `);

    res.json({
      success: true,
      data: templates,
      permissions: {
        canCreateReports: userPermissions.can_export,
        canScheduleReports: userPermissions.can_schedule,
        reportScope: userPermissions.report_scope
      }
    });

  } catch (error) {
    console.error('Error fetching report templates:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch report templates',
      error: error.message
    });
  }
}

// Export report as PDF
export async function exportReportPDF(req, res) {
  try {
    const userId = req.user.id;
    const { reportType, filters = {}, title = 'Activity Report' } = req.body;
    
    const userPermissions = await getUserReportPermissions(userId);
    
    if (!userPermissions.can_export) {
      return res.status(403).json({
        success: false,
        message: 'Insufficient permissions to export reports'
      });
    }

    // Get report data based on type
    let reportData;
    if (reportType === 'activity_summary') {
      // Simulate getting data (in real implementation, call the actual report function)
      const { whereClause, params } = buildReportWhereClause(userPermissions, filters);
      
      const [data] = await db.execute(`
        SELECT 
          al.title, al.status, al.created_at, al.creator_name,
          al.zone_name, al.branch_name, al.team_name, al.category_name
        FROM report_activity_summary al
        ${whereClause}
        ORDER BY al.created_at DESC
        LIMIT 100
      `, params);
      
      reportData = data;
    }

    // Create PDF
    const doc = new PDFDocument();
    const fileName = `${reportType}_${Date.now()}.pdf`;
    const filePath = path.join(process.cwd(), 'exports', fileName);

    // Ensure exports directory exists
    const exportsDir = path.dirname(filePath);
    if (!fs.existsSync(exportsDir)) {
      fs.mkdirSync(exportsDir, { recursive: true });
    }

    doc.pipe(fs.createWriteStream(filePath));

    // Add content to PDF
    doc.fontSize(20).text(title, 100, 100);
    doc.fontSize(12).text(`Generated on: ${new Date().toLocaleString()}`, 100, 130);
    doc.fontSize(12).text(`Report Type: ${reportType}`, 100, 150);
    
    if (filters.startDate || filters.endDate) {
      doc.text(`Date Range: ${filters.startDate || 'All'} to ${filters.endDate || 'All'}`, 100, 170);
    }

    // Add table headers
    let yPosition = 220;
    doc.fontSize(10);
    doc.text('Title', 50, yPosition);
    doc.text('Status', 200, yPosition);
    doc.text('Created By', 280, yPosition);
    doc.text('Zone', 380, yPosition);
    doc.text('Date', 450, yPosition);

    // Add data rows
    yPosition += 20;
    reportData.forEach((row, index) => {
      if (yPosition > 700) {
        doc.addPage();
        yPosition = 50;
      }
      
      doc.text(row.title?.substring(0, 25) || '', 50, yPosition);
      doc.text(row.status || '', 200, yPosition);
      doc.text(row.creator_name?.substring(0, 15) || '', 280, yPosition);
      doc.text(row.zone_name?.substring(0, 12) || '', 380, yPosition);
      doc.text(new Date(row.created_at).toLocaleDateString(), 450, yPosition);
      
      yPosition += 15;
    });

    doc.end();

    // Save export record
    const exportId = `exp_${Date.now()}`;
    await db.execute(`
      INSERT INTO report_exports 
      (id, export_type, file_name, file_path, exported_by, export_status, parameters)
      VALUES (?, 'pdf', ?, ?, ?, 'completed', ?)
    `, [exportId, fileName, filePath, userId, JSON.stringify({ reportType, filters })]);

    res.json({
      success: true,
      data: {
        exportId,
        fileName,
        downloadUrl: `/api/reports/download/${exportId}`,
        message: 'PDF export completed successfully'
      }
    });

  } catch (error) {
    console.error('Error exporting PDF report:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to export PDF report',
      error: error.message
    });
  }
}

// Export report as Excel
export async function exportReportExcel(req, res) {
  try {
    const userId = req.user.id;
    const { reportType, filters = {}, title = 'Activity Report' } = req.body;
    
    const userPermissions = await getUserReportPermissions(userId);
    
    if (!userPermissions.can_export) {
      return res.status(403).json({
        success: false,
        message: 'Insufficient permissions to export reports'
      });
    }

    // Get report data
    const { whereClause, params } = buildReportWhereClause(userPermissions, filters);
    
    const [reportData] = await db.execute(`
      SELECT 
        al.title, al.description, al.status, al.created_at, al.updated_at,
        al.creator_name, al.organizational_level, al.zone_name, 
        al.branch_name, al.team_name, al.category_name
      FROM report_activity_summary al
      ${whereClause}
      ORDER BY al.created_at DESC
    `, params);

    // Create Excel workbook
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Activity Report');

    // Add headers
    worksheet.columns = [
      { header: 'Title', key: 'title', width: 30 },
      { header: 'Description', key: 'description', width: 40 },
      { header: 'Status', key: 'status', width: 15 },
      { header: 'Created By', key: 'creator_name', width: 20 },
      { header: 'Level', key: 'organizational_level', width: 15 },
      { header: 'Team', key: 'team_name', width: 20 },
      { header: 'Branch', key: 'branch_name', width: 20 },
      { header: 'Zone', key: 'zone_name', width: 20 },
      { header: 'Category', key: 'category_name', width: 15 },
      { header: 'Created Date', key: 'created_at', width: 15 },
      { header: 'Updated Date', key: 'updated_at', width: 15 }
    ];

    // Style headers
    worksheet.getRow(1).font = { bold: true };
    worksheet.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFE0E0E0' }
    };

    // Add data
    reportData.forEach(row => {
      worksheet.addRow({
        ...row,
        created_at: new Date(row.created_at).toLocaleDateString(),
        updated_at: row.updated_at ? new Date(row.updated_at).toLocaleDateString() : ''
      });
    });

    // Save file
    const fileName = `${reportType}_${Date.now()}.xlsx`;
    const filePath = path.join(process.cwd(), 'exports', fileName);

    // Ensure exports directory exists
    const exportsDir = path.dirname(filePath);
    if (!fs.existsSync(exportsDir)) {
      fs.mkdirSync(exportsDir, { recursive: true });
    }

    await workbook.xlsx.writeFile(filePath);

    // Save export record
    const exportId = `exp_${Date.now()}`;
    await db.execute(`
      INSERT INTO report_exports 
      (id, export_type, file_name, file_path, exported_by, export_status, parameters)
      VALUES (?, 'excel', ?, ?, ?, 'completed', ?)
    `, [exportId, fileName, filePath, userId, JSON.stringify({ reportType, filters })]);

    res.json({
      success: true,
      data: {
        exportId,
        fileName,
        downloadUrl: `/api/reports/download/${exportId}`,
        message: 'Excel export completed successfully'
      }
    });

  } catch (error) {
    console.error('Error exporting Excel report:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to export Excel report',
      error: error.message
    });
  }
}

// Download exported file
export async function downloadExport(req, res) {
  try {
    const { exportId } = req.params;
    const userId = req.user.id;

    const [exports] = await db.execute(`
      SELECT * FROM report_exports 
      WHERE id = ? AND exported_by = ?
    `, [exportId, userId]);

    if (exports.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Export not found or access denied'
      });
    }

    const exportRecord = exports[0];
    
    if (!fs.existsSync(exportRecord.file_path)) {
      return res.status(404).json({
        success: false,
        message: 'Export file not found on server'
      });
    }

    res.download(exportRecord.file_path, exportRecord.file_name);

  } catch (error) {
    console.error('Error downloading export:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to download export',
      error: error.message
    });
  }
}

// Get export history
export async function getExportHistory(req, res) {
  try {
    const userId = req.user.id;
    const { page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;

    const [exports] = await db.execute(`
      SELECT re.*, up.full_name as exported_by_name
      FROM report_exports re
      JOIN user_profiles up ON re.exported_by = up.id
      WHERE re.exported_by = ?
      ORDER BY re.created_at DESC
      LIMIT ? OFFSET ?
    `, [userId, parseInt(limit), parseInt(offset)]);

    const [countResult] = await db.execute(`
      SELECT COUNT(*) as total FROM report_exports WHERE exported_by = ?
    `, [userId]);

    res.json({
      success: true,
      data: {
        exports,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total: countResult[0].total,
          totalPages: Math.ceil(countResult[0].total / limit)
        }
      }
    });

  } catch (error) {
    console.error('Error fetching export history:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch export history',
      error: error.message
    });
  }
}
