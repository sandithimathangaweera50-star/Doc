-- Fix activity_zones table to include id field with default value
-- Drop and recreate the table with proper structure

DROP TABLE IF EXISTS activity_zones;

CREATE TABLE activity_zones (
    id VARCHAR(36) PRIMARY KEY DEFAULT (UUID()),
    activity_id VARCHAR(36) NOT NULL,
    zone_id VARCHAR(36) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_activity_zones_activity (activity_id),
    INDEX idx_activity_zones_zone (zone_id),
    UNIQUE KEY unique_activity_zone (activity_id, zone_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
COMMENT='Many-to-many relationship between activities and zones';






