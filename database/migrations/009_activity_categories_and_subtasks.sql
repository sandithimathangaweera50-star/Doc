-- Activity Categories and Sub-Tasks System
-- This allows admins to dynamically create categories and sub-tasks

-- Create activity categories table
CREATE TABLE IF NOT EXISTS activity_categories (
    id VARCHAR(36) PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_activity_categories_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
COMMENT='Dynamic activity categories for flexible workflow management';

-- Create activity sub-tasks table
CREATE TABLE IF NOT EXISTS activity_subtasks (
    id VARCHAR(36) PRIMARY KEY,
    category_id VARCHAR(36) NOT NULL,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (category_id) REFERENCES activity_categories(id) ON DELETE CASCADE,
    INDEX idx_activity_subtasks_category (category_id),
    INDEX idx_activity_subtasks_name (name),
    UNIQUE KEY unique_category_subtask (category_id, name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
COMMENT='Sub-tasks for each activity category';

-- Insert default categories
INSERT INTO activity_categories (id, name, description) VALUES
('cat_new_business', 'New Business', 'Sales and business development activities'),
('cat_recruitment', 'Recruitment', 'Hiring and recruitment activities'),
('cat_management', 'Management', 'Management and administrative activities')
ON DUPLICATE KEY UPDATE name = VALUES(name);

-- Insert default sub-tasks for New Business
INSERT INTO activity_subtasks (id, category_id, name, description) VALUES
('st_prospecting', 'cat_new_business', 'Prospecting', 'Initial prospecting activities'),
('st_appointment', 'cat_new_business', 'Appointment', 'Client appointment scheduling and meetings'),
('st_need_analyze', 'cat_new_business', 'Need Analyze', 'Analyzing client needs'),
('st_presentation', 'cat_new_business', 'Presentation', 'Product or service presentation'),
('st_followup', 'cat_new_business', 'Follow-up', 'Follow-up activities with prospects'),
('st_collection', 'cat_new_business', 'Collection Visit', 'Collection and payment follow-up')
ON DUPLICATE KEY UPDATE name = VALUES(name);

-- Insert default sub-tasks for Recruitment
INSERT INTO activity_subtasks (id, category_id, name, description) VALUES
('st_name_collected', 'cat_recruitment', 'Name Collected', 'Initial candidate identification'),
('st_initial_discussion', 'cat_recruitment', 'Initial Discussion', 'First discussion with candidate'),
('st_ircsl', 'cat_recruitment', 'IRCSL', 'IRCSL process'),
('st_bm_interview', 'cat_recruitment', 'BM Interview', 'Branch Manager interview'),
('st_zm_interview', 'cat_recruitment', 'ZM Interview', 'Zonal Manager interview'),
('st_code_created', 'cat_recruitment', 'Code Created', 'Employee code creation')
ON DUPLICATE KEY UPDATE name = VALUES(name);

-- Insert default sub-tasks for Management
INSERT INTO activity_subtasks (id, category_id, name, description) VALUES
('st_coaching_field', 'cat_management', 'Coaching Field', 'Field coaching activities'),
('st_recruitment_mgmt', 'cat_management', 'Recruitment', 'Recruitment management'),
('st_new_business_mgmt', 'cat_management', 'New Business', 'New business management'),
('st_collection_mgmt', 'cat_management', 'Collection', 'Collection management'),
('st_revival', 'cat_management', 'Revival', 'Policy revival activities')
ON DUPLICATE KEY UPDATE name = VALUES(name);







