-- LOLC Group Activity & Performance Management Platform
-- Activity Management System Database Schema
-- Date: October 7, 2025

-- First, add new columns to existing user_profiles table for organizational hierarchy
ALTER TABLE user_profiles 
ADD COLUMN IF NOT EXISTS manager_id UUID REFERENCES user_profiles(id),
ADD COLUMN IF NOT EXISTS branch VARCHAR(100),
ADD COLUMN IF NOT EXISTS zone VARCHAR(100),
ADD COLUMN IF NOT EXISTS employee_code VARCHAR(50) UNIQUE;

-- Create index for manager relationships
CREATE INDEX IF NOT EXISTS idx_user_profiles_manager_id ON user_profiles(manager_id);

-- Activity logs table
CREATE TABLE IF NOT EXISTS activity_logs (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
    category VARCHAR(50) NOT NULL CHECK (category IN ('new_business', 'recruitment', 'management')),
    sub_task VARCHAR(100) NOT NULL,
    title VARCHAR(200) NOT NULL,
    description TEXT,
    notes TEXT,
    status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('draft', 'pending', 'approved', 'rejected')),
    submitted_at TIMESTAMP WITH TIME ZONE,
    approved_at TIMESTAMP WITH TIME ZONE,
    rejected_at TIMESTAMP WITH TIME ZONE,
    approved_by UUID REFERENCES user_profiles(id),
    rejection_reason TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for activity_logs
CREATE INDEX IF NOT EXISTS idx_activity_logs_user_id ON activity_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_activity_logs_status ON activity_logs(status);
CREATE INDEX IF NOT EXISTS idx_activity_logs_category ON activity_logs(category);
CREATE INDEX IF NOT EXISTS idx_activity_logs_submitted_at ON activity_logs(submitted_at);
CREATE INDEX IF NOT EXISTS idx_activity_logs_approved_by ON activity_logs(approved_by);

-- System settings table
CREATE TABLE IF NOT EXISTS system_settings (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    auto_approval_enabled BOOLEAN DEFAULT FALSE,
    approval_required_roles JSONB DEFAULT '["advisor", "leader"]'::jsonb,
    notification_settings JSONB DEFAULT '{
        "email_notifications": true,
        "push_notifications": true,
        "approval_notifications": true
    }'::jsonb,
    activity_deadline_hours INTEGER DEFAULT 24,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Activity notifications table
CREATE TABLE IF NOT EXISTS activity_notifications (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
    activity_id UUID NOT NULL REFERENCES activity_logs(id) ON DELETE CASCADE,
    type VARCHAR(50) NOT NULL CHECK (type IN ('approval_required', 'approved', 'rejected', 'reminder')),
    title VARCHAR(200) NOT NULL,
    message TEXT NOT NULL,
    read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for notifications
CREATE INDEX IF NOT EXISTS idx_activity_notifications_user_id ON activity_notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_activity_notifications_activity_id ON activity_notifications(activity_id);
CREATE INDEX IF NOT EXISTS idx_activity_notifications_read ON activity_notifications(read);
CREATE INDEX IF NOT EXISTS idx_activity_notifications_created_at ON activity_notifications(created_at);

-- Activity timeline events table (for audit trail)
CREATE TABLE IF NOT EXISTS activity_timeline_events (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    activity_id UUID NOT NULL REFERENCES activity_logs(id) ON DELETE CASCADE,
    event_type VARCHAR(50) NOT NULL CHECK (event_type IN ('created', 'submitted', 'approved', 'rejected', 'updated')),
    description TEXT NOT NULL,
    created_by UUID NOT NULL REFERENCES user_profiles(id),
    metadata JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create index for timeline events
CREATE INDEX IF NOT EXISTS idx_activity_timeline_events_activity_id ON activity_timeline_events(activity_id);
CREATE INDEX IF NOT EXISTS idx_activity_timeline_events_created_at ON activity_timeline_events(created_at);

-- Update the roles table to include LOLC specific roles
INSERT INTO roles (name, description, level_id) VALUES
('Advisor', 'Sales advisor role', (SELECT id FROM role_levels WHERE level_number = 1 LIMIT 1)),
('Leader', 'Team leader role', (SELECT id FROM role_levels WHERE level_number = 3 LIMIT 1)),
('Branch Manager', 'Branch manager role', (SELECT id FROM role_levels WHERE level_number = 5 LIMIT 1)),
('Zonal Manager', 'Zonal manager role', (SELECT id FROM role_levels WHERE level_number = 7 LIMIT 1))
ON CONFLICT (name) DO NOTHING;

-- Add activity-related permissions
INSERT INTO permissions (name, description, category) VALUES
('activity.create', 'Create activities', 'Activity Management'),
('activity.read', 'View activities', 'Activity Management'),
('activity.update', 'Update own activities', 'Activity Management'),
('activity.delete', 'Delete own activities', 'Activity Management'),
('activity.approve', 'Approve team activities', 'Activity Management'),
('activity.reject', 'Reject team activities', 'Activity Management'),
('activity.view_team', 'View team activities', 'Activity Management'),
('activity.view_all', 'View all activities', 'Activity Management'),
('settings.manage', 'Manage system settings', 'System Administration'),
('notifications.manage', 'Manage notifications', 'System Administration')
ON CONFLICT (name) DO NOTHING;

-- Assign permissions to roles
-- Advisor permissions
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r, permissions p
WHERE r.name = 'Advisor' 
AND p.name IN ('activity.create', 'activity.read', 'activity.update')
ON CONFLICT DO NOTHING;

-- Leader permissions
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r, permissions p
WHERE r.name = 'Leader' 
AND p.name IN (
    'activity.create', 'activity.read', 'activity.update', 
    'activity.approve', 'activity.reject', 'activity.view_team'
)
ON CONFLICT DO NOTHING;

-- Branch Manager permissions
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r, permissions p
WHERE r.name = 'Branch Manager' 
AND p.name IN (
    'activity.create', 'activity.read', 'activity.update', 'activity.delete',
    'activity.approve', 'activity.reject', 'activity.view_team'
)
ON CONFLICT DO NOTHING;

-- Zonal Manager permissions
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r, permissions p
WHERE r.name = 'Zonal Manager' 
AND p.name IN (
    'activity.create', 'activity.read', 'activity.update', 'activity.delete',
    'activity.approve', 'activity.reject', 'activity.view_team', 'activity.view_all'
)
ON CONFLICT DO NOTHING;

-- Super Admin gets all permissions
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r, permissions p
WHERE r.name = 'Super Admin'
ON CONFLICT DO NOTHING;

-- Row Level Security (RLS) Policies

-- Enable RLS on new tables
ALTER TABLE activity_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE system_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE activity_notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE activity_timeline_events ENABLE ROW LEVEL SECURITY;

-- Activity logs policies
-- Users can view their own activities and activities of their subordinates
CREATE POLICY "Users can view activities based on hierarchy" ON activity_logs
    FOR SELECT USING (
        auth.uid() = user_id OR 
        EXISTS (
            SELECT 1 FROM user_profiles up1
            JOIN user_profiles up2 ON up2.manager_id = up1.id
            WHERE up1.id = auth.uid() AND up2.id = activity_logs.user_id
        ) OR
        EXISTS (
            SELECT 1 FROM user_profiles up
            JOIN user_roles ur ON ur.user_id = up.id
            JOIN roles r ON r.id = ur.role_id
            WHERE up.id = auth.uid() AND r.name IN ('Super Admin', 'Zonal Manager')
        )
    );

-- Users can create their own activities
CREATE POLICY "Users can create own activities" ON activity_logs
    FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Users can update their own activities (only if pending/draft)
CREATE POLICY "Users can update own activities" ON activity_logs
    FOR UPDATE USING (
        auth.uid() = user_id AND 
        status IN ('pending', 'draft')
    );

-- Managers can update activities for approval/rejection
CREATE POLICY "Managers can approve/reject team activities" ON activity_logs
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM user_profiles up
            WHERE up.id = auth.uid() AND up.id IN (
                SELECT up2.manager_id FROM user_profiles up2 WHERE up2.id = activity_logs.user_id
            )
        ) OR
        EXISTS (
            SELECT 1 FROM user_profiles up
            JOIN user_roles ur ON ur.user_id = up.id
            JOIN roles r ON r.id = ur.role_id
            WHERE up.id = auth.uid() AND r.name IN ('Super Admin', 'Zonal Manager')
        )
    );

-- System settings policies - only admins
CREATE POLICY "Only admins can manage system settings" ON system_settings
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM user_profiles up
            JOIN user_roles ur ON ur.user_id = up.id
            JOIN roles r ON r.id = ur.role_id
            WHERE up.id = auth.uid() AND r.name IN ('Super Admin')
        )
    );

-- Notifications policies - users can see their own notifications
CREATE POLICY "Users can view own notifications" ON activity_notifications
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "System can create notifications" ON activity_notifications
    FOR INSERT WITH CHECK (true);

CREATE POLICY "Users can update own notifications" ON activity_notifications
    FOR UPDATE USING (auth.uid() = user_id);

-- Timeline events policies - read-only for users
CREATE POLICY "Users can view timeline events for accessible activities" ON activity_timeline_events
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM activity_logs al
            WHERE al.id = activity_timeline_events.activity_id
            AND (
                auth.uid() = al.user_id OR 
                EXISTS (
                    SELECT 1 FROM user_profiles up1
                    JOIN user_profiles up2 ON up2.manager_id = up1.id
                    WHERE up1.id = auth.uid() AND up2.id = al.user_id
                )
            )
        )
    );

-- System can create timeline events
CREATE POLICY "System can create timeline events" ON activity_timeline_events
    FOR INSERT WITH CHECK (true);

-- Functions for automatic updates

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Triggers for updated_at
CREATE TRIGGER update_activity_logs_updated_at 
    BEFORE UPDATE ON activity_logs 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_system_settings_updated_at 
    BEFORE UPDATE ON system_settings 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function to create timeline events automatically
CREATE OR REPLACE FUNCTION create_activity_timeline_event()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        INSERT INTO activity_timeline_events (activity_id, event_type, description, created_by)
        VALUES (NEW.id, 'created', 'Activity created', NEW.user_id);
        
        IF NEW.status = 'pending' THEN
            INSERT INTO activity_timeline_events (activity_id, event_type, description, created_by)
            VALUES (NEW.id, 'submitted', 'Activity submitted for approval', NEW.user_id);
        END IF;
        
        RETURN NEW;
    END IF;
    
    IF TG_OP = 'UPDATE' THEN
        -- Status changes
        IF OLD.status != NEW.status THEN
            IF NEW.status = 'approved' THEN
                INSERT INTO activity_timeline_events (activity_id, event_type, description, created_by)
                VALUES (NEW.id, 'approved', 'Activity approved', COALESCE(NEW.approved_by, NEW.user_id));
            ELSIF NEW.status = 'rejected' THEN
                INSERT INTO activity_timeline_events (activity_id, event_type, description, created_by, metadata)
                VALUES (NEW.id, 'rejected', 'Activity rejected', COALESCE(NEW.approved_by, NEW.user_id), 
                       jsonb_build_object('reason', NEW.rejection_reason));
            ELSIF NEW.status = 'pending' AND OLD.status = 'draft' THEN
                INSERT INTO activity_timeline_events (activity_id, event_type, description, created_by)
                VALUES (NEW.id, 'submitted', 'Activity submitted for approval', NEW.user_id);
            END IF;
        ELSIF OLD.title != NEW.title OR OLD.description != NEW.description OR OLD.notes != NEW.notes THEN
            INSERT INTO activity_timeline_events (activity_id, event_type, description, created_by)
            VALUES (NEW.id, 'updated', 'Activity updated', NEW.user_id);
        END IF;
        
        RETURN NEW;
    END IF;
    
    RETURN NULL;
END;
$$ language 'plpgsql';

-- Trigger for timeline events
CREATE TRIGGER activity_timeline_trigger
    AFTER INSERT OR UPDATE ON activity_logs
    FOR EACH ROW EXECUTE FUNCTION create_activity_timeline_event();

-- Insert default system settings
INSERT INTO system_settings (auto_approval_enabled, approval_required_roles, notification_settings, activity_deadline_hours)
VALUES (
    false,
    '["advisor", "leader"]'::jsonb,
    '{
        "email_notifications": true,
        "push_notifications": true,
        "approval_notifications": true
    }'::jsonb,
    24
) ON CONFLICT DO NOTHING;

-- Create some sample data for development (optional)
-- This can be removed in production

-- Sample branch managers and hierarchy
DO $$
DECLARE
    advisor_role_id UUID;
    leader_role_id UUID;
    bm_role_id UUID;
    sample_user_id UUID;
BEGIN
    -- Get role IDs
    SELECT id INTO advisor_role_id FROM roles WHERE name = 'Advisor' LIMIT 1;
    SELECT id INTO leader_role_id FROM roles WHERE name = 'Leader' LIMIT 1;
    SELECT id INTO bm_role_id FROM roles WHERE name = 'Branch Manager' LIMIT 1;
    
    -- Only create sample data if we have the roles and no existing users
    IF advisor_role_id IS NOT NULL AND leader_role_id IS NOT NULL AND bm_role_id IS NOT NULL THEN
        -- Note: In a real application, users would be created through the authentication system
        -- This is just for development/testing purposes
        NULL; -- Placeholder - actual user creation would happen through Supabase Auth
    END IF;
END $$;