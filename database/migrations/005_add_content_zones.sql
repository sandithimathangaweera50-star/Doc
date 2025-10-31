-- Migration: Add content-zones many-to-many relationship
-- Date: 2025-10-11

-- Create content_zones junction table for many-to-many relationship
CREATE TABLE IF NOT EXISTS content_zones (
    id VARCHAR(36) PRIMARY KEY,
    content_id VARCHAR(36) NOT NULL,
    zone_id VARCHAR(36) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY unique_content_zone (content_id, zone_id),
    INDEX idx_content_zones_content (content_id),
    INDEX idx_content_zones_zone (zone_id)
);

-- Note: Foreign key constraints will be added in a separate statement
-- to avoid prepared statement issues