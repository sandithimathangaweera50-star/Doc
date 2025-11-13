# Organizational Hierarchy System

## Overview

This document describes the comprehensive organizational hierarchy system implemented for the LOLC project. The system supports a multi-level organizational structure with teams, branches, regions, and zones, enabling proper role-based access control and activity management.

## Organizational Structure

Based on the provided organizational diagram, the hierarchy follows this structure:

```
General Manager
    ↓
Zonal Manager
    ↓
Regional Manager
    ↓
Branch Manager
    ↓
Team Leader ← manages → Team (with Advisors and ARSM)
    ↓
ARSM (Assistant Regional Sales Manager)
    ↓
Advisor
```

## Database Schema

### Core Tables

#### 1. `zones`
- Represents geographical or operational zones
- Fields: `id`, `name`, `description`, `zonal_manager_id`, `general_manager_id`, `status`

#### 2. `regions`
- Represents regions within zones
- Fields: `id`, `name`, `code`, `regional_manager_id`, `zonal_manager_id`, `status`

#### 3. `branches`
- Represents branches within regions
- Fields: `id`, `name`, `code`, `address`, `branch_manager_id`, `regional_manager_id`, `zone_id`, `status`

#### 4. `teams`
- Represents teams within branches
- Fields: `id`, `name`, `description`, `team_leader_id`, `branch_id`, `status`

#### 5. `team_members`
- Junction table for team membership
- Fields: `id`, `team_id`, `user_id`, `role`, `joined_at`, `status`

### Enhanced Tables

#### `user_profiles` (Enhanced)
Added organizational hierarchy fields:
- `team_id`: Reference to user's team
- `branch_id`: Reference to user's branch
- `region_id`: Reference to user's region
- `zone_id`: Reference to user's zone
- `organizational_level`: User's level in hierarchy
- `reports_to`: Reference to direct manager

#### `activity_logs` (Enhanced)
Added organizational context fields:
- `team_id`: Activity's team context
- `branch_id`: Activity's branch context
- `region_id`: Activity's region context
- `zone_id`: Activity's zone context

### Database Views

#### `team_hierarchy_view`
Provides comprehensive team information with hierarchy context:
```sql
SELECT 
    t.id as team_id,
    t.name as team_name,
    tl.full_name as team_leader_name,
    b.name as branch_name,
    COUNT(tm.user_id) as team_member_count
FROM teams t
LEFT JOIN user_profiles tl ON t.team_leader_id = tl.id
LEFT JOIN branches b ON t.branch_id = b.id
LEFT JOIN team_members tm ON t.id = tm.team_id
```

#### `branch_hierarchy_view`
Provides comprehensive branch information with hierarchy context:
```sql
SELECT 
    b.id as branch_id,
    b.name as branch_name,
    bm.full_name as branch_manager_name,
    z.name as zone_name,
    COUNT(DISTINCT t.id) as team_count,
    COUNT(DISTINCT tm.user_id) as total_members
FROM branches b
LEFT JOIN user_profiles bm ON b.branch_manager_id = bm.id
LEFT JOIN zones z ON b.zone_id = z.id
LEFT JOIN teams t ON b.id = t.branch_id
LEFT JOIN team_members tm ON t.id = tm.team_id
```

## API Endpoints

### Team Management
- `GET /api/hierarchy/teams` - Get teams with filtering
- `GET /api/hierarchy/teams/:id` - Get specific team
- `POST /api/hierarchy/teams` - Create new team
- `PUT /api/hierarchy/teams/:id` - Update team
- `DELETE /api/hierarchy/teams/:id` - Delete team

### Team Member Management
- `GET /api/hierarchy/teams/:id/members` - Get team members
- `POST /api/hierarchy/teams/:id/members` - Add team member
- `DELETE /api/hierarchy/teams/:teamId/members/:userId` - Remove team member

### Branch Management
- `GET /api/hierarchy/branches` - Get branches with filtering
- `POST /api/hierarchy/branches` - Create new branch

### User Hierarchy Management
- `GET /api/hierarchy/users` - Get users with hierarchy context
- `PUT /api/hierarchy/users/:id` - Update user hierarchy
- `GET /api/hierarchy/users/:id/subordinates` - Get user's subordinates

### Hierarchy Views
- `GET /api/hierarchy/views/teams` - Get team hierarchy view
- `GET /api/hierarchy/views/branches` - Get branch hierarchy view

### Dashboard Data
- `GET /api/hierarchy/dashboard/team/:id` - Get team dashboard data
- `GET /api/hierarchy/dashboard/branch/:id` - Get branch dashboard data
- `GET /api/hierarchy/dashboard/zone/:id` - Get zonal dashboard data

### Activity Management with Hierarchy
- `GET /api/hierarchy/activities` - Get activities with hierarchy context
- `POST /api/hierarchy/activities/:id/approve` - Approve activity
- `POST /api/hierarchy/activities/:id/reject` - Reject activity

## Permissions System

### Hierarchy Permissions
- `hierarchy.view_own_team` - View own team members and activities
- `hierarchy.view_branch_teams` - View all teams within own branch
- `hierarchy.view_region_branches` - View all branches within own region
- `hierarchy.view_zone_regions` - View all regions within own zone
- `hierarchy.view_all` - View entire organizational hierarchy
- `hierarchy.manage_teams` - Manage teams and team assignments
- `hierarchy.manage_branches` - Manage branches and branch assignments
- `hierarchy.manage_regions` - Manage regions and regional assignments
- `hierarchy.manage_zones` - Manage zones and zonal assignments

### Activity Approval Permissions
- `activities.approve_team` - Approve activities for team members
- `activities.approve_branch` - Approve activities for branch members
- `activities.approve_region` - Approve activities for regional members
- `activities.approve_zone` - Approve activities for zonal members

### Role-Permission Mapping

#### General Manager
- All hierarchy permissions
- All activity approval permissions

#### Zonal Manager
- `hierarchy.view_zone_regions`
- `hierarchy.manage_regions`
- `activities.approve_zone`

#### Regional Manager
- `hierarchy.view_region_branches`
- `hierarchy.manage_branches`
- `activities.approve_region`

#### Branch Manager
- `hierarchy.view_branch_teams`
- `hierarchy.manage_teams`
- `activities.approve_branch`

#### Team Leader
- `hierarchy.view_own_team`
- `activities.approve_team`

## Frontend Components

### HierarchyDashboard
Main dashboard component providing:
- Overview statistics
- Team management interface
- Branch management interface
- User management interface
- Activity approval interface

### TeamManagement
Comprehensive team management component:
- Create/edit/delete teams
- Manage team members
- Assign team leaders
- View team performance

## Data Access Patterns

### Role-Based Data Filtering

The system implements role-based data filtering based on organizational level:

```typescript
function canViewUserData(
  viewerLevel: OrganizationalLevel,
  targetLevel: OrganizationalLevel,
  viewerContext: HierarchyContext,
  targetContext: HierarchyContext
): boolean {
  // Higher level can view lower level within same context
  // Same level can view within same context
  // Lower level cannot view higher level
}
```

### Hierarchy Context Filtering

All data queries include hierarchy context filtering:

```sql
-- Example: Get activities for branch manager
SELECT al.* 
FROM activity_logs al
JOIN user_profiles up ON al.user_id = up.id
WHERE al.branch_id = ? -- Branch manager's branch
```

## Installation and Setup

### 1. Run Database Migration

```bash
cd database
node run-hierarchy-migration.cjs
```

### 2. Test Database Schema

```bash
node test-hierarchy-system.cjs
```

### 3. Test API Endpoints

```bash
cd Test
node test-hierarchy-api.js
```

### 4. Frontend Integration

Import and use hierarchy components:

```typescript
import { HierarchyDashboard } from './pages/hierarchy/HierarchyDashboard';
import { TeamManagement } from './pages/hierarchy/TeamManagement';
```

## Usage Examples

### Creating a Team

```typescript
const teamData = {
  name: 'Sales Team Alpha',
  description: 'High-performance sales team',
  team_leader_id: 'user_123',
  branch_id: 'branch_456'
};

const response = await hierarchyService.createTeam(teamData);
```

### Adding Team Members

```typescript
await hierarchyService.addTeamMember(teamId, userId, 'advisor');
```

### Getting Dashboard Data

```typescript
const dashboardData = await hierarchyService.getTeamDashboard(teamId);
console.log(`Team has ${dashboardData.members.length} members`);
```

### Filtering Activities by Hierarchy

```typescript
const activities = await hierarchyService.getActivitiesWithHierarchy({
  branch_id: 'branch_123',
  status: 'pending'
});
```

## Key Features

### 1. **Hierarchical Data Access**
- Users can only view data within their organizational scope
- Branch managers see all teams in their branch
- Zonal managers see all branches in their zone
- General managers see everything

### 2. **Team Management**
- Create and manage teams within branches
- Assign team leaders and members
- Track team performance and activities

### 3. **Activity Approval Workflow**
- Activities are automatically assigned to appropriate hierarchy levels
- Approval permissions based on organizational level
- Activity context includes team, branch, region, and zone information

### 4. **Dashboard Analytics**
- Role-specific dashboards showing relevant metrics
- Team performance tracking
- Pending approval notifications

### 5. **Flexible Filtering**
- Filter data by zone, region, branch, or team
- Date-based filtering for activities
- Status-based filtering for users and teams

## Testing

The system includes comprehensive testing:

### Database Tests (`test-hierarchy-system.cjs`)
- Table structure verification
- Data insertion and relationships
- View functionality
- Permission assignments

### API Tests (`test-hierarchy-api.js`)
- All endpoint functionality
- Authentication and authorization
- Data filtering and permissions
- Error handling

### Frontend Tests
- Component rendering
- User interactions
- Data loading and display
- Permission-based UI changes

## Security Considerations

1. **Role-Based Access Control**: All data access is filtered by user's organizational level
2. **Permission Validation**: API endpoints validate user permissions before data access
3. **Data Isolation**: Users can only access data within their organizational scope
4. **Audit Trail**: All hierarchy changes are logged for audit purposes

## Performance Optimizations

1. **Database Indexes**: Optimized indexes for hierarchy queries
2. **View Caching**: Database views for complex hierarchy queries
3. **Efficient Joins**: Optimized join patterns for hierarchy data
4. **Pagination**: Large result sets are paginated
5. **Selective Loading**: Only load necessary hierarchy levels

## Troubleshooting

### Common Issues

1. **Permission Denied Errors**
   - Verify user has appropriate hierarchy permissions
   - Check organizational level assignments

2. **Missing Hierarchy Data**
   - Ensure migration has been run completely
   - Verify foreign key relationships

3. **Performance Issues**
   - Check database indexes
   - Review query patterns for N+1 problems

### Debug Commands

```sql
-- Check user hierarchy assignments
SELECT up.full_name, up.organizational_level, t.name as team, b.name as branch
FROM user_profiles up
LEFT JOIN teams t ON up.team_id = t.id
LEFT JOIN branches b ON up.branch_id = b.id;

-- Check permission assignments
SELECT r.name as role, p.name as permission
FROM roles r
JOIN role_permissions rp ON r.id = rp.role_id
JOIN permissions p ON rp.permission_id = p.id
WHERE p.name LIKE 'hierarchy.%';
```

## Future Enhancements

1. **Dynamic Hierarchy Levels**: Support for custom organizational levels
2. **Matrix Organizations**: Support for multiple reporting relationships
3. **Temporary Assignments**: Support for temporary role assignments
4. **Bulk Operations**: Bulk user and team management operations
5. **Advanced Analytics**: More detailed performance analytics and reporting

## Support

For issues or questions regarding the organizational hierarchy system:

1. Check the test files for usage examples
2. Review the API documentation
3. Examine the database schema and relationships
4. Test with the provided test scripts

The system is designed to be flexible and extensible to accommodate various organizational structures while maintaining security and performance.
