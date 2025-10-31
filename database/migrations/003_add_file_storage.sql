-- Migration: Add 'other' content type and file storage fields
-- Date: 2025-10-08

-- Add new columns for file storage
ALTER TABLE content_items 
ADD COLUMN file_data LONGBLOB,
ADD COLUMN file_name VARCHAR(255),
ADD COLUMN file_size BIGINT,
ADD COLUMN file_type VARCHAR(100);

-- Update the ENUM to include 'other' type
ALTER TABLE content_items 
MODIFY COLUMN type ENUM('document', 'video', 'article', 'report', 'image', 'link', 'other') NOT NULL;