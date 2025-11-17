# Backend Deployment Guide - Simplified Attendance System

## 📦 Deployment Package Contents

This deployment updates the backend with the simplified attendance system.

### Files Included:
- ✅ `server.cjs` - Updated with new attendance endpoints
- ✅ `package.json` - Dependencies (no changes, but included for reference)
- ✅ `.env` - Environment variables
- ✅ `database/migrations/015_simplified_attendance.sql` - New database schema

## 🔄 Deployment Steps for Coolify

### Step 1: Backup Current System
```bash
# Backup database
mysqldump -u [user] -p lolc > backup_before_attendance_update.sql

# Backup current server.cjs
cp server.cjs server.cjs.backup
```

### Step 2: Upload Files
1. Upload `backend-update.zip` to your Coolify server
2. Extract to your application directory:
```bash
unzip backend-update.zip -d /path/to/your/app
```

### Step 3: Apply Database Migration
```bash
# Connect to MySQL
mysql -u [user] -p lolc < database/migrations/015_simplified_attendance.sql
```

Or use the migration script:
```bash
node run-attendance-migration.cjs
```

### Step 4: Restart the Application
In Coolify dashboard:
- Click "Restart" on your application
- Or manually: `pm2 restart server.cjs`

## ✨ What Changed

### New Database Structure:
- **Simplified permissions**: 
  - `p065` (has_attendance) - Users whose attendance is tracked
  - `p066` (see_attendance) - Users who can view/update attendance
- **New table**: `attendance_records` (simplified from old structure)
- **Trigger**: `auto_mark_attendance_on_first_activity`
- **View**: `attendance_summary`

### New API Endpoints:
1. **GET `/api/attendance/permissions`** - Check user attendance permissions (UPDATED)
2. **GET `/api/attendance/records`** - Fetch attendance records (UPDATED)
3. **PUT `/api/attendance/records/:recordId`** - Update attendance (UPDATED)
4. **GET `/api/attendance/summary`** - Get attendance statistics (UPDATED)
5. **GET `/api/attendance/users`** - List users with attendance tracking (UPDATED)
6. **POST `/api/attendance/generate-from-activities`** - Generate attendance from activities (NEW)

### Key Backend Changes in server.cjs:
- Line 5178-5219: Updated permissions endpoint
- Line 5221-5331: Updated records endpoint with simplified permission check
- Line 5333-5388: Updated record update endpoint
- Line 5390-5522: Updated summary endpoint
- Line 5547-5607: NEW generate-from-activities endpoint
- Line 5609-5668: Updated users endpoint

## 🔐 Environment Variables

No new environment variables needed. Existing ones:
```
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=lolc
VITE_JWT_SECRET=your_secret
```

## ✅ Verification Steps

After deployment, verify:

1. **Check server starts successfully:**
```bash
# Check logs
pm2 logs
# Should see: "🚀 Server running on port 3001"
```

2. **Test database migration:**
```bash
mysql -u [user] -p lolc -e "SELECT COUNT(*) FROM attendance_records;"
mysql -u [user] -p lolc -e "SELECT * FROM permissions WHERE id IN ('p065', 'p066');"
```

3. **Test API endpoints:**
```bash
# Test permissions endpoint
curl -H "Authorization: Bearer YOUR_TOKEN" http://your-server/api/attendance/permissions

# Test records endpoint
curl -H "Authorization: Bearer YOUR_TOKEN" http://your-server/api/attendance/records
```

## 🐛 Troubleshooting

### Issue: Migration fails
```bash
# Check if old tables exist
mysql -u [user] -p lolc -e "SHOW TABLES LIKE 'attendance%';"

# Manually drop old structure if needed
mysql -u [user] -p lolc -e "DROP TRIGGER IF EXISTS auto_mark_attendance_on_activity;"
```

### Issue: Server won't start
```bash
# Check for syntax errors
node server.cjs

# Check if port is available
lsof -i :3001
```

### Issue: Permissions not working
```bash
# Verify role assignments
mysql -u [user] -p lolc -e "
SELECT r.name, p.name 
FROM role_permissions rp
JOIN roles r ON rp.role_id = r.id
JOIN permissions p ON rp.permission_id = p.id
WHERE p.id IN ('p065', 'p066');
"
```

## 📊 Expected Results

After successful deployment:
- **Users with has_attendance**: Automatically marked present on first activity
- **Users with see_attendance**: Can view and update all attendance records
- **Generate button**: Creates attendance from existing activity logs
- **No complex scope logic**: All see_attendance users see everything

## 🔄 Rollback Plan

If issues occur:
```bash
# Restore database
mysql -u [user] -p lolc < backup_before_attendance_update.sql

# Restore server.cjs
cp server.cjs.backup server.cjs

# Restart
pm2 restart server.cjs
```

## 📞 Support

If you encounter issues:
1. Check server logs: `pm2 logs`
2. Check database: Verify tables exist
3. Check permissions: Verify role_permissions table

---

**Deployment Package Created**: $(Get-Date)
**Backend Version**: Simplified Attendance System v2.0
