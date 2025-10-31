-- Fix activity_logs table to support dynamic categories
-- Change category from ENUM to VARCHAR to support category IDs

ALTER TABLE activity_logs 
MODIFY COLUMN category VARCHAR(36) NOT NULL;
