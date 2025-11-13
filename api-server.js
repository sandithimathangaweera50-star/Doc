import express from 'express';
import cors from 'cors';
import mysql from 'mysql2/promise';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import multer from 'multer';
import crypto from 'crypto';
import { config } from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

config();

// ES Module dirname fix
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const PORT = process.env.API_PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json({ limit: '4gb' }));

// Configure multer for file uploads (4GB limit)
const upload = multer({ 
  storage: multer.memoryStorage(),
  limits: { 
    fileSize: 4 * 1024 * 1024 * 1024 // 4GB
  }
});

// MySQL connection pool
const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'lolc',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// Helper function to execute queries
async function executeQuery(query, params = []) {
  try {
    const [rows] = await pool.execute(query, params);
    return rows;
  } catch (error) {
    console.error('Database query error:', error);
    throw error;
  }
}

// Helper function to execute single query
async function executeQuerySingle(query, params = []) {
  const results = await executeQuery(query, params);
  return results.length > 0 ? results[0] : null;
}

// Authentication middleware
const authenticateToken = async (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  try {
    const decoded = jwt.verify(token, process.env.VITE_JWT_SECRET || 'fallback-secret-key');
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(403).json({ error: 'Invalid token' });
  }
};

// Test endpoint
app.get('/api/test', (req, res) => {
  res.json({ message: 'API server is running!', timestamp: new Date() });
});

// Auth endpoints
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    console.log('Login attempt:', { email, password: password ? '***' : 'undefined' });

    // Get user
    const user = await executeQuerySingle(
      'SELECT * FROM user_profiles WHERE email = ?',
      [email]
    );

    console.log('User found:', !!user);
    if (!user) {
      console.log('No user found with email:', email);
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    console.log('User details:', { id: user.id, email: user.email, has_password: !!user.password_hash });
    console.log('Password hash from DB:', user.password_hash);
    console.log('Password hash length:', user.password_hash?.length);

    // Verify password
    const isValid = await bcrypt.compare(password, user.password_hash);
    console.log('Password validation result:', isValid);
    
    if (!isValid) {
      console.log('Password verification failed');
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Get user roles and permissions
    const roles = await executeQuery(`
      SELECT r.*, rl.level_number as role_level
      FROM roles r
      JOIN user_roles ur ON r.id = ur.role_id
      LEFT JOIN role_levels rl ON r.level_id = rl.id
      WHERE ur.user_id = ?
    `, [user.id]);

    const permissions = await executeQuery(`
      SELECT DISTINCT p.name
      FROM permissions p
      JOIN role_permissions rp ON p.id = rp.permission_id
      JOIN user_roles ur ON rp.role_id = ur.role_id
      WHERE ur.user_id = ?
    `, [user.id]);

    // Generate JWT token
    const token = jwt.sign(
      { userId: user.id, email: user.email },
      process.env.VITE_JWT_SECRET || 'fallback-secret-key',
      { expiresIn: '7d' }
    );

    res.json({
      success: true,
      data: {
        user: {
          id: user.id,
          email: user.email,
          full_name: user.full_name,
          status: user.status
        },
        roles,
        permissions: permissions.map(p => p.name),
        token
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Login failed' });
  }
});

// Content Categories endpoints
app.get('/api/content-categories', async (req, res) => {
  try {
    const categories = await executeQuery('SELECT * FROM content_categories ORDER BY name');
    res.json({ success: true, data: categories });
  } catch (error) {
    console.error('Error fetching content categories:', error);
    res.status(500).json({ error: 'Failed to fetch content categories' });
  }
});

app.post('/api/content-categories', async (req, res) => {
  try {
    console.log('POST /api/content-categories', req.body);
    const { name, description } = req.body;
    
    if (!name) {
      return res.status(400).json({
        success: false,
        error: 'Name is required'
      });
    }
    
    const result = await executeQuery(
      'INSERT INTO content_categories (id, name, description) VALUES (UUID(), ?, ?)',
      [name, description || null]
    );
    console.log('Content category creation result:', result);
    res.json({ success: true, data: { id: result.insertId, name, description } });
  } catch (error) {
    console.error('Error creating content category:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to create content category: ' + error.message 
    });
  }
});

// Update content category
app.put('/api/content-categories/:id', async (req, res) => {
  try {
    console.log(`PUT /api/content-categories/${req.params.id}`, req.body);
    const { name, description } = req.body;
    const { id } = req.params;
    
    if (!name) {
      return res.status(400).json({
        success: false,
        error: 'Name is required'
      });
    }
    
    await executeQuery(
      'UPDATE content_categories SET name = ?, description = ?, updated_at = NOW() WHERE id = ?',
      [name, description || null, id]
    );
    
    // Return the updated category
    const [category] = await executeQuery(
      'SELECT * FROM content_categories WHERE id = ?',
      [id]
    );
    
    if (!category) {
      return res.status(404).json({
        success: false,
        error: 'Category not found'
      });
    }
    
    console.log('Content category update result:', category);
    res.json({ success: true, data: category });
  } catch (error) {
    console.error('Error updating content category:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to update content category: ' + error.message 
    });
  }
});

// Delete content category
app.delete('/api/content-categories/:id', async (req, res) => {
  try {
    console.log(`DELETE /api/content-categories/${req.params.id}`);
    const { id } = req.params;
    
    const result = await executeQuery(
      'DELETE FROM content_categories WHERE id = ?',
      [id]
    );
    
    console.log('Content category deletion result:', result);
    res.json({ success: true, data: { deletedId: id } });
  } catch (error) {
    console.error('Error deleting content category:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to delete content category: ' + error.message 
    });
  }
});

// Get content types (ENUM values from content_items table)
app.get('/api/content-types', async (req, res) => {
  try {
    console.log('GET /api/content-types - request received');
    // Get ENUM values from the content_items table
    const [results] = await pool.execute(`
      SELECT COLUMN_TYPE 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'content_items' AND COLUMN_NAME = 'type'
    `, [process.env.DB_NAME]);
    
    if (results.length > 0) {
      const enumString = results[0].COLUMN_TYPE;
      // Extract enum values: enum('document','video','article','report','image','link')
      const enumValues = enumString
        .replace(/enum\(|\)/g, '')
        .split(',')
        .map(val => val.replace(/'/g, '').trim());
      
      const contentTypes = enumValues.map(type => ({
        id: type,
        name: type.charAt(0).toUpperCase() + type.slice(1),
        value: type
      }));
      
      console.log('Content types:', contentTypes);
      res.json({ success: true, data: contentTypes });
    } else {
      res.json({ success: true, data: [] });
    }
  } catch (error) {
    console.error('Error fetching content types:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to fetch content types: ' + error.message 
    });
  }
});

// Users endpoints
app.get('/api/users', async (req, res) => {
  try {
    const users = await executeQuery(`
      SELECT u.*, GROUP_CONCAT(r.name) as roles 
      FROM user_profiles u
      LEFT JOIN user_roles ur ON u.id = ur.user_id
      LEFT JOIN roles r ON ur.role_id = r.id
      GROUP BY u.id
      ORDER BY u.full_name
    `);
    res.json({ success: true, data: users });
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

app.post('/api/users', async (req, res) => {
  try {
    const { email, password, full_name, employee_code, roles = [] } = req.body;
    const hashedPassword = await bcrypt.hash(password, 10);
    
    // Generate UUID for the user
    const userId = crypto.randomUUID();
    
    // Insert user
    await executeQuery(
      'INSERT INTO user_profiles (id, email, password_hash, full_name, employee_code, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, NOW(), NOW())',
      [userId, email, hashedPassword, full_name, employee_code || null, 'active']
    );
    
    // Assign roles if provided
    if (roles.length > 0) {
      for (const roleId of roles) {
        await executeQuery(
          'INSERT INTO user_roles (id, user_id, role_id, created_at) VALUES (UUID(), ?, ?, NOW())',
          [userId, roleId]
        );
      }
    }
    
    res.json({ success: true, data: { id: userId } });
  } catch (error) {
    console.error('Error creating user:', error);
    res.status(500).json({ error: 'Failed to create user: ' + error.message });
  }
});

// Update user
app.put('/api/users/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { email, password, full_name, employee_code, status, roles = [] } = req.body;
    
    // Build update query dynamically
    const updateFields = [];
    const params = [];
    
    if (email !== undefined) {
      updateFields.push('email = ?');
      params.push(email);
    }
    if (password !== undefined && password.trim() !== '') {
      const hashedPassword = await bcrypt.hash(password, 10);
      updateFields.push('password_hash = ?');
      params.push(hashedPassword);
    }
    if (full_name !== undefined) {
      updateFields.push('full_name = ?');
      params.push(full_name);
    }
    if (employee_code !== undefined) {
      updateFields.push('employee_code = ?');
      params.push(employee_code);
    }
    if (status !== undefined) {
      updateFields.push('status = ?');
      params.push(status);
    }
    
    updateFields.push('updated_at = NOW()');
    params.push(id);
    
    // Update user profile
    await executeQuery(
      `UPDATE user_profiles SET ${updateFields.join(', ')} WHERE id = ?`,
      params
    );
    
    // Update roles if provided
    if (roles !== undefined) {
      // Remove existing roles
      await executeQuery('DELETE FROM user_roles WHERE user_id = ?', [id]);
      
      // Add new roles
      for (const roleId of roles) {
        await executeQuery(
          'INSERT INTO user_roles (id, user_id, role_id, created_at) VALUES (UUID(), ?, ?, NOW())',
          [id, roleId]
        );
      }
    }
    
    res.json({ success: true, data: { id } });
  } catch (error) {
    console.error('Error updating user:', error);
    res.status(500).json({ error: 'Failed to update user: ' + error.message });
  }
});

// Delete user
app.delete('/api/users/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    // Remove user roles first (foreign key constraint)
    await executeQuery('DELETE FROM user_roles WHERE user_id = ?', [id]);
    
    // Remove user profile
    await executeQuery('DELETE FROM user_profiles WHERE id = ?', [id]);
    
    res.json({ success: true, message: 'User deleted successfully' });
  } catch (error) {
    console.error('Error deleting user:', error);
    res.status(500).json({ error: 'Failed to delete user: ' + error.message });
  }
});

// Get user details with roles and permissions
app.get('/api/users/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    // Get user with roles
    const user = await executeQuerySingle(`
      SELECT u.*, 
             GROUP_CONCAT(DISTINCT r.id) as role_ids,
             GROUP_CONCAT(DISTINCT r.name) as role_names,
             GROUP_CONCAT(DISTINCT rl.level_number) as role_levels
      FROM user_profiles u
      LEFT JOIN user_roles ur ON u.id = ur.user_id
      LEFT JOIN roles r ON ur.role_id = r.id
      LEFT JOIN role_levels rl ON r.level_id = rl.id
      WHERE u.id = ?
      GROUP BY u.id
    `, [id]);
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    // Format roles data
    user.roles = [];
    if (user.role_ids) {
      const roleIds = user.role_ids.split(',');
      const roleNames = user.role_names.split(',');
      const roleLevels = user.role_levels.split(',');
      
      for (let i = 0; i < roleIds.length; i++) {
        user.roles.push({
          id: roleIds[i],
          name: roleNames[i],
          level: parseInt(roleLevels[i]) || 0
        });
      }
    }
    
    delete user.role_ids;
    delete user.role_names;
    delete user.role_levels;
    
    res.json({ success: true, data: user });
  } catch (error) {
    console.error('Error fetching user:', error);
    res.status(500).json({ error: 'Failed to fetch user: ' + error.message });
  }
});

// Role Levels endpoints
app.get('/api/role-levels', async (req, res) => {
  try {
    console.log('GET /api/role-levels - request received');
    const levels = await executeQuery(`
      SELECT 
        rl.*,
        COUNT(DISTINCT r.id) as role_count
      FROM role_levels rl
      LEFT JOIN roles r ON rl.id = r.level_id
      GROUP BY rl.id, rl.level_number, rl.name, rl.description, rl.created_at, rl.updated_at
      ORDER BY rl.level_number
    `);
    console.log('Role levels query result:', levels);
    res.json({ success: true, data: levels });
  } catch (error) {
    console.error('Error fetching role levels:', error);
    res.status(500).json({ error: 'Failed to fetch role levels' });
  }
});

app.post('/api/role-levels', async (req, res) => {
  try {
    console.log('POST /api/role-levels - request received');
    console.log('Request body:', req.body);
    
    const { level_number, name, description } = req.body;
    
    // Validate required fields
    if (level_number === undefined || level_number === null) {
      return res.status(400).json({ error: 'level_number is required' });
    }
    if (!name || name.trim() === '') {
      return res.status(400).json({ error: 'name is required' });
    }
    
    // Convert undefined to null for database
    const params = [
      level_number,
      name.trim(),
      description || null
    ];
    
    console.log('Query params:', params);
    
    const result = await executeQuery(
      'INSERT INTO role_levels (id, level_number, name, description) VALUES (UUID(), ?, ?, ?)',
      params
    );
    
    console.log('Insert result:', result);
    res.json({ success: true, data: { id: result.insertId } });
  } catch (error) {
    console.error('Error creating role level:', error);
    res.status(500).json({ error: 'Failed to create role level', details: error.message });
  }
});

// Roles endpoints
app.get('/api/roles', async (req, res) => {
  try {
    console.log('GET /api/roles - request received');
    const roles = await executeQuery(`
      SELECT 
        r.*,
        rl.name as level_name, 
        rl.level_number as role_level,
        COUNT(DISTINCT rp.permission_id) as permission_count,
        COUNT(DISTINCT ur.user_id) as user_count
      FROM roles r
      LEFT JOIN role_levels rl ON r.level_id = rl.id
      LEFT JOIN role_permissions rp ON r.id = rp.role_id
      LEFT JOIN user_roles ur ON r.id = ur.role_id
      GROUP BY r.id, r.name, r.description, r.level_id, r.is_system_role, r.created_at, r.updated_at, rl.name, rl.level_number
      ORDER BY rl.level_number DESC, r.name
    `);
    console.log('Roles query result:', roles);
    res.json({ success: true, data: roles });
  } catch (error) {
    console.error('Error fetching roles:', error);
    res.status(500).json({ error: 'Failed to fetch roles' });
  }
});

// Get permissions for a specific role
app.get('/api/roles/:roleId/permissions', async (req, res) => {
  try {
    console.log(`GET /api/roles/${req.params.roleId}/permissions`);
    const permissions = await executeQuery(`
      SELECT p.* 
      FROM permissions p
      JOIN role_permissions rp ON p.id = rp.permission_id
      WHERE rp.role_id = ?
      ORDER BY p.category, p.name
    `, [req.params.roleId]);
    console.log('Role permissions:', permissions);
    res.json({ success: true, data: permissions });
  } catch (error) {
    console.error('Error getting role permissions:', error);
    res.status(500).json({ error: 'Failed to get role permissions' });
  }
});

app.post('/api/roles', async (req, res) => {
  try {
    const { name, description, level_id } = req.body;
    const result = await executeQuery(
      'INSERT INTO roles (id, name, description, level_id) VALUES (UUID(), ?, ?, ?)',
      [name, description, level_id]
    );
    res.json({ success: true, data: { id: result.insertId } });
  } catch (error) {
    console.error('Error creating role:', error);
    res.status(500).json({ error: 'Failed to create role' });
  }
});

// Permissions endpoints
app.get('/api/permissions', async (req, res) => {
  try {
    const permissions = await executeQuery('SELECT * FROM permissions ORDER BY category, name');
    res.json({ success: true, data: permissions });
  } catch (error) {
    console.error('Error fetching permissions:', error);
    res.status(500).json({ error: 'Failed to fetch permissions' });
  }
});

// Get user permissions
app.get('/api/users/:userId/permissions', async (req, res) => {
  try {
    const { userId } = req.params;
    console.log(`GET /api/users/${userId}/permissions`);
    
    const permissions = await executeQuery(`
      SELECT DISTINCT p.id, p.name, p.description, p.category
      FROM permissions p
      JOIN role_permissions rp ON p.id = rp.permission_id
      JOIN user_roles ur ON rp.role_id = ur.role_id
      WHERE ur.user_id = ?
      ORDER BY p.category, p.name
    `, [userId]);
    
    console.log('User permissions:', permissions);
    res.json({ success: true, data: permissions });
  } catch (error) {
    console.error('Error getting user permissions:', error);
    res.status(500).json({ error: 'Failed to get user permissions' });
  }
});

// Content Items endpoints
app.get('/api/content', async (req, res) => {
  try {
    const content = await executeQuery(`
      SELECT c.id, c.title, c.description, c.type, c.content_text, c.content_url,
             c.file_name, c.file_type, c.file_size, c.required_level, c.featured, c.status,
             c.tags, c.estimated_read_time, c.created_at, c.updated_at,
             cc.name as category_name, u.full_name as created_by_name,
             CASE WHEN c.file_data IS NOT NULL THEN 1 ELSE 0 END as has_file
      FROM content_items c
      LEFT JOIN content_categories cc ON c.category_id = cc.id
      LEFT JOIN user_profiles u ON c.created_by = u.id
      ORDER BY c.created_at DESC
    `);
    res.json({ success: true, data: content });
  } catch (error) {
    console.error('Error fetching content:', error);
    res.status(500).json({ error: 'Failed to fetch content' });
  }
});

app.post('/api/content', upload.single('file'), async (req, res) => {
  try {
    const { title, description, category_id, type, content_text, content_url, required_level, featured, status, tags, estimated_read_time } = req.body;
    const file = req.file;

    // Generate UUID for the content item
    const contentId = crypto.randomUUID();

    let query, params;

    if (file) {
      // File upload - store in BLOB
      query = `
        INSERT INTO content_items
        (id, title, description, category_id, type, content_text, content_url,
         required_level, featured, status, tags, estimated_read_time,
         file_data, file_name, file_type, file_size, mime_type,
         created_by, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())
      `;
      params = [
        contentId, title, description, category_id, type || 'other',
        content_text || '', content_url || '',
        parseInt(required_level) || 1, featured === '1', status || 'published', tags || '[]', estimated_read_time ? parseInt(estimated_read_time) : null,
        file.buffer, file.originalname, file.mimetype, file.size, file.mimetype,
        req.user?.userId || '550e8400-e29b-41d4-a716-446655440000'
      ];
    } else {
      // Regular content without file
      query = `
        INSERT INTO content_items
        (id, title, description, category_id, type, content_text, content_url,
         required_level, featured, status, tags, estimated_read_time,
         created_by, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())
      `;
      params = [
        contentId, title, description, category_id, type || 'document',
        content_text || '', content_url || '',
        parseInt(required_level) || 1, featured === '1', status || 'published', tags || '[]', estimated_read_time ? parseInt(estimated_read_time) : null,
        req.user?.userId || '550e8400-e29b-41d4-a716-446655440000'
      ];
    }

    await executeQuery(query, params);

    res.json({
      success: true,
      data: {
        id: contentId,
        hasFile: !!file,
        fileSize: file?.size || 0,
        fileName: file?.originalname || null
      }
    });
  } catch (error) {
    console.error('Error creating content:', error);
    res.status(500).json({ error: 'Failed to create content: ' + error.message });
  }
});

// File download endpoint
app.get('/api/content/:id/download', async (req, res) => {
  try {
    const { id } = req.params;
    
    const content = await executeQuerySingle(`
      SELECT file_data, file_name, file_type, file_size 
      FROM content_items 
      WHERE id = ? AND file_data IS NOT NULL
    `, [id]);
    
    if (!content) {
      return res.status(404).json({ error: 'File not found' });
    }
    
    // Set appropriate headers for file download
    res.setHeader('Content-Type', content.file_type || 'application/octet-stream');
    res.setHeader('Content-Disposition', `attachment; filename="${content.file_name}"`);
    res.setHeader('Content-Length', content.file_size || content.file_data.length);
    
    // Send the file data
    res.send(content.file_data);
    
  } catch (error) {
    console.error('Error downloading file:', error);
    res.status(500).json({ error: 'Failed to download file' });
  }
});

// Health check
app.get('/api/health', async (req, res) => {
  try {
    await pool.execute('SELECT 1');
    res.json({ status: 'healthy', database: 'connected' });
  } catch (error) {
    res.status(500).json({ status: 'unhealthy', database: 'disconnected', error: error.message });
  }
});

// Import and mount report routes
import reportRoutes from './api-reports.js';
app.use('/api/reports', authenticateToken, reportRoutes);

// Start server
app.listen(PORT, () => {
  console.log(`🚀 API Server running on http://localhost:${PORT}`);
  console.log(`📊 Health check: http://localhost:${PORT}/api/health`);
  console.log(`📈 Reports API: http://localhost:${PORT}/api/reports`);
});

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('Shutting down server...');
  await pool.end();
  process.exit(0);
});