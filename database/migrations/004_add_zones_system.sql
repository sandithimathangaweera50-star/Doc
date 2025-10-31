-- Migration: Add zones system for content access control
-- Date: 2025-10-10

-- Create zones table
CREATE TABLE IF NOT EXISTS zones (
    id VARCHAR(36) PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_zones_name (name)
);

-- Create user_zones junction table for many-to-many relationship
CREATE TABLE IF NOT EXISTS user_zones (
    id VARCHAR(36) PRIMARY KEY,
    user_id VARCHAR(36) NOT NULL,
    zone_id VARCHAR(36) NOT NULL,
    assigned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES user_profiles(id) ON DELETE CASCADE,
    FOREIGN KEY (zone_id) REFERENCES zones(id) ON DELETE CASCADE,
    UNIQUE KEY unique_user_zone (user_id, zone_id),
    INDEX idx_user_zones_user (user_id),
    INDEX idx_user_zones_zone (zone_id)
);

-- Add zone_id column to content_items table
ALTER TABLE content_items
ADD COLUMN zone_id VARCHAR(36),
ADD FOREIGN KEY (zone_id) REFERENCES zones(id) ON DELETE SET NULL;

-- Add zones.manage permission
INSERT IGNORE INTO permissions (id, name, description, category) VALUES
('p037', 'zones.manage', 'Manage zones and zone assignments', 'Zone Management');

-- Assign zones.manage permission to Super Admin role
INSERT IGNORE INTO role_permissions (id, role_id, permission_id) VALUES
('rp037', 'r001', 'p037');

-- Create default zones
INSERT IGNORE INTO zones (id, name, description) VALUES
('zone001', 'General', 'General zone for all users'),
('zone002', 'Management', 'Management zone for managerial content'),
('zone003', 'HR', 'Human Resources zone'),
('zone004', 'Finance', 'Finance department zone'),
('zone005', 'IT', 'Information Technology zone');

-- Assign all users to General zone by default (if they don't have any zones)
INSERT IGNORE INTO user_zones (id, user_id, zone_id)
SELECT UUID(), up.id, 'zone001'
FROM user_profiles up
WHERE NOT EXISTS (
    SELECT 1 FROM user_zones uz WHERE uz.user_id = up.id
);

-- Note: Existing content items will have zone_id as NULL initially
-- Content creators should assign zones when editing existing content