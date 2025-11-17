# Simplified Attendance System Implementation

## Overview
The attendance module has been completely redesigned with a simplified permission system based on two exclusive permissions:

1. **has_attendance** (p065) - Users whose attendance is tracked
2. **see_attendance** (p066) - Users who can view and update attendance records

## Key Changes

### 1. Permission System
- **Previously**: Complex multi-level permissions (13 different permissions)
- **Now**: Only 2 permissions that are mutually exclusive

#### has_attendance Users
- **Who**: Advisors, ARSM, Team Leaders
- **Behavior**: Automatically marked present when they create their first activity of the day
- **Permissions**: Cannot view or update attendance records
- **Use Case**: Field staff whose attendance needs to be tracked

#### see_attendance Users
- **Who**: Branch Managers, Regional Managers, Zonal Managers, General Managers, Super Admins
- **Behavior**: Can view and update all attendance records
- **Permissions**: Full access to attendance data
- **Use Case**: Managers who need to monitor and manage attendance

### 2. Database Changes

#### Simplified attendance_records Table
```sql
- id: Primary key
- user_id: User being tracked
- attendance_date: Date of attendance
- status: 'present' or 'absent' (simplified from 5 statuses)
- first_activity_time: When first activity was created
- last_activity_time: When last activity was created
- total_activities: Count of activities on that day
- notes: Optional notes (for manual updates)
- updated_by: Who last updated (if manually updated)
- updated_at_custom: When last updated
- created_at: When record was created
```

#### Removed Tables
- `attendance_permissions` table (no longer needed)

#### New Database Trigger
```sql
auto_mark_attendance_on_first_activity
- Triggers on INSERT to activity_logs
- Checks if user has 'has_attendance' permission
- Creates attendance record on first activity of the day
- Updates existing record for subsequent activities
```

### 3. API Endpoints

All endpoints have been simplified:

#### GET /api/attendance/permissions
Returns user's attendance permissions (has_attendance or see_attendance)

**Response:**
```json
{
  "success": true,
  "data": {
    "has_attendance": boolean,
    "see_attendance": boolean,
    "user": { user_info }
  }
}
```

#### GET /api/attendance/records
**Permission Required**: see_attendance  
Lists all attendance records with filtering

**Query Parameters:**
- startDate: Filter by start date
- endDate: Filter by end date
- userFilter: Search by name or email
- status: Filter by present/absent
- page: Page number
- limit: Records per page

#### PUT /api/attendance/records/:recordId
**Permission Required**: see_attendance  
Updates an attendance record

**Body:**
```json
{
  "status": "present" | "absent",
  "notes": "Optional notes"
}
```

#### GET /api/attendance/summary
**Permission Required**: see_attendance  
Gets attendance dashboard statistics

**Response:**
```json
{
  "success": true,
  "data": {
    "summary": {
      "total_records": number,
      "present_count": number,
      "absent_count": number,
      "unique_users": number,
      "unique_dates": number
    },
    "dailyTrend": [...],
    "levelBreakdown": [...]
  }
}
```

#### GET /api/attendance/users
**Permission Required**: see_attendance  
Gets list of users with has_attendance permission (for filtering)

### 4. Frontend Changes Needed

#### AttendanceModule Component
- Simplify to show only for users with `see_attendance`
- Remove complex scope/permission logic
- Show all attendance records (no scope filtering)

#### Update Flow
1. User with `see_attendance` clicks on attendance menu
2. Loads all attendance records
3. Can filter by date, user, status
4. Can update any record by clicking "Update Attendance"
5. Modal allows changing status and adding notes

### 5. Automatic Attendance Tracking

When a user with `has_attendance` permission creates an activity:

1. **First Activity of Day**:
   - Trigger creates new attendance record
   - Status: 'present'
   - Records first_activity_time
   - Sets total_activities to 1

2. **Subsequent Activities**:
   - Updates last_activity_time
   - Increments total_activities counter
   - No new record created

### 6. Migration Steps

1. Run the migration script:
   ```bash
   node apply-simplified-attendance.cjs
   ```

2. This will:
   - Drop old attendance tables and triggers
   - Create new simplified attendance_records table
   - Update permissions (remove old, add new)
   - Assign permissions to roles:
     - Advisor, ARSM, Team Leader → has_attendance
     - Branch Manager, Regional Manager, Zonal Manager, General Manager, Super Admin → see_attendance
   - Create new trigger for automatic attendance
   - Generate sample data for testing

3. Update server.cjs endpoints (partially done)

4. Update frontend components

### 7. Testing

After migration, test the following scenarios:

1. **As an Advisor (has_attendance)**:
   - Create first activity of the day
   - Verify attendance record created automatically
   - Create second activity
   - Verify attendance record updated (not duplicated)

2. **As a Branch Manager (see_attendance)**:
   - Access attendance module
   - See all attendance records
   - Filter by date, user, status
   - Update an attendance record
   - Verify changes saved

3. **Permission Checks**:
   - Verify Advisor CANNOT access attendance viewing
   - Verify Branch Manager CANNOT be auto-tracked
   - Verify each user has only ONE attendance permission

### 8. Benefits of Simplified System

1. **Clearer Separation**: Field staff vs. Managers
2. **Easier to Understand**: Only 2 permissions instead of 13
3. **Automatic Tracking**: No manual entry needed for field staff
4. **Better Performance**: Simpler queries, no complex scope logic
5. **Easier Maintenance**: Less code, fewer edge cases

### 9. Files Changed

- ✅ `database/migrations/015_simplified_attendance.sql` - New migration
- ✅ `apply-simplified-attendance.cjs` - Migration runner script
- ⏳ `server.cjs` - API endpoints (partially updated)
- ⏳ `src/components/Attendance/*` - Frontend components (needs update)

### 10. Next Steps

1. Apply database migration
2. Complete server.cjs endpoint updates
3. Update AttendanceModule.tsx
4. Update AttendanceRecords.tsx
5. Update AttendanceDashboard.tsx
6. Remove AttendanceUpdate.jsx scope logic
7. Test end-to-end flow
8. Update documentation

## Implementation Status

- [x] Database schema designed
- [x] Migration file created
- [x] Migration runner script created
- [x] Permissions endpoint updated
- [ ] Records endpoint needs full update
- [ ] Update endpoint needs full update
- [ ] Summary endpoint needs full update
- [ ] Users endpoint needs full update
- [ ] Frontend components need update
- [ ] End-to-end testing

## Quick Reference

### Permission IDs
- `p065`: has_attendance
- `p066`: see_attendance

### Roles with has_attendance
- Advisor (r013)
- ARSM (r012)
- Team Leader (r011)

### Roles with see_attendance
- Branch Manager (r010)
- Regional Manager (r009)
- Zonal Manager (r008)
- General Manager (r007)
- Super Admin (r001)
