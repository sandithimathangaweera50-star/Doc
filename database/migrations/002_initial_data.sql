-- Initial data for RBAC system
-- This file populates the database with essential roles, permissions, and sample data

-- Insert role levels
INSERT IGNORE INTO role_levels (id, level_number, name, description) VALUES
('rl001', 1, 'Level 1 - Basic', 'Basic access level for new employees'),
('rl002', 2, 'Level 2 - Standard', 'Standard access level for regular employees'),
('rl003', 3, 'Level 3 - Senior', 'Senior access level for experienced employees'),
('rl004', 4, 'Level 4 - Team Lead', 'Team lead access level'),
('rl005', 5, 'Level 5 - Management', 'Management level access'),
('rl006', 6, 'Level 6 - Senior Management', 'Senior management access'),
('rl007', 7, 'Level 7 - Executive', 'Executive level access'),
('rl008', 8, 'Level 8 - Director', 'Director level access'),
('rl009', 9, 'Level 9 - C-Level', 'C-Level executive access'),
('rl999', 999999, 'Super Admin', 'Full system access');

-- Insert core permissions
INSERT IGNORE INTO permissions (id, name, description, category) VALUES
-- User management
('p001', 'user.create', 'Create new users', 'User Management'),
('p002', 'user.read', 'View user information', 'User Management'),
('p003', 'user.update', 'Update user information', 'User Management'),
('p004', 'user.delete', 'Delete users', 'User Management'),
('p005', 'user.manage', 'Full user management access', 'User Management'),

-- Role management
('p006', 'role.create', 'Create new roles', 'Role Management'),
('p007', 'role.read', 'View roles', 'Role Management'),
('p008', 'role.update', 'Update roles', 'Role Management'),
('p009', 'role.delete', 'Delete roles', 'Role Management'),
('p010', 'role.assign', 'Assign roles to users', 'Role Management'),
('p011', 'role.manage', 'Full role management access', 'Role Management'),

-- Permission management
('p012', 'permission.create', 'Create permissions', 'Permission Management'),
('p013', 'permission.read', 'View permissions', 'Permission Management'),
('p014', 'permission.update', 'Update permissions', 'Permission Management'),
('p015', 'permission.delete', 'Delete permissions', 'Permission Management'),
('p016', 'permission.manage', 'Full permission management access', 'Permission Management'),

-- Content management
('p017', 'content.create', 'Create new content items', 'Content Management'),
('p018', 'content.read', 'View content items', 'Content Management'),
('p019', 'content.update', 'Update content items', 'Content Management'),
('p020', 'content.delete', 'Delete content items', 'Content Management'),
('p021', 'content.manage', 'Full content management access', 'Content Management'),

-- Activity management
('p022', 'activity.create', 'Create activities', 'Activity Management'),
('p023', 'activity.read', 'View activities', 'Activity Management'),
('p024', 'activity.update', 'Update own activities', 'Activity Management'),
('p025', 'activity.delete', 'Delete own activities', 'Activity Management'),
('p026', 'activity.approve', 'Approve team activities', 'Activity Management'),
('p027', 'activity.reject', 'Reject team activities', 'Activity Management'),
('p028', 'activity.view_team', 'View team activities', 'Activity Management'),
('p029', 'activity.view_all', 'View all activities', 'Activity Management'),

-- System administration
('p030', 'admin.manage', 'Full administrative access', 'System Administration'),
('p031', 'settings.manage', 'Manage system settings', 'System Administration'),
('p032', 'notifications.manage', 'Manage notifications', 'System Administration'),
('p033', 'audit.read', 'View audit logs', 'System Administration'),

-- Reports and analytics
('p034', 'reports.view', 'View reports', 'Reports'),
('p035', 'reports.create', 'Create custom reports', 'Reports'),
('p036', 'analytics.view', 'View analytics', 'Analytics');

-- Insert core roles
INSERT IGNORE INTO roles (id, name, description, level_id, is_system_role) VALUES
('r001', 'Super Admin', 'System administrator with full access', 'rl999', TRUE),
('r002', 'Administrator', 'Site administrator', 'rl008', TRUE),
('r003', 'Manager', 'Department manager', 'rl005', FALSE),
('r004', 'Team Lead', 'Team leader', 'rl004', FALSE),
('r005', 'Senior Employee', 'Senior employee', 'rl003', FALSE),
('r006', 'Employee', 'Regular employee', 'rl002', FALSE),
('r007', 'Trainee', 'New employee or trainee', 'rl001', FALSE),

-- LOLC specific roles
('r008', 'Advisor', 'Sales advisor role', 'rl001', FALSE),
('r009', 'Leader', 'Team leader role', 'rl003', FALSE),
('r010', 'Branch Manager', 'Branch manager role', 'rl005', FALSE),
('r011', 'Zonal Manager', 'Zonal manager role', 'rl007', FALSE),
('r012', 'Content Manager', 'Content management role', 'rl004', FALSE);

-- Assign permissions to roles
-- Super Admin gets all permissions (we'll add specific ones for now)
INSERT IGNORE INTO role_permissions (id, role_id, permission_id) VALUES
('rp001', 'r001', 'p001'),
('rp002', 'r001', 'p002'),
('rp003', 'r001', 'p003'),
('rp004', 'r001', 'p004'),
('rp005', 'r001', 'p005'),
('rp006', 'r001', 'p006'),
('rp007', 'r001', 'p007'),
('rp008', 'r001', 'p008'),
('rp009', 'r001', 'p009'),
('rp010', 'r001', 'p010'),
('rp011', 'r001', 'p011'),
('rp012', 'r001', 'p012'),
('rp013', 'r001', 'p013'),
('rp014', 'r001', 'p014'),
('rp015', 'r001', 'p015'),
('rp016', 'r001', 'p016'),
('rp017', 'r001', 'p017'),
('rp018', 'r001', 'p018'),
('rp019', 'r001', 'p019'),
('rp020', 'r001', 'p020'),
('rp021', 'r001', 'p021'),
('rp022', 'r001', 'p022'),
('rp023', 'r001', 'p023'),
('rp024', 'r001', 'p024'),
('rp025', 'r001', 'p025'),
('rp026', 'r001', 'p026'),
('rp027', 'r001', 'p027'),
('rp028', 'r001', 'p028'),
('rp029', 'r001', 'p029'),
('rp030', 'r001', 'p030'),
('rp031', 'r001', 'p031'),
('rp032', 'r001', 'p032'),
('rp033', 'r001', 'p033'),
('rp034', 'r001', 'p034'),
('rp035', 'r001', 'p035'),
('rp036', 'r001', 'p036'),

-- Administrator permissions
('rp100', 'r002', 'p002'),  -- user.read
('rp101', 'r002', 'p003'),  -- user.update
('rp102', 'r002', 'p007'),  -- role.read
('rp103', 'r002', 'p018'),  -- content.read
('rp104', 'r002', 'p021'),  -- content.manage
('rp105', 'r002', 'p029'),  -- activity.view_all
('rp106', 'r002', 'p031'),  -- settings.manage
('rp107', 'r002', 'p033'),  -- audit.read
('rp108', 'r002', 'p034'),  -- reports.view
('rp109', 'r002', 'p036'),  -- analytics.view

-- Advisor permissions
('rp200', 'r008', 'p022'),  -- activity.create
('rp201', 'r008', 'p023'),  -- activity.read
('rp202', 'r008', 'p024'),  -- activity.update
('rp203', 'r008', 'p018'),  -- content.read

-- Leader permissions
('rp300', 'r009', 'p022'),  -- activity.create
('rp301', 'r009', 'p023'),  -- activity.read
('rp302', 'r009', 'p024'),  -- activity.update
('rp303', 'r009', 'p026'),  -- activity.approve
('rp304', 'r009', 'p027'),  -- activity.reject
('rp305', 'r009', 'p028'),  -- activity.view_team
('rp306', 'r009', 'p018'),  -- content.read
('rp307', 'r009', 'p017'),  -- content.create

-- Branch Manager permissions
('rp400', 'r010', 'p022'),  -- activity.create
('rp401', 'r010', 'p023'),  -- activity.read
('rp402', 'r010', 'p024'),  -- activity.update
('rp403', 'r010', 'p025'),  -- activity.delete
('rp404', 'r010', 'p026'),  -- activity.approve
('rp405', 'r010', 'p027'),  -- activity.reject
('rp406', 'r010', 'p028'),  -- activity.view_team
('rp407', 'r010', 'p018'),  -- content.read
('rp408', 'r010', 'p017'),  -- content.create
('rp409', 'r010', 'p019'),  -- content.update
('rp410', 'r010', 'p002'),  -- user.read
('rp411', 'r010', 'p034'),  -- reports.view

-- Zonal Manager permissions
('rp500', 'r011', 'p022'),  -- activity.create
('rp501', 'r011', 'p023'),  -- activity.read
('rp502', 'r011', 'p024'),  -- activity.update
('rp503', 'r011', 'p025'),  -- activity.delete
('rp504', 'r011', 'p026'),  -- activity.approve
('rp505', 'r011', 'p027'),  -- activity.reject
('rp506', 'r011', 'p028'),  -- activity.view_team
('rp507', 'r011', 'p029'),  -- activity.view_all
('rp508', 'r011', 'p018'),  -- content.read
('rp509', 'r011', 'p017'),  -- content.create
('rp510', 'r011', 'p019'),  -- content.update
('rp511', 'r011', 'p002'),  -- user.read
('rp512', 'r011', 'p003'),  -- user.update
('rp513', 'r011', 'p034'),  -- reports.view
('rp514', 'r011', 'p036'),  -- analytics.view

-- Content Manager permissions
('rp600', 'r012', 'p017'),  -- content.create
('rp601', 'r012', 'p018'),  -- content.read
('rp602', 'r012', 'p019'),  -- content.update
('rp603', 'r012', 'p020'),  -- content.delete
('rp604', 'r012', 'p021'),  -- content.manage
('rp605', 'r012', 'p023'),  -- activity.read
('rp606', 'r012', 'p034');   -- reports.view

-- Insert default content categories
INSERT IGNORE INTO content_categories (id, name, description) VALUES
('cat001', 'HR Policies', 'Human Resources policies and procedures'),
('cat002', 'Training', 'Training materials and educational content'),
('cat003', 'Compliance', 'Regulatory compliance and legal documents'),
('cat004', 'Finance', 'Financial reports and procedures'),
('cat005', 'Operations', 'Operational guidelines and procedures'),
('cat006', 'Technology', 'IT policies and technical documentation'),
('cat007', 'Marketing', 'Marketing materials and brand guidelines'),
('cat008', 'General', 'General company information and announcements'),
('cat009', 'LOLC Policies', 'LOLC Group specific policies and procedures'),
('cat010', 'Sales Materials', 'Sales training and reference materials');

-- Insert default system settings
INSERT IGNORE INTO system_settings (
    id,
    auto_approval_enabled, 
    approval_required_roles, 
    notification_settings, 
    activity_deadline_hours
) VALUES (
    'settings001',
    FALSE,
    '["advisor", "leader"]',
    '{"email_notifications": true, "push_notifications": true, "approval_notifications": true}',
    24
);

-- Create default admin user (password: admin123 - hashed with bcrypt)
-- Note: In production, this should be removed or the password should be changed immediately
INSERT IGNORE INTO user_profiles (
    id,
    email, 
    password_hash, 
    full_name, 
    status,
    employee_code
) VALUES (
    '550e8400-e29b-41d4-a716-446655440000',
    'admin@lolc.com',
    '$2b$10$8K1p/a0dhtOzAR3n0G1OOe2Ae4vw8L4Q5H3VYtGVH4BKZXJkM3Y7O', -- admin123
    'System Administrator',
    'active',
    'ADMIN001'
);

-- Assign Super Admin role to default admin
INSERT IGNORE INTO user_roles (id, user_id, role_id, assigned_by) VALUES (
    'ur001',
    '550e8400-e29b-41d4-a716-446655440000',
    'r001',
    '550e8400-e29b-41d4-a716-446655440000'
);

-- Sample content for testing
INSERT IGNORE INTO content_items (
    id,
    title, 
    description, 
    content_text, 
    type, 
    category_id, 
    required_level, 
    featured, 
    status,
    created_by
) VALUES 
(
    'content001',
    'Welcome to LOLC Activity Management System',
    'Introduction to the activity management platform',
    'This system helps you track and manage your daily activities, submit reports, and collaborate with your team. Please read through all available content to get familiar with the platform.',
    'article',
    'cat008',
    1,
    TRUE,
    'published',
    '550e8400-e29b-41d4-a716-446655440000'
),
(
    'content002',
    'Activity Submission Guidelines',
    'How to properly submit activities for approval',
    'When submitting activities, ensure all required fields are completed and provide detailed descriptions of your work. Activities will be reviewed by your immediate supervisor.',
    'document',
    'cat002',
    1,
    TRUE,
    'published',
    '550e8400-e29b-41d4-a716-446655440000'
),
(
    'content003',
    'LOLC Group Code of Conduct',
    'Company policies and ethical guidelines',
    'All employees must adhere to the highest standards of professional conduct. This document outlines the expected behavior and ethical guidelines for all LOLC Group employees.',
    'document',
    'cat009',
    1,
    FALSE,
    'published',
    '550e8400-e29b-41d4-a716-446655440000'
);

-- Insert audit log for system setup
INSERT IGNORE INTO audit_logs (
    id,
    action, 
    resource_type, 
    details, 
    ip_address
) VALUES (
    'audit001',
    'system_setup', 
    'database', 
    '{"message": "Initial database setup completed", "tables_created": 15, "default_data_inserted": true}',
    '127.0.0.1'
);
