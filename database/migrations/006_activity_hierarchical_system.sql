-- Migration: Enhanced Hierarchical Activity System
-- Adds support for approval workflows, escalation, and comments

-- Activity comments table
CREATE TABLE IF NOT EXISTS activity_comments (
    id VARCHAR(36) PRIMARY KEY,
    activity_id VARCHAR(36) NOT NULL,
    user_id VARCHAR(36) NOT NULL COLLATE utf8mb4_unicode_ci,
    comment TEXT NOT NULL,
    is_internal TINYINT(1) DEFAULT 0 COMMENT 'Internal comments visible only to higher-level users',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_activity_comments_activity (activity_id),
    INDEX idx_activity_comments_user (user_id),
    INDEX idx_activity_comments_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
COMMENT='Stores comments on activities from higher-level users';
