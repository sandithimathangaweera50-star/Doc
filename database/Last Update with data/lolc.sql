-- phpMyAdmin SQL Dump
-- version 5.2.2
-- https://www.phpmyadmin.net/
--
-- Host: localhost:3306
-- Generation Time: Oct 31, 2025 at 10:33 AM
-- Server version: 10.6.23-MariaDB
-- PHP Version: 8.4.10

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `deltadev_lolc`
--

-- --------------------------------------------------------

--
-- Table structure for table `activity_categories`
--

CREATE TABLE `activity_categories` (
  `id` varchar(36) NOT NULL,
  `name` varchar(100) NOT NULL,
  `description` text DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='Dynamic activity categories for flexible workflow management';

--
-- Dumping data for table `activity_categories`
--

INSERT INTO `activity_categories` (`id`, `name`, `description`, `created_at`, `updated_at`) VALUES
('cat_new_business', 'New Business', 'Sales and business development activities', '2025-10-29 16:52:09', '2025-10-29 16:52:09'),
('cat_recruitment', 'Recruitment', 'Hiring and recruitment activities', '2025-10-29 16:52:09', '2025-10-29 16:52:09');

-- --------------------------------------------------------

--
-- Table structure for table `activity_comments`
--

CREATE TABLE `activity_comments` (
  `id` varchar(36) NOT NULL,
  `activity_id` varchar(36) NOT NULL,
  `user_id` varchar(36) NOT NULL,
  `comment` text NOT NULL,
  `is_internal` tinyint(1) DEFAULT 0 COMMENT 'Internal comments visible only to higher-level users',
  `created_at` timestamp NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='Stores comments on activities from higher-level users';

-- --------------------------------------------------------

--
-- Table structure for table `activity_logs`
--

CREATE TABLE `activity_logs` (
  `id` varchar(36) NOT NULL,
  `user_id` varchar(36) NOT NULL,
  `category` varchar(36) NOT NULL,
  `sub_task` varchar(100) NOT NULL,
  `title` varchar(200) NOT NULL,
  `description` text DEFAULT NULL,
  `notes` text DEFAULT NULL,
  `status` enum('draft','pending','approved','rejected') DEFAULT 'pending',
  `submitted_at` timestamp NULL DEFAULT NULL,
  `approved_at` timestamp NULL DEFAULT NULL,
  `rejected_at` timestamp NULL DEFAULT NULL,
  `approved_by` varchar(36) DEFAULT NULL,
  `rejection_reason` text DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `requires_approval` tinyint(1) DEFAULT 1 COMMENT 'Whether this activity requires approval',
  `current_approver_id` varchar(36) DEFAULT NULL COMMENT 'Current person who can approve',
  `approval_level` int(11) DEFAULT 0 COMMENT 'Current level in approval hierarchy',
  `escalation_history` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL COMMENT 'History of approvals and escalations' CHECK (json_valid(`escalation_history`))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `activity_notifications`
--

CREATE TABLE `activity_notifications` (
  `id` varchar(36) NOT NULL,
  `user_id` varchar(36) NOT NULL,
  `activity_id` varchar(36) NOT NULL,
  `type` enum('approval_required','approved','rejected','reminder') NOT NULL,
  `title` varchar(200) NOT NULL,
  `message` text NOT NULL,
  `read_status` tinyint(1) DEFAULT 0,
  `created_at` timestamp NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `activity_subtasks`
--

CREATE TABLE `activity_subtasks` (
  `id` varchar(36) NOT NULL,
  `category_id` varchar(36) NOT NULL,
  `name` varchar(100) NOT NULL,
  `description` text DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='Sub-tasks for each activity category';

--
-- Dumping data for table `activity_subtasks`
--

INSERT INTO `activity_subtasks` (`id`, `category_id`, `name`, `description`, `created_at`, `updated_at`) VALUES
('st_appointment', 'cat_new_business', 'Appointment', 'Client appointment scheduling and meetings', '2025-10-29 16:52:09', '2025-10-29 16:52:09'),
('st_bm_interview', 'cat_recruitment', 'BM Interview', 'Branch Manager interview', '2025-10-29 16:52:09', '2025-10-29 16:52:09'),
('st_code_created', 'cat_recruitment', 'Code Created', 'Employee code creation', '2025-10-29 16:52:09', '2025-10-29 16:52:09'),
('st_collection', 'cat_new_business', 'Collection Visit', 'Collection and payment follow-up', '2025-10-29 16:52:09', '2025-10-29 16:52:09'),
('st_followup', 'cat_new_business', 'Follow-up', 'Follow-up activities with prospects', '2025-10-29 16:52:09', '2025-10-29 16:52:09'),
('st_initial_discussion', 'cat_recruitment', 'Initial Discussion', 'First discussion with candidate', '2025-10-29 16:52:09', '2025-10-29 16:52:09'),
('st_ircsl', 'cat_recruitment', 'IRCSL', 'IRCSL process', '2025-10-29 16:52:09', '2025-10-29 16:52:09'),
('st_name_collected', 'cat_recruitment', 'Name Collected', 'Initial candidate identification', '2025-10-29 16:52:09', '2025-10-29 16:52:09'),
('st_need_analyze', 'cat_new_business', 'Need Analyze', 'Analyzing client needs', '2025-10-29 16:52:09', '2025-10-29 16:52:09'),
('st_presentation', 'cat_new_business', 'Presentation', 'Product or service presentation', '2025-10-29 16:52:09', '2025-10-29 16:52:09'),
('st_prospecting', 'cat_new_business', 'Prospecting', 'Initial prospecting activities', '2025-10-29 16:52:09', '2025-10-29 16:52:09'),
('st_zm_interview', 'cat_recruitment', 'ZM Interview', 'Zonal Manager interview', '2025-10-29 16:52:09', '2025-10-29 16:52:09');

-- --------------------------------------------------------

--
-- Table structure for table `activity_timeline_events`
--

CREATE TABLE `activity_timeline_events` (
  `id` varchar(36) NOT NULL,
  `activity_id` varchar(36) NOT NULL,
  `event_type` enum('created','submitted','approved','rejected','updated') NOT NULL,
  `description` text NOT NULL,
  `created_by` varchar(36) NOT NULL,
  `metadata` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`metadata`)),
  `created_at` timestamp NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `activity_zones`
--

CREATE TABLE `activity_zones` (
  `id` varchar(36) NOT NULL DEFAULT uuid(),
  `activity_id` varchar(36) NOT NULL,
  `zone_id` varchar(36) NOT NULL,
  `created_at` timestamp NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='Many-to-many relationship between activities and zones';

--
-- Dumping data for table `activity_zones`
--

INSERT INTO `activity_zones` (`id`, `activity_id`, `zone_id`, `created_at`) VALUES
('c8a7f39f-b5ab-11f0-9561-d8bbc1f8b2f5', 'activity_1761840985872_033pju1ki', 'zone1760132745650', '2025-10-30 16:16:25');

-- --------------------------------------------------------

--
-- Table structure for table `audit_logs`
--

CREATE TABLE `audit_logs` (
  `id` varchar(36) NOT NULL,
  `user_id` varchar(36) DEFAULT NULL,
  `action` varchar(100) NOT NULL,
  `resource_type` varchar(50) DEFAULT NULL,
  `resource_id` varchar(36) DEFAULT NULL,
  `details` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`details`)),
  `ip_address` varchar(45) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `audit_logs`
--

INSERT INTO `audit_logs` (`id`, `user_id`, `action`, `resource_type`, `resource_id`, `details`, `ip_address`, `created_at`) VALUES
('audit001', NULL, 'system_setup', 'database', NULL, '{\"message\": \"Initial database setup completed\", \"tables_created\": 14, \"default_data_inserted\": true}', '127.0.0.1', '2025-10-08 05:22:54');

-- --------------------------------------------------------

--
-- Table structure for table `content_categories`
--

CREATE TABLE `content_categories` (
  `id` varchar(36) NOT NULL,
  `name` varchar(100) NOT NULL,
  `description` text DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `content_categories`
--

INSERT INTO `content_categories` (`id`, `name`, `description`, `created_at`, `updated_at`) VALUES
('cat001', 'HR Policies', 'Human Resources policies and procedures', '2025-10-08 05:22:54', '2025-10-08 05:22:54'),
('cat002', 'Training', 'Training materials and educational content', '2025-10-10 21:21:05', '2025-10-10 21:21:05'),
('cat003', 'Compliances', 'Regulatory compliance and legal documents', '2025-10-08 05:22:54', '2025-10-09 20:05:20'),
('cat004', 'Finance', 'Financial reports and procedures', '2025-10-08 05:22:54', '2025-10-08 05:22:54'),
('cat005', 'Operations', 'Operational guidelines and procedures', '2025-10-08 05:22:54', '2025-10-08 05:22:54'),
('cat006', 'Technology', 'IT policies and technical documentation', '2025-10-10 21:21:05', '2025-10-10 21:21:05'),
('cat007', 'Marketing', 'Marketing materials and brand guidelines', '2025-10-10 21:21:05', '2025-10-10 21:21:05'),
('cat008', 'General', 'General company information and announcements', '2025-10-08 05:22:54', '2025-10-08 05:22:54'),
('cat009', 'LOLC Policies', 'LOLC Group specific policies and procedures', '2025-10-08 05:22:54', '2025-10-08 05:22:54'),
('cat010', 'Sales Materials', 'Sales training and reference materials', '2025-10-10 21:21:05', '2025-10-10 21:21:05');

-- --------------------------------------------------------

--
-- Table structure for table `content_items`
--

CREATE TABLE `content_items` (
  `id` varchar(36) NOT NULL,
  `title` varchar(255) NOT NULL,
  `description` text DEFAULT NULL,
  `content_text` longtext DEFAULT NULL,
  `content_url` varchar(500) DEFAULT NULL,
  `type` enum('document','video','article','report','image','link','other') NOT NULL,
  `category_id` varchar(36) DEFAULT NULL,
  `required_level` int(11) NOT NULL DEFAULT 1,
  `featured` tinyint(1) DEFAULT 0,
  `status` enum('draft','published','archived') DEFAULT 'published',
  `tags` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`tags`)),
  `estimated_read_time` int(11) DEFAULT NULL,
  `file_size` bigint(20) DEFAULT NULL,
  `mime_type` varchar(100) DEFAULT NULL,
  `created_by` varchar(36) DEFAULT NULL,
  `updated_by` varchar(36) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `file_data` longblob DEFAULT NULL,
  `file_name` varchar(255) DEFAULT NULL,
  `file_type` varchar(100) DEFAULT NULL,
  `blacklisted` tinyint(1) DEFAULT 0,
  `blacklisted_by` varchar(36) DEFAULT NULL,
  `blacklisted_at` timestamp NULL DEFAULT NULL,
  `blacklist_reason` text DEFAULT NULL,
  `zone_id` varchar(36) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `content_types`
--

CREATE TABLE `content_types` (
  `id` varchar(36) NOT NULL,
  `value` varchar(50) NOT NULL,
  `name` varchar(100) NOT NULL,
  `label` varchar(100) NOT NULL,
  `description` text DEFAULT NULL,
  `icon` varchar(50) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `content_types`
--

INSERT INTO `content_types` (`id`, `value`, `name`, `label`, `description`, `icon`, `created_at`, `updated_at`) VALUES
('ct-1', 'document', 'document', 'Document', 'Text documents, PDFs, etc.', 'FileText', '2025-10-10 04:40:31', '2025-10-10 04:40:31'),
('ct-2', 'video', 'video', 'Video', 'Video content and tutorials', 'Video', '2025-10-10 04:40:31', '2025-10-10 04:40:31'),
('ct-3', 'article', 'article', 'Article', 'Written articles and blog posts', 'BookOpen', '2025-10-10 04:40:31', '2025-10-10 04:40:31'),
('ct-4', 'report', 'report', 'Report', 'Reports and analytics', 'PieChart', '2025-10-10 04:40:31', '2025-10-10 04:40:31'),
('ct-5', 'image', 'image', 'Image', 'Images and graphics', 'Image', '2025-10-10 04:40:31', '2025-10-10 04:40:31'),
('ct-6', 'link', 'link', 'Link', 'External links and resources', 'Link', '2025-10-10 04:40:31', '2025-10-10 04:40:31'),
('ct-7', 'other', 'other', 'Other', 'Other types of content', 'File', '2025-10-10 04:40:31', '2025-10-10 04:40:31');

-- --------------------------------------------------------

--
-- Table structure for table `content_views`
--

CREATE TABLE `content_views` (
  `id` varchar(36) NOT NULL,
  `content_id` varchar(36) NOT NULL,
  `user_id` varchar(36) NOT NULL,
  `viewed_at` timestamp NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `content_zones`
--

CREATE TABLE `content_zones` (
  `id` varchar(36) NOT NULL,
  `content_id` varchar(36) NOT NULL,
  `zone_id` varchar(36) NOT NULL,
  `created_at` timestamp NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `migrations`
--

CREATE TABLE `migrations` (
  `id` int(11) NOT NULL,
  `migration_name` varchar(255) NOT NULL,
  `executed_at` timestamp NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `permissions`
--

CREATE TABLE `permissions` (
  `id` varchar(36) NOT NULL,
  `name` varchar(100) NOT NULL,
  `description` text DEFAULT NULL,
  `category` varchar(50) DEFAULT 'general',
  `created_at` timestamp NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `permissions`
--

INSERT INTO `permissions` (`id`, `name`, `description`, `category`, `created_at`) VALUES
('p001', 'user.create', 'Create new users', 'User Management', '2025-10-08 05:22:54'),
('p002', 'user.read', 'View user information', 'User Management', '2025-10-08 05:22:54'),
('p003', 'user.update', 'Update user information', 'User Management', '2025-10-08 05:22:54'),
('p004', 'user.delete', 'Delete users', 'User Management', '2025-10-08 05:22:54'),
('p005', 'user.manage', 'Full user management access', 'User Management', '2025-10-08 05:22:54'),
('p006', 'role.create', 'Create new roles', 'Role Management', '2025-10-08 05:22:54'),
('p007', 'role.read', 'View roles', 'Role Management', '2025-10-08 05:22:54'),
('p008', 'role.update', 'Update roles', 'Role Management', '2025-10-08 05:22:54'),
('p009', 'role.delete', 'Delete roles', 'Role Management', '2025-10-08 05:22:54'),
('p010', 'role.assign', 'Assign roles to users', 'Role Management', '2025-10-08 05:22:54'),
('p011', 'role.manage', 'Full role management access', 'Role Management', '2025-10-08 05:22:54'),
('p012', 'permission.create', 'Create permissions', 'Permission Management', '2025-10-08 05:22:54'),
('p013', 'permission.read', 'View permissions', 'Permission Management', '2025-10-08 05:22:54'),
('p014', 'permission.update', 'Update permissions', 'Permission Management', '2025-10-08 05:22:54'),
('p015', 'permission.delete', 'Delete permissions', 'Permission Management', '2025-10-08 05:22:54'),
('p016', 'permission.manage', 'Full permission management access', 'Permission Management', '2025-10-08 05:22:54'),
('p017', 'content.create', 'Create new content items', 'Content Management', '2025-10-08 05:22:54'),
('p018', 'content.read', 'View content items', 'Content Management', '2025-10-08 05:22:54'),
('p019', 'content.update', 'Update content items', 'Content Management', '2025-10-08 05:22:54'),
('p020', 'content.delete', 'Delete content items', 'Content Management', '2025-10-08 05:22:54'),
('p021', 'content.manage', 'Full content management access', 'Content Management', '2025-10-08 05:22:54'),
('p022', 'activity.create', 'Create activities', 'Activity Management', '2025-10-08 05:22:54'),
('p023', 'activity.read', 'View activities', 'Activity Management', '2025-10-08 05:22:54'),
('p024', 'activity.update', 'Update own activities', 'Activity Management', '2025-10-08 05:22:54'),
('p025', 'activity.delete', 'Delete own activities', 'Activity Management', '2025-10-08 05:22:54'),
('p026', 'activity.approve', 'Approve team activities', 'Activity Management', '2025-10-08 05:22:54'),
('p027', 'activity.reject', 'Reject team activities', 'Activity Management', '2025-10-08 05:22:54'),
('p028', 'activity.view_team', 'View team activities', 'Activity Management', '2025-10-08 05:22:54'),
('p029', 'activity.view_all', 'View all activities', 'Activity Management', '2025-10-08 05:22:54'),
('p030', 'admin.manage', 'Full administrative access', 'System Administration', '2025-10-08 05:22:54'),
('p031', 'settings.manage', 'Manage system settings', 'System Administration', '2025-10-08 05:22:54'),
('p032', 'notifications.manage', 'Manage notifications', 'System Administration', '2025-10-08 05:22:54'),
('p033', 'audit.read', 'View audit logs', 'System Administration', '2025-10-08 05:22:54'),
('p034', 'reports.view', 'View reports', 'Reports', '2025-10-08 05:22:54'),
('p035', 'reports.create', 'Create custom reports', 'Reports', '2025-10-08 05:22:54'),
('p036', 'analytics.view', 'View analytics', 'Analytics', '2025-10-08 05:22:54'),
('p037', 'zones.manage', 'Manage zones and zone assignments', 'Zone Management', '2025-10-10 21:21:06');

-- --------------------------------------------------------

--
-- Table structure for table `roles`
--

CREATE TABLE `roles` (
  `id` varchar(36) NOT NULL,
  `name` varchar(100) NOT NULL,
  `description` text DEFAULT NULL,
  `level_id` varchar(36) DEFAULT NULL,
  `is_system_role` tinyint(1) DEFAULT 0,
  `created_at` timestamp NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `roles`
--

INSERT INTO `roles` (`id`, `name`, `description`, `level_id`, `is_system_role`, `created_at`, `updated_at`) VALUES
('0806ae50-a444-11f0-b49d-d8bbc1f8b2f5', 'Debug Role With Permissions', 'Testing permission insertion with debugging', 'rl002', 0, '2025-10-08 12:40:54', '2025-10-08 12:40:54'),
('241b11d8-a443-11f0-b49d-d8bbc1f8b2f5', 'Debug Role Test', 'Testing with debug', 'rl002', 0, '2025-10-08 12:34:32', '2025-10-08 12:34:32'),
('340edcc8-a444-11f0-b49d-d8bbc1f8b2f5', 'Final Debug Role', 'Final test of permission insertion', 'rl002', 0, '2025-10-08 12:42:08', '2025-10-08 12:42:08'),
('58c2f7f8-a442-11f0-b49d-d8bbc1f8b2f5', 'Final Test Role', 'Final test with permissions', 'rl003', 0, '2025-10-08 12:28:51', '2025-10-08 12:28:51'),
('69e554e4-a43e-11f0-b49d-d8bbc1f8b2f5', 'Test Role Manager', 'Test role with permissions', 'rl003', 0, '2025-10-08 12:00:42', '2025-10-08 12:00:42'),
('6da23e0b-a443-11f0-b49d-d8bbc1f8b2f5', 'Permission Test Role', 'Testing permission database insertion', 'rl003', 0, '2025-10-08 12:36:35', '2025-10-08 12:36:35'),
('789edc3c-a440-11f0-b49d-d8bbc1f8b2f5', 'test', 'test', 'rl002', 0, '2025-10-08 12:15:25', '2025-10-08 12:15:25'),
('9e6696ee-a441-11f0-b49d-d8bbc1f8b2f5', 'Test Permissions Role', 'Testing permission linking', 'rl002', 0, '2025-10-08 12:23:38', '2025-10-08 12:23:38'),
('c96f24c0-a440-11f0-b49d-d8bbc1f8b2f5', 'Debug Test Role', 'Test role for debugging permissions', 'rl002', 0, '2025-10-08 12:17:41', '2025-10-08 12:17:41'),
('ddae10e8-a443-11f0-b49d-d8bbc1f8b2f5', 'Simple Test Role', 'Testing without permissions', 'rl003', 0, '2025-10-08 12:39:43', '2025-10-08 12:39:43'),
('r001', 'Super Admin', 'System administrator with full access', 'rl999', 1, '2025-10-08 05:22:54', '2025-10-08 05:22:54'),
('r002', 'Administrator', 'Site administrator', 'f91f8444-a421-11f0-b49d-d8bbc1f8b2f5', 1, '2025-10-08 05:22:54', '2025-10-30 22:11:14'),
('r003', 'Manager', 'Department manager', 'rl005', 0, '2025-10-08 05:22:54', '2025-10-08 05:22:54'),
('r004', 'Team Lead', 'Team leader', 'rl004', 0, '2025-10-08 05:22:54', '2025-10-08 05:22:54'),
('r005', 'Senior Employee', 'Senior employee', 'rl003', 0, '2025-10-08 05:22:54', '2025-10-08 05:22:54'),
('r006', 'Employee', 'Regular employee', 'rl002', 0, '2025-10-08 05:22:54', '2025-10-08 05:22:54'),
('r007', 'Trainee', 'New employee or trainee', 'rl001', 0, '2025-10-08 05:22:54', '2025-10-08 05:22:54'),
('r008', 'Advisor', 'Sales advisor role', 'rl001', 0, '2025-10-08 05:22:54', '2025-10-08 05:22:54'),
('r009', 'Leader', 'Team leader role', 'rl003', 0, '2025-10-08 05:22:54', '2025-10-08 05:22:54'),
('r010', 'Branch Manager', 'Branch manager role', 'rl005', 0, '2025-10-08 05:22:54', '2025-10-08 05:22:54'),
('r011', 'Zonal Manager', 'Zonal manager role', 'rl007', 0, '2025-10-08 05:22:54', '2025-10-08 05:22:54'),
('r012', 'Content Manager', 'Content management role', 'rl004', 0, '2025-10-08 05:22:54', '2025-10-08 05:22:54');

-- --------------------------------------------------------

--
-- Table structure for table `role_levels`
--

CREATE TABLE `role_levels` (
  `id` varchar(36) NOT NULL,
  `level_number` int(11) NOT NULL,
  `name` varchar(100) NOT NULL,
  `description` text DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `role_levels`
--

INSERT INTO `role_levels` (`id`, `level_number`, `name`, `description`, `created_at`, `updated_at`) VALUES
('f91f8444-a421-11f0-b49d-d8bbc1f8b2f5', 10, '10', '1', '2025-10-08 08:37:06', '2025-10-08 08:37:06'),
('rl001', 1, 'Level 1 - Updated', 'Updated description', '2025-10-08 05:22:54', '2025-10-09 09:49:56'),
('rl002', 2, 'Level 2 - Standard', 'Standard access level for regular employees', '2025-10-08 05:22:54', '2025-10-08 05:22:54'),
('rl003', 3, 'Level 3 - Senior', 'Senior access level for experienced employees', '2025-10-08 05:22:54', '2025-10-08 05:22:54'),
('rl004', 4, 'Level 4 - Team Lead', 'Team lead access level', '2025-10-08 05:22:54', '2025-10-08 05:22:54'),
('rl005', 5, 'Level 5 - Management', 'Management level access', '2025-10-08 05:22:54', '2025-10-08 05:22:54'),
('rl006', 6, 'Level 6 - Senior Management', 'Senior management access', '2025-10-08 05:22:54', '2025-10-08 05:22:54'),
('rl007', 7, 'Level 7 - Executive', 'Executive level access', '2025-10-08 05:22:54', '2025-10-08 05:22:54'),
('rl008', 8, 'Level 8 - Director', 'Director level access', '2025-10-08 05:22:54', '2025-10-08 05:22:54'),
('rl009', 9, 'Level 9 - C-Level', 'C-Level executive access', '2025-10-08 05:22:54', '2025-10-08 05:22:54'),
('rl999', 999999, 'Super Admin', 'Full system access', '2025-10-08 05:22:54', '2025-10-08 05:22:54');

-- --------------------------------------------------------

--
-- Table structure for table `role_permissions`
--

CREATE TABLE `role_permissions` (
  `id` varchar(36) NOT NULL,
  `role_id` varchar(36) NOT NULL,
  `permission_id` varchar(36) NOT NULL,
  `created_at` timestamp NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `role_permissions`
--

INSERT INTO `role_permissions` (`id`, `role_id`, `permission_id`, `created_at`) VALUES
('rp001', 'r001', 'p001', '2025-10-08 05:22:54'),
('rp002', 'r001', 'p002', '2025-10-08 05:22:54'),
('rp003', 'r001', 'p003', '2025-10-08 05:22:54'),
('rp004', 'r001', 'p004', '2025-10-08 05:22:54'),
('rp005', 'r001', 'p005', '2025-10-08 05:22:54'),
('rp006', 'r001', 'p006', '2025-10-08 05:22:54'),
('rp007', 'r001', 'p007', '2025-10-08 05:22:54'),
('rp008', 'r001', 'p008', '2025-10-08 05:22:54'),
('rp009', 'r001', 'p009', '2025-10-08 05:22:54'),
('rp010', 'r001', 'p010', '2025-10-08 05:22:54'),
('rp011', 'r001', 'p011', '2025-10-08 05:22:54'),
('rp012', 'r001', 'p012', '2025-10-08 05:22:54'),
('rp013', 'r001', 'p013', '2025-10-08 05:22:54'),
('rp014', 'r001', 'p014', '2025-10-08 05:22:54'),
('rp015', 'r001', 'p015', '2025-10-08 05:22:54'),
('rp016', 'r001', 'p016', '2025-10-08 05:22:54'),
('rp017', 'r001', 'p017', '2025-10-08 05:22:54'),
('rp018', 'r001', 'p018', '2025-10-08 05:22:54'),
('rp019', 'r001', 'p019', '2025-10-08 05:22:54'),
('rp020', 'r001', 'p020', '2025-10-08 05:22:54'),
('rp021', 'r001', 'p021', '2025-10-08 05:22:54'),
('rp022', 'r001', 'p022', '2025-10-08 05:22:54'),
('rp023', 'r001', 'p023', '2025-10-08 05:22:54'),
('rp024', 'r001', 'p024', '2025-10-08 05:22:54'),
('rp025', 'r001', 'p025', '2025-10-08 05:22:54'),
('rp026', 'r001', 'p026', '2025-10-08 05:22:54'),
('rp027', 'r001', 'p027', '2025-10-08 05:22:54'),
('rp028', 'r001', 'p028', '2025-10-08 05:22:54'),
('rp029', 'r001', 'p029', '2025-10-08 05:22:54'),
('rp030', 'r001', 'p030', '2025-10-08 05:22:54'),
('rp031', 'r001', 'p031', '2025-10-08 05:22:54'),
('rp032', 'r001', 'p032', '2025-10-08 05:22:54'),
('rp033', 'r001', 'p033', '2025-10-08 05:22:54'),
('rp034', 'r001', 'p034', '2025-10-08 05:22:54'),
('rp035', 'r001', 'p035', '2025-10-08 05:22:54'),
('rp036', 'r001', 'p036', '2025-10-08 05:22:54'),
('rp037', 'r001', 'p037', '2025-10-10 21:21:06'),
('rp1761862274946_a0h985v2h', 'r002', 'p003', '2025-10-30 22:11:14'),
('rp1761862274946_f7g1sjan7', 'r002', 'p002', '2025-10-30 22:11:14'),
('rp1761862274946_oquehewhc', 'r002', 'p036', '2025-10-30 22:11:14'),
('rp1761862274947_4q738gvbv', 'r002', 'p022', '2025-10-30 22:11:14'),
('rp1761862274947_4t0u4bru6', 'r002', 'p026', '2025-10-30 22:11:14'),
('rp1761862274947_ue21l2sm0', 'r002', 'p025', '2025-10-30 22:11:14'),
('rp1761862274948_7r216ckvm', 'r002', 'p027', '2025-10-30 22:11:14'),
('rp1761862274948_pel752flm', 'r002', 'p023', '2025-10-30 22:11:14'),
('rp1761862274949_c79nqibqt', 'r002', 'p028', '2025-10-30 22:11:14'),
('rp1761862274949_cykis4avs', 'r002', 'p010', '2025-10-30 22:11:14'),
('rp1761862274949_e4c0by92u', 'r002', 'p006', '2025-10-30 22:11:14'),
('rp1761862274949_f0hkplzw6', 'r002', 'p009', '2025-10-30 22:11:14'),
('rp1761862274949_k5i0p0jsj', 'r002', 'p024', '2025-10-30 22:11:14'),
('rp1761862274949_w026gyt0c', 'r002', 'p029', '2025-10-30 22:11:14'),
('rp1761862274950_1flvpz7be', 'r002', 'p007', '2025-10-30 22:11:14'),
('rp1761862274950_1pxq4xcu7', 'r002', 'p011', '2025-10-30 22:11:14'),
('rp1761862274950_5686fdi6b', 'r002', 'p034', '2025-10-30 22:11:14'),
('rp1761862274950_mwtgaqpgg', 'r002', 'p015', '2025-10-30 22:11:14'),
('rp1761862274950_pr4fvs4ol', 'r002', 'p012', '2025-10-30 22:11:14'),
('rp1761862274950_r43urb9q7', 'r002', 'p008', '2025-10-30 22:11:14'),
('rp1761862274950_yi0oy044x', 'r002', 'p035', '2025-10-30 22:11:14'),
('rp1761862274951_77rdps6j0', 'r002', 'p013', '2025-10-30 22:11:14'),
('rp1761862274951_b4ab7cz7c', 'r002', 'p020', '2025-10-30 22:11:14'),
('rp1761862274951_iog9gdwbq', 'r002', 'p016', '2025-10-30 22:11:14'),
('rp1761862274951_lat2gu7zl', 'r002', 'p017', '2025-10-30 22:11:14'),
('rp1761862274951_mlpjn22v4', 'r002', 'p014', '2025-10-30 22:11:14'),
('rp1761862274952_5f1ahfw4z', 'r002', 'p018', '2025-10-30 22:11:14'),
('rp1761862274952_etv5vg8w6', 'r002', 'p032', '2025-10-30 22:11:14'),
('rp1761862274952_hui0hzy8m', 'r002', 'p030', '2025-10-30 22:11:14'),
('rp1761862274952_k965wnazw', 'r002', 'p021', '2025-10-30 22:11:14'),
('rp1761862274952_marzumde1', 'r002', 'p033', '2025-10-30 22:11:14'),
('rp1761862274952_wusflaz9w', 'r002', 'p019', '2025-10-30 22:11:14'),
('rp1761862274953_wgt0afpgz', 'r002', 'p031', '2025-10-30 22:11:14'),
('rp200', 'r008', 'p022', '2025-10-10 21:21:05'),
('rp201', 'r008', 'p023', '2025-10-10 21:21:05'),
('rp202', 'r008', 'p024', '2025-10-10 21:21:05'),
('rp203', 'r008', 'p018', '2025-10-10 21:21:05'),
('rp300', 'r009', 'p022', '2025-10-10 21:21:05'),
('rp301', 'r009', 'p023', '2025-10-10 21:21:05'),
('rp302', 'r009', 'p024', '2025-10-10 21:21:05'),
('rp303', 'r009', 'p026', '2025-10-10 21:21:05'),
('rp304', 'r009', 'p027', '2025-10-10 21:21:05'),
('rp305', 'r009', 'p028', '2025-10-10 21:21:05'),
('rp306', 'r009', 'p018', '2025-10-10 21:21:05'),
('rp307', 'r009', 'p017', '2025-10-10 21:21:05'),
('rp400', 'r010', 'p022', '2025-10-10 21:21:05'),
('rp401', 'r010', 'p023', '2025-10-10 21:21:05'),
('rp402', 'r010', 'p024', '2025-10-10 21:21:05'),
('rp403', 'r010', 'p025', '2025-10-10 21:21:05'),
('rp404', 'r010', 'p026', '2025-10-10 21:21:05'),
('rp405', 'r010', 'p027', '2025-10-10 21:21:05'),
('rp406', 'r010', 'p028', '2025-10-10 21:21:05'),
('rp407', 'r010', 'p018', '2025-10-10 21:21:05'),
('rp408', 'r010', 'p017', '2025-10-10 21:21:05'),
('rp409', 'r010', 'p019', '2025-10-10 21:21:05'),
('rp410', 'r010', 'p002', '2025-10-10 21:21:05'),
('rp411', 'r010', 'p034', '2025-10-10 21:21:05'),
('rp500', 'r011', 'p022', '2025-10-10 21:21:05'),
('rp501', 'r011', 'p023', '2025-10-10 21:21:05'),
('rp502', 'r011', 'p024', '2025-10-10 21:21:05'),
('rp503', 'r011', 'p025', '2025-10-10 21:21:05'),
('rp504', 'r011', 'p026', '2025-10-10 21:21:05'),
('rp505', 'r011', 'p027', '2025-10-10 21:21:05'),
('rp506', 'r011', 'p028', '2025-10-10 21:21:05'),
('rp507', 'r011', 'p029', '2025-10-10 21:21:05'),
('rp508', 'r011', 'p018', '2025-10-10 21:21:05'),
('rp509', 'r011', 'p017', '2025-10-10 21:21:05'),
('rp510', 'r011', 'p019', '2025-10-10 21:21:05'),
('rp511', 'r011', 'p002', '2025-10-10 21:21:05'),
('rp512', 'r011', 'p003', '2025-10-10 21:21:05'),
('rp513', 'r011', 'p034', '2025-10-10 21:21:05'),
('rp514', 'r011', 'p036', '2025-10-10 21:21:05'),
('rp600', 'r012', 'p017', '2025-10-10 21:21:05'),
('rp601', 'r012', 'p018', '2025-10-10 21:21:05'),
('rp602', 'r012', 'p019', '2025-10-10 21:21:05'),
('rp603', 'r012', 'p020', '2025-10-10 21:21:05'),
('rp604', 'r012', 'p021', '2025-10-10 21:21:05'),
('rp605', 'r012', 'p023', '2025-10-10 21:21:05'),
('rp606', 'r012', 'p034', '2025-10-10 21:21:05');

-- --------------------------------------------------------

--
-- Table structure for table `system_settings`
--

CREATE TABLE `system_settings` (
  `id` varchar(36) NOT NULL,
  `auto_approval_enabled` tinyint(1) DEFAULT 0,
  `approval_required_roles` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`approval_required_roles`)),
  `notification_settings` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`notification_settings`)),
  `activity_deadline_hours` int(11) DEFAULT 24,
  `created_at` timestamp NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `system_settings`
--

INSERT INTO `system_settings` (`id`, `auto_approval_enabled`, `approval_required_roles`, `notification_settings`, `activity_deadline_hours`, `created_at`, `updated_at`) VALUES
('settings001', 0, '[\"advisor\", \"leader\"]', '{\"push_notifications\": true, \"email_notifications\": true, \"approval_notifications\": true}', 24, '2025-10-08 05:22:54', '2025-10-08 05:22:54');

-- --------------------------------------------------------

--
-- Table structure for table `user_profiles`
--

CREATE TABLE `user_profiles` (
  `id` varchar(36) NOT NULL,
  `email` varchar(255) NOT NULL,
  `password_hash` varchar(255) NOT NULL,
  `full_name` varchar(255) DEFAULT NULL,
  `avatar_url` varchar(500) DEFAULT NULL,
  `status` enum('active','inactive','suspended') DEFAULT 'active',
  `last_login` timestamp NULL DEFAULT NULL,
  `manager_id` varchar(36) DEFAULT NULL,
  `branch` varchar(100) DEFAULT NULL,
  `zone` varchar(100) DEFAULT NULL,
  `employee_code` varchar(50) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `user_profiles`
--

INSERT INTO `user_profiles` (`id`, `email`, `password_hash`, `full_name`, `avatar_url`, `status`, `last_login`, `manager_id`, `branch`, `zone`, `employee_code`, `created_at`, `updated_at`) VALUES
('550e8400-e29b-41d4-a716-446655440000', 'admin@test.com', '$argon2id$v=19$m=19456,t=2,p=1$m8WjQmRDOE62ZePV/CNGWA$Rak5dHoltuswMyUcEC5TmvkES1e3vSEYdMlO7R7pkd8', 'System Administrator', NULL, 'active', NULL, NULL, NULL, NULL, NULL, '2025-10-08 08:17:23', '2025-10-31 04:51:46');

-- --------------------------------------------------------

--
-- Table structure for table `user_roles`
--

CREATE TABLE `user_roles` (
  `id` varchar(36) NOT NULL,
  `user_id` varchar(36) NOT NULL,
  `role_id` varchar(36) NOT NULL,
  `assigned_by` varchar(36) DEFAULT NULL,
  `assigned_at` timestamp NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `user_roles`
--

INSERT INTO `user_roles` (`id`, `user_id`, `role_id`, `assigned_by`, `assigned_at`) VALUES
('ur1761886306631', '550e8400-e29b-41d4-a716-446655440000', 'r001', NULL, '2025-10-31 04:51:46');

-- --------------------------------------------------------

--
-- Table structure for table `user_zones`
--

CREATE TABLE `user_zones` (
  `id` varchar(36) NOT NULL,
  `user_id` varchar(36) NOT NULL,
  `zone_id` varchar(36) NOT NULL,
  `assigned_at` timestamp NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `user_zones`
--

INSERT INTO `user_zones` (`id`, `user_id`, `zone_id`, `assigned_at`) VALUES
('uz1760134090231_v7zmx33md', '550e8400-e29b-41d4-a716-446655440000', 'zone001', '2025-10-10 22:08:10'),
('uz1760134090235_h16661yz0', '550e8400-e29b-41d4-a716-446655440000', 'zone003', '2025-10-10 22:08:10'),
('uz1760134090239_c7nmg33ua', '550e8400-e29b-41d4-a716-446655440000', 'zone005', '2025-10-10 22:08:10'),
('uz1760134090241_pa2vm0m0s', '550e8400-e29b-41d4-a716-446655440000', 'zone1760132745650', '2025-10-10 22:08:10'),
('uz1760134090245_rv3uap0oq', '550e8400-e29b-41d4-a716-446655440000', 'zone002', '2025-10-10 22:08:10');

-- --------------------------------------------------------

--
-- Table structure for table `zones`
--

CREATE TABLE `zones` (
  `id` varchar(36) NOT NULL,
  `name` varchar(100) NOT NULL,
  `description` text DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `zones`
--

INSERT INTO `zones` (`id`, `name`, `description`, `created_at`, `updated_at`) VALUES
('zone001', 'General', 'General zone for all users', '2025-10-10 21:21:06', '2025-10-10 21:21:06'),
('zone002', 'Managements', 'Management zone for managerial content', '2025-10-10 21:21:06', '2025-10-30 20:56:59'),
('zone003', 'HR', 'Human Resources zone', '2025-10-10 21:21:06', '2025-10-10 21:21:06'),
('zone005', 'IT', 'Information Technology zone', '2025-10-10 21:21:06', '2025-10-10 21:21:06'),
('zone1760132745650', 'Test', 'Test', '2025-10-10 21:45:45', '2025-10-30 22:10:24');

--
-- Indexes for dumped tables
--

--
-- Indexes for table `activity_categories`
--
ALTER TABLE `activity_categories`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `name` (`name`),
  ADD KEY `idx_activity_categories_name` (`name`);

--
-- Indexes for table `activity_comments`
--
ALTER TABLE `activity_comments`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_activity_comments_activity` (`activity_id`),
  ADD KEY `idx_activity_comments_user` (`user_id`),
  ADD KEY `idx_activity_comments_created` (`created_at`);

--
-- Indexes for table `activity_logs`
--
ALTER TABLE `activity_logs`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_activity_logs_user` (`user_id`),
  ADD KEY `idx_activity_logs_status` (`status`),
  ADD KEY `idx_activity_logs_category` (`category`),
  ADD KEY `idx_activity_logs_submitted` (`submitted_at`),
  ADD KEY `idx_activity_logs_approved_by` (`approved_by`);

--
-- Indexes for table `activity_notifications`
--
ALTER TABLE `activity_notifications`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_activity_notifications_user` (`user_id`),
  ADD KEY `idx_activity_notifications_activity` (`activity_id`),
  ADD KEY `idx_activity_notifications_read` (`read_status`),
  ADD KEY `idx_activity_notifications_created` (`created_at`);

--
-- Indexes for table `activity_subtasks`
--
ALTER TABLE `activity_subtasks`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `unique_category_subtask` (`category_id`,`name`),
  ADD KEY `idx_activity_subtasks_category` (`category_id`),
  ADD KEY `idx_activity_subtasks_name` (`name`);

--
-- Indexes for table `activity_timeline_events`
--
ALTER TABLE `activity_timeline_events`
  ADD PRIMARY KEY (`id`),
  ADD KEY `created_by` (`created_by`),
  ADD KEY `idx_activity_timeline_activity` (`activity_id`),
  ADD KEY `idx_activity_timeline_created` (`created_at`);

--
-- Indexes for table `activity_zones`
--
ALTER TABLE `activity_zones`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `unique_activity_zone` (`activity_id`,`zone_id`),
  ADD KEY `idx_activity_zones_activity` (`activity_id`),
  ADD KEY `idx_activity_zones_zone` (`zone_id`);

--
-- Indexes for table `audit_logs`
--
ALTER TABLE `audit_logs`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_audit_logs_user` (`user_id`),
  ADD KEY `idx_audit_logs_action` (`action`),
  ADD KEY `idx_audit_logs_resource` (`resource_type`,`resource_id`),
  ADD KEY `idx_audit_logs_created` (`created_at`);

--
-- Indexes for table `content_categories`
--
ALTER TABLE `content_categories`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `name` (`name`);

--
-- Indexes for table `content_items`
--
ALTER TABLE `content_items`
  ADD PRIMARY KEY (`id`),
  ADD KEY `updated_by` (`updated_by`),
  ADD KEY `idx_content_items_type` (`type`),
  ADD KEY `idx_content_items_category` (`category_id`),
  ADD KEY `idx_content_items_level` (`required_level`),
  ADD KEY `idx_content_items_status` (`status`),
  ADD KEY `idx_content_items_featured` (`featured`),
  ADD KEY `idx_content_items_created_by` (`created_by`),
  ADD KEY `blacklisted_by` (`blacklisted_by`),
  ADD KEY `zone_id` (`zone_id`);

--
-- Indexes for table `content_types`
--
ALTER TABLE `content_types`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `value` (`value`),
  ADD KEY `idx_content_types_value` (`value`);

--
-- Indexes for table `content_views`
--
ALTER TABLE `content_views`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `unique_content_view` (`content_id`,`user_id`),
  ADD KEY `idx_content_views_content` (`content_id`),
  ADD KEY `idx_content_views_user` (`user_id`);

--
-- Indexes for table `content_zones`
--
ALTER TABLE `content_zones`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `unique_content_zone` (`content_id`,`zone_id`),
  ADD KEY `idx_content_zones_content` (`content_id`),
  ADD KEY `idx_content_zones_zone` (`zone_id`);

--
-- Indexes for table `migrations`
--
ALTER TABLE `migrations`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `migration_name` (`migration_name`),
  ADD KEY `idx_migrations_name` (`migration_name`);

--
-- Indexes for table `permissions`
--
ALTER TABLE `permissions`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `name` (`name`),
  ADD KEY `idx_permissions_category` (`category`);

--
-- Indexes for table `roles`
--
ALTER TABLE `roles`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `name` (`name`),
  ADD KEY `idx_roles_level` (`level_id`);

--
-- Indexes for table `role_levels`
--
ALTER TABLE `role_levels`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `level_number` (`level_number`),
  ADD KEY `idx_role_levels_number` (`level_number`);

--
-- Indexes for table `role_permissions`
--
ALTER TABLE `role_permissions`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `unique_role_permission` (`role_id`,`permission_id`),
  ADD KEY `idx_role_permissions_role` (`role_id`),
  ADD KEY `idx_role_permissions_permission` (`permission_id`);

--
-- Indexes for table `system_settings`
--
ALTER TABLE `system_settings`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `user_profiles`
--
ALTER TABLE `user_profiles`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `email` (`email`),
  ADD UNIQUE KEY `employee_code` (`employee_code`),
  ADD KEY `idx_user_profiles_email` (`email`),
  ADD KEY `idx_user_profiles_status` (`status`),
  ADD KEY `idx_user_profiles_manager` (`manager_id`),
  ADD KEY `idx_user_profiles_employee_code` (`employee_code`);

--
-- Indexes for table `user_roles`
--
ALTER TABLE `user_roles`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `unique_user_role` (`user_id`,`role_id`),
  ADD KEY `assigned_by` (`assigned_by`),
  ADD KEY `idx_user_roles_user` (`user_id`),
  ADD KEY `idx_user_roles_role` (`role_id`);

--
-- Indexes for table `user_zones`
--
ALTER TABLE `user_zones`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `unique_user_zone` (`user_id`,`zone_id`),
  ADD KEY `idx_user_zones_user` (`user_id`),
  ADD KEY `idx_user_zones_zone` (`zone_id`);

--
-- Indexes for table `zones`
--
ALTER TABLE `zones`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `name` (`name`),
  ADD KEY `idx_zones_name` (`name`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `migrations`
--
ALTER TABLE `migrations`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `activity_logs`
--
ALTER TABLE `activity_logs`
  ADD CONSTRAINT `activity_logs_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `user_profiles` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `activity_logs_ibfk_2` FOREIGN KEY (`approved_by`) REFERENCES `user_profiles` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `activity_notifications`
--
ALTER TABLE `activity_notifications`
  ADD CONSTRAINT `activity_notifications_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `user_profiles` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `activity_notifications_ibfk_2` FOREIGN KEY (`activity_id`) REFERENCES `activity_logs` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `activity_subtasks`
--
ALTER TABLE `activity_subtasks`
  ADD CONSTRAINT `activity_subtasks_ibfk_1` FOREIGN KEY (`category_id`) REFERENCES `activity_categories` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `activity_timeline_events`
--
ALTER TABLE `activity_timeline_events`
  ADD CONSTRAINT `activity_timeline_events_ibfk_1` FOREIGN KEY (`activity_id`) REFERENCES `activity_logs` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `activity_timeline_events_ibfk_2` FOREIGN KEY (`created_by`) REFERENCES `user_profiles` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `audit_logs`
--
ALTER TABLE `audit_logs`
  ADD CONSTRAINT `audit_logs_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `user_profiles` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `content_items`
--
ALTER TABLE `content_items`
  ADD CONSTRAINT `content_items_ibfk_1` FOREIGN KEY (`category_id`) REFERENCES `content_categories` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `content_items_ibfk_2` FOREIGN KEY (`created_by`) REFERENCES `user_profiles` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `content_items_ibfk_3` FOREIGN KEY (`updated_by`) REFERENCES `user_profiles` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `content_items_ibfk_4` FOREIGN KEY (`blacklisted_by`) REFERENCES `user_profiles` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `content_items_ibfk_5` FOREIGN KEY (`zone_id`) REFERENCES `zones` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `content_views`
--
ALTER TABLE `content_views`
  ADD CONSTRAINT `content_views_ibfk_1` FOREIGN KEY (`content_id`) REFERENCES `content_items` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `content_views_ibfk_2` FOREIGN KEY (`user_id`) REFERENCES `user_profiles` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `content_zones`
--
ALTER TABLE `content_zones`
  ADD CONSTRAINT `content_zones_ibfk_1` FOREIGN KEY (`content_id`) REFERENCES `content_items` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `content_zones_ibfk_2` FOREIGN KEY (`zone_id`) REFERENCES `zones` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `roles`
--
ALTER TABLE `roles`
  ADD CONSTRAINT `roles_ibfk_1` FOREIGN KEY (`level_id`) REFERENCES `role_levels` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `role_permissions`
--
ALTER TABLE `role_permissions`
  ADD CONSTRAINT `role_permissions_ibfk_1` FOREIGN KEY (`role_id`) REFERENCES `roles` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `role_permissions_ibfk_2` FOREIGN KEY (`permission_id`) REFERENCES `permissions` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `user_profiles`
--
ALTER TABLE `user_profiles`
  ADD CONSTRAINT `user_profiles_ibfk_1` FOREIGN KEY (`manager_id`) REFERENCES `user_profiles` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `user_roles`
--
ALTER TABLE `user_roles`
  ADD CONSTRAINT `user_roles_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `user_profiles` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `user_roles_ibfk_2` FOREIGN KEY (`role_id`) REFERENCES `roles` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `user_roles_ibfk_3` FOREIGN KEY (`assigned_by`) REFERENCES `user_profiles` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `user_zones`
--
ALTER TABLE `user_zones`
  ADD CONSTRAINT `user_zones_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `user_profiles` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `user_zones_ibfk_2` FOREIGN KEY (`zone_id`) REFERENCES `zones` (`id`) ON DELETE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
