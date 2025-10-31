-- Migration: Add activity_zones table for many-to-many relationship
-- This allows activities to be associated with multiple zones

-- Create activity_zones junction table
CREATE TABLE IF NOT EXISTS activity_zones (
    id VARCHAR(36) PRIMARY KEY,
    activity_id VARCHAR(36) NOT NULL,
    zone_id VARCHAR(36) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_activity_zones_activity (activity_id),
    INDEX idx_activity_zones_zone (zone_id),
    UNIQUE KEY unique_activity_zone (activity_id, zone_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
COMMENT='Many-to-many relationship between activities and zones';

-- Note: Foreign key constraints will be added after ensuring table compatibility
