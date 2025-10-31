const mysql = require('mysql2/promise');
require('dotenv').config();

async function runSingleMigration() {
  let connection;

  try {
    // Connect to MySQL
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT) || 3306,
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'lolc',
      multipleStatements: false // Important: disable multiple statements
    });

    console.log('Connected to MySQL database');

    // Create tables one by one
    const tables = [
      // Role levels table
      `CREATE TABLE IF NOT EXISTS role_levels (
        id VARCHAR(36) PRIMARY KEY,
        level_number INT NOT NULL UNIQUE,
        name VARCHAR(100) NOT NULL,
        description TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_role_levels_number (level_number)
      )`,

      // Permissions table
      `CREATE TABLE IF NOT EXISTS permissions (
        id VARCHAR(36) PRIMARY KEY,
        name VARCHAR(100) NOT NULL UNIQUE,
        description TEXT,
        category VARCHAR(50) DEFAULT 'general',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_permissions_category (category)
      )`,

      // Roles table
      `CREATE TABLE IF NOT EXISTS roles (
        id VARCHAR(36) PRIMARY KEY,
        name VARCHAR(100) NOT NULL UNIQUE,
        description TEXT,
        level_id VARCHAR(36),
        is_system_role BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (level_id) REFERENCES role_levels(id) ON DELETE SET NULL,
        INDEX idx_roles_level (level_id)
      )`,

      // User profiles table
      `CREATE TABLE IF NOT EXISTS user_profiles (
        id VARCHAR(36) PRIMARY KEY,
        email VARCHAR(255) NOT NULL UNIQUE,
        password_hash VARCHAR(255) NOT NULL,
        full_name VARCHAR(255),
        avatar_url VARCHAR(500),
        status ENUM('active', 'inactive', 'suspended') DEFAULT 'active',
        last_login TIMESTAMP NULL,
        manager_id VARCHAR(36),
        branch VARCHAR(100),
        zone VARCHAR(100),
        employee_code VARCHAR(50) UNIQUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (manager_id) REFERENCES user_profiles(id) ON DELETE SET NULL,
        INDEX idx_user_profiles_email (email),
        INDEX idx_user_profiles_status (status),
        INDEX idx_user_profiles_manager (manager_id),
        INDEX idx_user_profiles_employee_code (employee_code)
      )`,

      // Role permissions junction table
      `CREATE TABLE IF NOT EXISTS role_permissions (
        id VARCHAR(36) PRIMARY KEY,
        role_id VARCHAR(36) NOT NULL,
        permission_id VARCHAR(36) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE,
        FOREIGN KEY (permission_id) REFERENCES permissions(id) ON DELETE CASCADE,
        UNIQUE KEY unique_role_permission (role_id, permission_id),
        INDEX idx_role_permissions_role (role_id),
        INDEX idx_role_permissions_permission (permission_id)
      )`,

      // User roles junction table
      `CREATE TABLE IF NOT EXISTS user_roles (
        id VARCHAR(36) PRIMARY KEY,
        user_id VARCHAR(36) NOT NULL,
        role_id VARCHAR(36) NOT NULL,
        assigned_by VARCHAR(36),
        assigned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES user_profiles(id) ON DELETE CASCADE,
        FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE,
        FOREIGN KEY (assigned_by) REFERENCES user_profiles(id) ON DELETE SET NULL,
        UNIQUE KEY unique_user_role (user_id, role_id),
        INDEX idx_user_roles_user (user_id),
        INDEX idx_user_roles_role (role_id)
      )`,

      // Audit logs table
      `CREATE TABLE IF NOT EXISTS audit_logs (
        id VARCHAR(36) PRIMARY KEY,
        user_id VARCHAR(36),
        action VARCHAR(100) NOT NULL,
        resource_type VARCHAR(50),
        resource_id VARCHAR(36),
        details JSON,
        ip_address VARCHAR(45),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES user_profiles(id) ON DELETE SET NULL,
        INDEX idx_audit_logs_user (user_id),
        INDEX idx_audit_logs_action (action),
        INDEX idx_audit_logs_resource (resource_type, resource_id),
        INDEX idx_audit_logs_created (created_at)
      )`,

      // Content categories table
      `CREATE TABLE IF NOT EXISTS content_categories (
        id VARCHAR(36) PRIMARY KEY,
        name VARCHAR(100) NOT NULL UNIQUE,
        description TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )`,

      // Content items table
      `CREATE TABLE IF NOT EXISTS content_items (
        id VARCHAR(36) PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        description TEXT,
        content_text LONGTEXT,
        content_url VARCHAR(500),
        file_data LONGBLOB,
        file_name VARCHAR(255),
        file_size BIGINT,
        file_type VARCHAR(100),
        type ENUM('document', 'video', 'article', 'report', 'image', 'link', 'other') NOT NULL,
        category_id VARCHAR(36),
        required_level INT NOT NULL DEFAULT 1,
        featured BOOLEAN DEFAULT FALSE,
        status ENUM('draft', 'published', 'archived') DEFAULT 'published',
        tags JSON,
        estimated_read_time INT,
        file_size BIGINT,
        mime_type VARCHAR(100),
        created_by VARCHAR(36),
        updated_by VARCHAR(36),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (category_id) REFERENCES content_categories(id) ON DELETE SET NULL,
        FOREIGN KEY (created_by) REFERENCES user_profiles(id) ON DELETE SET NULL,
        FOREIGN KEY (updated_by) REFERENCES user_profiles(id) ON DELETE SET NULL,
        INDEX idx_content_items_type (type),
        INDEX idx_content_items_category (category_id),
        INDEX idx_content_items_level (required_level),
        INDEX idx_content_items_status (status),
        INDEX idx_content_items_featured (featured),
        INDEX idx_content_items_created_by (created_by)
      )`,

      // Content views table
      `CREATE TABLE IF NOT EXISTS content_views (
        id VARCHAR(36) PRIMARY KEY,
        content_id VARCHAR(36) NOT NULL,
        user_id VARCHAR(36) NOT NULL,
        viewed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (content_id) REFERENCES content_items(id) ON DELETE CASCADE,
        FOREIGN KEY (user_id) REFERENCES user_profiles(id) ON DELETE CASCADE,
        UNIQUE KEY unique_content_view (content_id, user_id),
        INDEX idx_content_views_content (content_id),
        INDEX idx_content_views_user (user_id)
      )`,

      // Activity logs table
      `CREATE TABLE IF NOT EXISTS activity_logs (
        id VARCHAR(36) PRIMARY KEY,
        user_id VARCHAR(36) NOT NULL,
        category ENUM('new_business', 'recruitment', 'management') NOT NULL,
        sub_task VARCHAR(100) NOT NULL,
        title VARCHAR(200) NOT NULL,
        description TEXT,
        notes TEXT,
        status ENUM('draft', 'pending', 'approved', 'rejected') DEFAULT 'pending',
        submitted_at TIMESTAMP NULL,
        approved_at TIMESTAMP NULL,
        rejected_at TIMESTAMP NULL,
        approved_by VARCHAR(36),
        rejection_reason TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES user_profiles(id) ON DELETE CASCADE,
        FOREIGN KEY (approved_by) REFERENCES user_profiles(id) ON DELETE SET NULL,
        INDEX idx_activity_logs_user (user_id),
        INDEX idx_activity_logs_status (status),
        INDEX idx_activity_logs_category (category),
        INDEX idx_activity_logs_submitted (submitted_at),
        INDEX idx_activity_logs_approved_by (approved_by)
      )`,

      // System settings table
      `CREATE TABLE IF NOT EXISTS system_settings (
        id VARCHAR(36) PRIMARY KEY,
        auto_approval_enabled BOOLEAN DEFAULT FALSE,
        approval_required_roles JSON,
        notification_settings JSON,
        activity_deadline_hours INT DEFAULT 24,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )`,

      // Activity notifications table
      `CREATE TABLE IF NOT EXISTS activity_notifications (
        id VARCHAR(36) PRIMARY KEY,
        user_id VARCHAR(36) NOT NULL,
        activity_id VARCHAR(36) NOT NULL,
        type ENUM('approval_required', 'approved', 'rejected', 'reminder') NOT NULL,
        title VARCHAR(200) NOT NULL,
        message TEXT NOT NULL,
        read_status BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES user_profiles(id) ON DELETE CASCADE,
        FOREIGN KEY (activity_id) REFERENCES activity_logs(id) ON DELETE CASCADE,
        INDEX idx_activity_notifications_user (user_id),
        INDEX idx_activity_notifications_activity (activity_id),
        INDEX idx_activity_notifications_read (read_status),
        INDEX idx_activity_notifications_created (created_at)
      )`,

      // Activity timeline events table
      `CREATE TABLE IF NOT EXISTS activity_timeline_events (
        id VARCHAR(36) PRIMARY KEY,
        activity_id VARCHAR(36) NOT NULL,
        event_type ENUM('created', 'submitted', 'approved', 'rejected', 'updated') NOT NULL,
        description TEXT NOT NULL,
        created_by VARCHAR(36) NOT NULL,
        metadata JSON,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (activity_id) REFERENCES activity_logs(id) ON DELETE CASCADE,
        FOREIGN KEY (created_by) REFERENCES user_profiles(id) ON DELETE CASCADE,
        INDEX idx_activity_timeline_activity (activity_id),
        INDEX idx_activity_timeline_created (created_at)
      )`
    ];

    console.log('Creating database tables...');
    
    for (let i = 0; i < tables.length; i++) {
      try {
        await connection.execute(tables[i]);
        console.log(`✓ Table ${i + 1}/${tables.length} created successfully`);
      } catch (error) {
        console.error(`✗ Error creating table ${i + 1}:`, error.message);
      }
    }

    console.log('✓ Schema migration completed');

  } catch (error) {
    console.error('Migration failed:', error);
  } finally {
    if (connection) {
      await connection.end();
      console.log('Database connection closed');
    }
  }
}

runSingleMigration();