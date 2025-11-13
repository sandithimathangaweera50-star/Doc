-- Migration: Organizational Hierarchy System
-- Date: 2025-11-13
-- Description: Implements comprehensive organizational hierarchy with teams, branches, regions, and zones

-- Create organizational structure tables

-- 1. Teams table - represents teams led by team leaders
CREATE TABLE IF NOT EXISTS teams (
    id VARCHAR(36) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    team_leader_id VARCHAR(36),
    branch_id VARCHAR(36),
    status ENUM('active', 'inactive') DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (team_leader_id) REFERENCES user_profiles(id) ON DELETE SET NULL,
    INDEX idx_teams_leader (team_leader_id),
    INDEX idx_teams_branch (branch_id),
    INDEX idx_teams_status (status)
);

-- 2. Branches table - represents branches managed by branch managers
CREATE TABLE IF NOT EXISTS branches (
    id VARCHAR(36) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    code VARCHAR(20) UNIQUE,
    address TEXT,
    branch_manager_id VARCHAR(36),
    regional_manager_id VARCHAR(36),
    zone_id VARCHAR(36),
    status ENUM('active', 'inactive') DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (branch_manager_id) REFERENCES user_profiles(id) ON DELETE SET NULL,
    FOREIGN KEY (regional_manager_id) REFERENCES user_profiles(id) ON DELETE SET NULL,
    INDEX idx_branches_manager (branch_manager_id),
    INDEX idx_branches_regional (regional_manager_id),
    INDEX idx_branches_zone (zone_id),
    INDEX idx_branches_code (code),
    INDEX idx_branches_status (status)
);

-- 3. Regions table - represents regions managed by regional managers
CREATE TABLE IF NOT EXISTS regions (
    id VARCHAR(36) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    code VARCHAR(20) UNIQUE,
    regional_manager_id VARCHAR(36),
    zonal_manager_id VARCHAR(36),
    status ENUM('active', 'inactive') DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (regional_manager_id) REFERENCES user_profiles(id) ON DELETE SET NULL,
    FOREIGN KEY (zonal_manager_id) REFERENCES user_profiles(id) ON DELETE SET NULL,
    INDEX idx_regions_manager (regional_manager_id),
    INDEX idx_regions_zonal (zonal_manager_id),
    INDEX idx_regions_code (code),
    INDEX idx_regions_status (status)
);

-- 4. Update zones table to include zonal manager
ALTER TABLE zones 
ADD COLUMN zonal_manager_id VARCHAR(36),
ADD COLUMN general_manager_id VARCHAR(36),
ADD COLUMN status ENUM('active', 'inactive') DEFAULT 'active',
ADD FOREIGN KEY (zonal_manager_id) REFERENCES user_profiles(id) ON DELETE SET NULL,
ADD FOREIGN KEY (general_manager_id) REFERENCES user_profiles(id) ON DELETE SET NULL,
ADD INDEX idx_zones_zonal_manager (zonal_manager_id),
ADD INDEX idx_zones_general_manager (general_manager_id),
ADD INDEX idx_zones_status (status);

-- 5. Update user_profiles table to include organizational hierarchy fields
ALTER TABLE user_profiles 
ADD COLUMN team_id VARCHAR(36),
ADD COLUMN branch_id VARCHAR(36),
ADD COLUMN region_id VARCHAR(36),
ADD COLUMN zone_id VARCHAR(36),
ADD COLUMN organizational_level ENUM('advisor', 'arsm', 'team_leader', 'branch_manager', 'regional_manager', 'zonal_manager', 'general_manager') DEFAULT 'advisor',
ADD COLUMN reports_to VARCHAR(36),
ADD FOREIGN KEY (team_id) REFERENCES teams(id) ON DELETE SET NULL,
ADD FOREIGN KEY (branch_id) REFERENCES branches(id) ON DELETE SET NULL,
ADD FOREIGN KEY (region_id) REFERENCES regions(id) ON DELETE SET NULL,
ADD FOREIGN KEY (zone_id) REFERENCES zones(id) ON DELETE SET NULL,
ADD FOREIGN KEY (reports_to) REFERENCES user_profiles(id) ON DELETE SET NULL,
ADD INDEX idx_user_profiles_team (team_id),
ADD INDEX idx_user_profiles_branch (branch_id),
ADD INDEX idx_user_profiles_region (region_id),
ADD INDEX idx_user_profiles_zone (zone_id),
ADD INDEX idx_user_profiles_level (organizational_level),
ADD INDEX idx_user_profiles_reports_to (reports_to);

-- 6. Add foreign key constraint to teams table for branch_id
ALTER TABLE teams 
ADD FOREIGN KEY (branch_id) REFERENCES branches(id) ON DELETE SET NULL;

-- 7. Add foreign key constraint to branches table for zone_id  
ALTER TABLE branches
ADD FOREIGN KEY (zone_id) REFERENCES zones(id) ON DELETE SET NULL;

-- 8. Create team_members junction table for explicit team membership
CREATE TABLE IF NOT EXISTS team_members (
    id VARCHAR(36) PRIMARY KEY,
    team_id VARCHAR(36) NOT NULL,
    user_id VARCHAR(36) NOT NULL,
    role ENUM('advisor', 'arsm', 'assistant') DEFAULT 'advisor',
    joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    status ENUM('active', 'inactive') DEFAULT 'active',
    FOREIGN KEY (team_id) REFERENCES teams(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES user_profiles(id) ON DELETE CASCADE,
    UNIQUE KEY unique_team_member (team_id, user_id),
    INDEX idx_team_members_team (team_id),
    INDEX idx_team_members_user (user_id),
    INDEX idx_team_members_role (role),
    INDEX idx_team_members_status (status)
);

-- 9. Create organizational hierarchy permissions
INSERT IGNORE INTO permissions (id, name, description, category) VALUES
('p038', 'hierarchy.view_own_team', 'View own team members and their activities', 'Hierarchy Management'),
('p039', 'hierarchy.view_branch_teams', 'View all teams within own branch', 'Hierarchy Management'),
('p040', 'hierarchy.view_region_branches', 'View all branches within own region', 'Hierarchy Management'),
('p041', 'hierarchy.view_zone_regions', 'View all regions within own zone', 'Hierarchy Management'),
('p042', 'hierarchy.view_all', 'View entire organizational hierarchy', 'Hierarchy Management'),
('p043', 'hierarchy.manage_teams', 'Manage teams and team assignments', 'Hierarchy Management'),
('p044', 'hierarchy.manage_branches', 'Manage branches and branch assignments', 'Hierarchy Management'),
('p045', 'hierarchy.manage_regions', 'Manage regions and regional assignments', 'Hierarchy Management'),
('p046', 'hierarchy.manage_zones', 'Manage zones and zonal assignments', 'Hierarchy Management'),
('p047', 'activities.approve_team', 'Approve activities for team members', 'Activity Management'),
('p048', 'activities.approve_branch', 'Approve activities for branch members', 'Activity Management'),
('p049', 'activities.approve_region', 'Approve activities for regional members', 'Activity Management'),
('p050', 'activities.approve_zone', 'Approve activities for zonal members', 'Activity Management');

-- 10. Create organizational roles with proper hierarchy levels
INSERT IGNORE INTO role_levels (id, level_number, name, description) VALUES
('rl007', 7, 'General Manager', 'Highest level with complete system access'),
('rl006', 6, 'Zonal Manager', 'Zone-level management with multi-regional oversight'),
('rl005', 5, 'Regional Manager', 'Regional-level management with multi-branch oversight'),
('rl004', 4, 'Branch Manager', 'Branch-level management with team oversight'),
('rl003', 3, 'Team Leader', 'Team leadership with advisor management'),
('rl002', 2, 'ARSM', 'Assistant Regional Sales Manager'),
('rl001', 1, 'Advisor', 'Front-line advisor role');

-- 11. Create organizational roles
INSERT IGNORE INTO roles (id, name, description, level_id, is_system_role) VALUES
('r007', 'General Manager', 'General Manager with complete organizational oversight', 'rl007', TRUE),
('r008', 'Zonal Manager', 'Zonal Manager with zone-wide oversight', 'rl006', TRUE),
('r009', 'Regional Manager', 'Regional Manager with regional oversight', 'rl005', TRUE),
('r010', 'Branch Manager', 'Branch Manager with branch-level oversight', 'rl004', TRUE),
('r011', 'Team Leader', 'Team Leader with team management responsibilities', 'rl003', TRUE),
('r012', 'ARSM', 'Assistant Regional Sales Manager', 'rl002', TRUE),
('r013', 'Advisor', 'Front-line advisor role', 'rl001', TRUE);

-- 12. Assign permissions to roles

-- General Manager - all permissions
INSERT IGNORE INTO role_permissions (id, role_id, permission_id) VALUES
('rp038', 'r007', 'p038'), ('rp039', 'r007', 'p039'), ('rp040', 'r007', 'p040'),
('rp041', 'r007', 'p041'), ('rp042', 'r007', 'p042'), ('rp043', 'r007', 'p043'),
('rp044', 'r007', 'p044'), ('rp045', 'r007', 'p045'), ('rp046', 'r007', 'p046'),
('rp047', 'r007', 'p047'), ('rp048', 'r007', 'p048'), ('rp049', 'r007', 'p049'),
('rp050', 'r007', 'p050');

-- Zonal Manager - zone level permissions
INSERT IGNORE INTO role_permissions (id, role_id, permission_id) VALUES
('rp051', 'r008', 'p038'), ('rp052', 'r008', 'p039'), ('rp053', 'r008', 'p040'),
('rp054', 'r008', 'p041'), ('rp055', 'r008', 'p043'), ('rp056', 'r008', 'p044'),
('rp057', 'r008', 'p045'), ('rp058', 'r008', 'p047'), ('rp059', 'r008', 'p048'),
('rp060', 'r008', 'p049'), ('rp061', 'r008', 'p050');

-- Regional Manager - regional level permissions
INSERT IGNORE INTO role_permissions (id, role_id, permission_id) VALUES
('rp062', 'r009', 'p038'), ('rp063', 'r009', 'p039'), ('rp064', 'r009', 'p040'),
('rp065', 'r009', 'p043'), ('rp066', 'r009', 'p044'), ('rp067', 'r009', 'p047'),
('rp068', 'r009', 'p048'), ('rp069', 'r009', 'p049');

-- Branch Manager - branch level permissions
INSERT IGNORE INTO role_permissions (id, role_id, permission_id) VALUES
('rp070', 'r010', 'p038'), ('rp071', 'r010', 'p039'), ('rp072', 'r010', 'p043'),
('rp073', 'r010', 'p047'), ('rp074', 'r010', 'p048');

-- Team Leader - team level permissions
INSERT IGNORE INTO role_permissions (id, role_id, permission_id) VALUES
('rp075', 'r011', 'p038'), ('rp076', 'r011', 'p043'), ('rp077', 'r011', 'p047');

-- ARSM - assistant level permissions
INSERT IGNORE INTO role_permissions (id, role_id, permission_id) VALUES
('rp078', 'r012', 'p038');

-- Advisor - basic permissions
INSERT IGNORE INTO role_permissions (id, role_id, permission_id) VALUES
('rp079', 'r013', 'p038');

-- 13. Update activity_logs table to include organizational context
ALTER TABLE activity_logs
ADD COLUMN team_id VARCHAR(36),
ADD COLUMN branch_id VARCHAR(36),
ADD COLUMN region_id VARCHAR(36),
ADD COLUMN zone_id VARCHAR(36),
ADD FOREIGN KEY (team_id) REFERENCES teams(id) ON DELETE SET NULL,
ADD FOREIGN KEY (branch_id) REFERENCES branches(id) ON DELETE SET NULL,
ADD FOREIGN KEY (region_id) REFERENCES regions(id) ON DELETE SET NULL,
ADD FOREIGN KEY (zone_id) REFERENCES zones(id) ON DELETE SET NULL,
ADD INDEX idx_activity_logs_team (team_id),
ADD INDEX idx_activity_logs_branch (branch_id),
ADD INDEX idx_activity_logs_region (region_id),
ADD INDEX idx_activity_logs_zone (zone_id);

-- 14. Create organizational hierarchy views for easy querying

-- View for team hierarchy
CREATE OR REPLACE VIEW team_hierarchy_view AS
SELECT 
    t.id as team_id,
    t.name as team_name,
    t.description as team_description,
    tl.id as team_leader_id,
    tl.full_name as team_leader_name,
    tl.email as team_leader_email,
    b.id as branch_id,
    b.name as branch_name,
    bm.id as branch_manager_id,
    bm.full_name as branch_manager_name,
    COUNT(tm.user_id) as team_member_count
FROM teams t
LEFT JOIN user_profiles tl ON t.team_leader_id = tl.id
LEFT JOIN branches b ON t.branch_id = b.id
LEFT JOIN user_profiles bm ON b.branch_manager_id = bm.id
LEFT JOIN team_members tm ON t.id = tm.team_id AND tm.status = 'active'
WHERE t.status = 'active'
GROUP BY t.id, t.name, t.description, tl.id, tl.full_name, tl.email, 
         b.id, b.name, bm.id, bm.full_name;

-- View for branch hierarchy
CREATE OR REPLACE VIEW branch_hierarchy_view AS
SELECT 
    b.id as branch_id,
    b.name as branch_name,
    b.code as branch_code,
    b.address as branch_address,
    bm.id as branch_manager_id,
    bm.full_name as branch_manager_name,
    bm.email as branch_manager_email,
    r.id as region_id,
    r.name as region_name,
    rm.id as regional_manager_id,
    rm.full_name as regional_manager_name,
    z.id as zone_id,
    z.name as zone_name,
    zm.id as zonal_manager_id,
    zm.full_name as zonal_manager_name,
    COUNT(DISTINCT t.id) as team_count,
    COUNT(DISTINCT tm.user_id) as total_members
FROM branches b
LEFT JOIN user_profiles bm ON b.branch_manager_id = bm.id
LEFT JOIN regions r ON b.regional_manager_id = r.regional_manager_id
LEFT JOIN user_profiles rm ON r.regional_manager_id = rm.id
LEFT JOIN zones z ON b.zone_id = z.id
LEFT JOIN user_profiles zm ON z.zonal_manager_id = zm.id
LEFT JOIN teams t ON b.id = t.branch_id AND t.status = 'active'
LEFT JOIN team_members tm ON t.id = tm.team_id AND tm.status = 'active'
WHERE b.status = 'active'
GROUP BY b.id, b.name, b.code, b.address, bm.id, bm.full_name, bm.email,
         r.id, r.name, rm.id, rm.full_name, z.id, z.name, zm.id, zm.full_name;

-- 15. Create indexes for performance optimization
CREATE INDEX idx_user_profiles_organizational_lookup ON user_profiles(organizational_level, status, zone_id, region_id, branch_id, team_id);
CREATE INDEX idx_activity_logs_organizational_lookup ON activity_logs(status, zone_id, region_id, branch_id, team_id, created_at);
CREATE INDEX idx_teams_branch_status ON teams(branch_id, status);
CREATE INDEX idx_branches_zone_status ON branches(zone_id, status);

-- Note: This migration creates a comprehensive organizational hierarchy system
-- that supports the structure shown in the provided diagram.
