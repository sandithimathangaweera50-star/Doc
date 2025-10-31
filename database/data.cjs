const mysql = require('mysql2/promise');
require('dotenv').config();

async function insertInitialData() {
  let connection;

  try {
    // Connect to MySQL
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT) || 3306,
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'lolc',
      multipleStatements: false
    });

    console.log('Connected to MySQL database');

    // Insert data in proper order to respect foreign key constraints
    
    // 1. Role levels
    console.log('Inserting role levels...');
    const roleLevels = [
      ['rl001', 1, 'Level 1 - Basic', 'Basic access level for new employees'],
      ['rl002', 2, 'Level 2 - Standard', 'Standard access level for regular employees'],
      ['rl003', 3, 'Level 3 - Senior', 'Senior access level for experienced employees'],
      ['rl004', 4, 'Level 4 - Team Lead', 'Team lead access level'],
      ['rl005', 5, 'Level 5 - Management', 'Management level access'],
      ['rl006', 6, 'Level 6 - Senior Management', 'Senior management access'],
      ['rl007', 7, 'Level 7 - Executive', 'Executive level access'],
      ['rl008', 8, 'Level 8 - Director', 'Director level access'],
      ['rl009', 9, 'Level 9 - C-Level', 'C-Level executive access'],
      ['rl999', 999999, 'Super Admin', 'Full system access']
    ];

    for (const [id, level, name, desc] of roleLevels) {
      try {
        await connection.execute(
          'INSERT IGNORE INTO role_levels (id, level_number, name, description) VALUES (?, ?, ?, ?)',
          [id, level, name, desc]
        );
      } catch (error) {
        console.error(`Error inserting role level ${name}:`, error.message);
      }
    }

    // 2. Permissions
    console.log('Inserting permissions...');
    const permissions = [
      ['p001', 'user.create', 'Create new users', 'User Management'],
      ['p002', 'user.read', 'View user information', 'User Management'],
      ['p003', 'user.update', 'Update user information', 'User Management'],
      ['p004', 'user.delete', 'Delete users', 'User Management'],
      ['p005', 'user.manage', 'Full user management access', 'User Management'],
      ['p006', 'role.create', 'Create new roles', 'Role Management'],
      ['p007', 'role.read', 'View roles', 'Role Management'],
      ['p008', 'role.update', 'Update roles', 'Role Management'],
      ['p009', 'role.delete', 'Delete roles', 'Role Management'],
      ['p010', 'role.assign', 'Assign roles to users', 'Role Management'],
      ['p011', 'role.manage', 'Full role management access', 'Role Management'],
      ['p012', 'permission.create', 'Create permissions', 'Permission Management'],
      ['p013', 'permission.read', 'View permissions', 'Permission Management'],
      ['p014', 'permission.update', 'Update permissions', 'Permission Management'],
      ['p015', 'permission.delete', 'Delete permissions', 'Permission Management'],
      ['p016', 'permission.manage', 'Full permission management access', 'Permission Management'],
      ['p017', 'content.create', 'Create new content items', 'Content Management'],
      ['p018', 'content.read', 'View content items', 'Content Management'],
      ['p019', 'content.update', 'Update content items', 'Content Management'],
      ['p020', 'content.delete', 'Delete content items', 'Content Management'],
      ['p021', 'content.manage', 'Full content management access', 'Content Management'],
      ['p022', 'activity.create', 'Create activities', 'Activity Management'],
      ['p023', 'activity.read', 'View activities', 'Activity Management'],
      ['p024', 'activity.update', 'Update own activities', 'Activity Management'],
      ['p025', 'activity.delete', 'Delete own activities', 'Activity Management'],
      ['p026', 'activity.approve', 'Approve team activities', 'Activity Management'],
      ['p027', 'activity.reject', 'Reject team activities', 'Activity Management'],
      ['p028', 'activity.view_team', 'View team activities', 'Activity Management'],
      ['p029', 'activity.view_all', 'View all activities', 'Activity Management'],
      ['p030', 'admin.manage', 'Full administrative access', 'System Administration'],
      ['p031', 'settings.manage', 'Manage system settings', 'System Administration'],
      ['p032', 'notifications.manage', 'Manage notifications', 'System Administration'],
      ['p033', 'audit.read', 'View audit logs', 'System Administration'],
      ['p034', 'reports.view', 'View reports', 'Reports'],
      ['p035', 'reports.create', 'Create custom reports', 'Reports'],
      ['p036', 'analytics.view', 'View analytics', 'Analytics']
    ];

    for (const [id, name, desc, category] of permissions) {
      try {
        await connection.execute(
          'INSERT IGNORE INTO permissions (id, name, description, category) VALUES (?, ?, ?, ?)',
          [id, name, desc, category]
        );
      } catch (error) {
        console.error(`Error inserting permission ${name}:`, error.message);
      }
    }

    // 3. Roles
    console.log('Inserting roles...');
    const roles = [
      ['r001', 'Super Admin', 'System administrator with full access', 'rl999', true],
      ['r002', 'Administrator', 'Site administrator', 'rl008', true],
      ['r003', 'Manager', 'Department manager', 'rl005', false],
      ['r004', 'Team Lead', 'Team leader', 'rl004', false],
      ['r005', 'Senior Employee', 'Senior employee', 'rl003', false],
      ['r006', 'Employee', 'Regular employee', 'rl002', false],
      ['r007', 'Trainee', 'New employee or trainee', 'rl001', false],
      ['r008', 'Advisor', 'Sales advisor role', 'rl001', false],
      ['r009', 'Leader', 'Team leader role', 'rl003', false],
      ['r010', 'Branch Manager', 'Branch manager role', 'rl005', false],
      ['r011', 'Zonal Manager', 'Zonal manager role', 'rl007', false],
      ['r012', 'Content Manager', 'Content management role', 'rl004', false]
    ];

    for (const [id, name, desc, levelId, isSystem] of roles) {
      try {
        await connection.execute(
          'INSERT IGNORE INTO roles (id, name, description, level_id, is_system_role) VALUES (?, ?, ?, ?, ?)',
          [id, name, desc, levelId, isSystem]
        );
      } catch (error) {
        console.error(`Error inserting role ${name}:`, error.message);
      }
    }

    // 4. Content categories
    console.log('Inserting content categories...');
    const categories = [
      ['cat001', 'HR Policies', 'Human Resources policies and procedures'],
      ['cat002', 'Training', 'Training materials and educational content'],
      ['cat003', 'Compliance', 'Regulatory compliance and legal documents'],
      ['cat004', 'Finance', 'Financial reports and procedures'],
      ['cat005', 'Operations', 'Operational guidelines and procedures'],
      ['cat006', 'Technology', 'IT policies and technical documentation'],
      ['cat007', 'Marketing', 'Marketing materials and brand guidelines'],
      ['cat008', 'General', 'General company information and announcements'],
      ['cat009', 'LOLC Policies', 'LOLC Group specific policies and procedures'],
      ['cat010', 'Sales Materials', 'Sales training and reference materials']
    ];

    for (const [id, name, desc] of categories) {
      try {
        await connection.execute(
          'INSERT IGNORE INTO content_categories (id, name, description) VALUES (?, ?, ?)',
          [id, name, desc]
        );
      } catch (error) {
        console.error(`Error inserting category ${name}:`, error.message);
      }
    }

    // 5. Default admin user
    console.log('Inserting default admin user...');
    try {
      // Use direct SQL to avoid parameter binding issues with $ characters in bcrypt hash
      const adminHash = '$2b$10$8K1p/a0dhtOzAR3n0G1OOe2Ae4vw8L4Q5H3VYtGVH4BKZXJkM3Y7O'; // admin123
      const sql = `INSERT IGNORE INTO user_profiles (id, email, password_hash, full_name, status, employee_code) 
                   VALUES ('550e8400-e29b-41d4-a716-446655440000', 'admin@lolc.com', '${adminHash}', 'System Administrator', 'active', 'ADMIN001')`;
      await connection.execute(sql);
    } catch (error) {
      console.error('Error inserting admin user:', error.message);
    }

    // 6. Assign Super Admin role to default admin
    console.log('Assigning admin role...');
    try {
      await connection.execute(
        'INSERT IGNORE INTO user_roles (id, user_id, role_id, assigned_by) VALUES (?, ?, ?, ?)',
        [
          'ur001',
          '550e8400-e29b-41d4-a716-446655440000',
          'r001',
          '550e8400-e29b-41d4-a716-446655440000'
        ]
      );
    } catch (error) {
      console.error('Error assigning admin role:', error.message);
    }

    // 7. Role permissions (key ones for Super Admin)
    console.log('Inserting role permissions...');
    const superAdminPerms = [
      'p001', 'p002', 'p003', 'p004', 'p005', 'p006', 'p007', 'p008', 'p009', 'p010',
      'p011', 'p012', 'p013', 'p014', 'p015', 'p016', 'p017', 'p018', 'p019', 'p020',
      'p021', 'p022', 'p023', 'p024', 'p025', 'p026', 'p027', 'p028', 'p029', 'p030',
      'p031', 'p032', 'p033', 'p034', 'p035', 'p036'
    ];

    for (let i = 0; i < superAdminPerms.length; i++) {
      try {
        await connection.execute(
          'INSERT IGNORE INTO role_permissions (id, role_id, permission_id) VALUES (?, ?, ?)',
          [`rp${String(i + 1).padStart(3, '0')}`, 'r001', superAdminPerms[i]]
        );
      } catch (error) {
        console.error(`Error inserting role permission:`, error.message);
      }
    }

    // 8. System settings
    console.log('Inserting system settings...');
    try {
      await connection.execute(
        'INSERT IGNORE INTO system_settings (id, auto_approval_enabled, approval_required_roles, notification_settings, activity_deadline_hours) VALUES (?, ?, ?, ?, ?)',
        [
          'settings001',
          false,
          '["advisor", "leader"]',
          '{"email_notifications": true, "push_notifications": true, "approval_notifications": true}',
          24
        ]
      );
    } catch (error) {
      console.error('Error inserting system settings:', error.message);
    }

    // 9. Sample content
    console.log('Inserting sample content...');
    const sampleContent = [
      [
        'content001',
        'Welcome to LOLC Activity Management System',
        'Introduction to the activity management platform',
        'This system helps you track and manage your daily activities, submit reports, and collaborate with your team. Please read through all available content to get familiar with the platform.',
        'article',
        'cat008',
        1,
        true,
        'published',
        '550e8400-e29b-41d4-a716-446655440000'
      ],
      [
        'content002',
        'Activity Submission Guidelines',
        'How to properly submit activities for approval',
        'When submitting activities, ensure all required fields are completed and provide detailed descriptions of your work. Activities will be reviewed by your immediate supervisor.',
        'document',
        'cat002',
        1,
        true,
        'published',
        '550e8400-e29b-41d4-a716-446655440000'
      ]
    ];

    for (const content of sampleContent) {
      try {
        await connection.execute(
          'INSERT IGNORE INTO content_items (id, title, description, content_text, type, category_id, required_level, featured, status, created_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
          content
        );
      } catch (error) {
        console.error(`Error inserting content:`, error.message);
      }
    }

    // 10. Audit log
    console.log('Inserting audit log...');
    try {
      await connection.execute(
        'INSERT IGNORE INTO audit_logs (id, action, resource_type, details, ip_address) VALUES (?, ?, ?, ?, ?)',
        [
          'audit001',
          'system_setup',
          'database',
          '{"message": "Initial database setup completed", "tables_created": 14, "default_data_inserted": true}',
          '127.0.0.1'
        ]
      );
    } catch (error) {
      console.error('Error inserting audit log:', error.message);
    }

    console.log('✓ Data insertion completed successfully');

  } catch (error) {
    console.error('Data insertion failed:', error);
  } finally {
    if (connection) {
      await connection.end();
      console.log('Database connection closed');
    }
  }
}

insertInitialData();