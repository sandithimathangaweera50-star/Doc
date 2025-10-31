-- Migration: Enhance activity_logs table for hierarchical approval system
-- This migration adds new columns while preserving all existing functionality
-- Note: Some statements may fail if columns already exist - this is expected

-- Add requires_approval column
ALTER TABLE activity_logs 
ADD COLUMN requires_approval TINYINT(1) DEFAULT 1 COMMENT 'Whether this activity requires approval';

-- Add current_approver_id column  
ALTER TABLE activity_logs 
ADD COLUMN current_approver_id VARCHAR(36) COLLATE utf8mb4_unicode_ci COMMENT 'Current person who can approve';

-- Add approval_level column
ALTER TABLE activity_logs 
ADD COLUMN approval_level INT DEFAULT 0 COMMENT 'Current level in approval hierarchy';

-- Add escalation_history column
ALTER TABLE activity_logs 
ADD COLUMN escalation_history JSON COMMENT 'History of approvals and escalations';

-- Add indexes (will fail if already exists - that's expected and okay)
CREATE INDEX idx_activity_current_approver ON activity_logs(current_approver_id);
CREATE INDEX idx_activity_requires_approval ON activity_logs(requires_approval);

-- Update existing records to have requires_approval = 1 if status is pending
UPDATE activity_logs 
SET requires_approval = COALESCE(requires_approval, 1),
    escalation_history = COALESCE(escalation_history, JSON_ARRAY())
WHERE (JSON_EXTRACT(details, '$.status') = 'pending' OR status = 'pending');

-- Update existing records to have requires_approval = 0 if status is approved/rejected/draft
UPDATE activity_logs 
SET requires_approval = COALESCE(requires_approval, 0),
    escalation_history = COALESCE(escalation_history, JSON_ARRAY())
WHERE (JSON_EXTRACT(details, '$.status') IN ('approved', 'rejected', 'draft') 
   OR status IN ('approved', 'rejected', 'draft'));
