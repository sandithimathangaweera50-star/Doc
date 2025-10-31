const mysql = require('mysql2/promise');

// Database configuration
const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || 'ds2046sm',
  database: process.env.DB_NAME || 'lolc',
  multipleStatements: true
};

async function addContentTypes() {
  let connection;
  
  try {
    connection = await mysql.createConnection(dbConfig);
    console.log('Connected to MySQL database');

    // Check if content_types table exists
    const [tables] = await connection.execute(`
      SHOW TABLES LIKE 'content_types'
    `);

    if (tables.length === 0) {
      // Create content_types table
      console.log('Creating content_types table...');
      await connection.execute(`
        CREATE TABLE content_types (
          id VARCHAR(36) PRIMARY KEY,
          value VARCHAR(50) NOT NULL UNIQUE,
          name VARCHAR(100) NOT NULL,
          label VARCHAR(100) NOT NULL,
          description TEXT,
          icon VARCHAR(50),
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          INDEX idx_content_types_value (value)
        )
      `);
    }

    // Insert default content types
    console.log('Adding content types...');
    const contentTypes = [
      { id: 'ct-1', value: 'document', name: 'document', label: 'Document', description: 'Text documents, PDFs, etc.', icon: 'FileText' },
      { id: 'ct-2', value: 'video', name: 'video', label: 'Video', description: 'Video content and tutorials', icon: 'Video' },
      { id: 'ct-3', value: 'article', name: 'article', label: 'Article', description: 'Written articles and blog posts', icon: 'BookOpen' },
      { id: 'ct-4', value: 'report', name: 'report', label: 'Report', description: 'Reports and analytics', icon: 'PieChart' },
      { id: 'ct-5', value: 'image', name: 'image', label: 'Image', description: 'Images and graphics', icon: 'Image' },
      { id: 'ct-6', value: 'link', name: 'link', label: 'Link', description: 'External links and resources', icon: 'Link' },
      { id: 'ct-7', value: 'other', name: 'other', label: 'Other', description: 'Other types of content', icon: 'File' }
    ];

    for (const type of contentTypes) {
      await connection.execute(`
        INSERT INTO content_types (id, value, name, label, description, icon)
        VALUES (?, ?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE
        name = VALUES(name),
        label = VALUES(label),
        description = VALUES(description),
        icon = VALUES(icon),
        updated_at = NOW()
      `, [type.id, type.value, type.name, type.label, type.description, type.icon]);
    }

    // Update content_items table to include new enum values
    console.log('Updating content_items table enum...');
    await connection.execute(`
      ALTER TABLE content_items 
      MODIFY COLUMN type ENUM('document', 'video', 'article', 'report', 'image', 'link', 'other') NOT NULL
    `);

    // Add blacklist/status related fields if not exists
    try {
      await connection.execute(`
        ALTER TABLE content_items 
        ADD COLUMN blacklisted BOOLEAN DEFAULT FALSE,
        ADD COLUMN blacklisted_by VARCHAR(36),
        ADD COLUMN blacklisted_at TIMESTAMP NULL,
        ADD COLUMN blacklist_reason TEXT,
        ADD FOREIGN KEY (blacklisted_by) REFERENCES user_profiles(id) ON DELETE SET NULL
      `);
      console.log('Added blacklist fields to content_items table');
    } catch (error) {
      if (!error.message.includes('Duplicate column name')) {
        console.warn('Warning adding blacklist fields:', error.message);
      }
    }

    console.log('Content types and schema updates completed successfully!');

  } catch (error) {
    console.error('Error updating content types:', error);
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

// Run the script
if (require.main === module) {
  addContentTypes();
}

module.exports = addContentTypes;