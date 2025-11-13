# Test Users for Organizational Hierarchy System

## 🎯 **Test User Credentials**

Use these credentials to test different organizational levels and see how the hierarchy filtering works:

### **General Managers** (Can see ALL activities across organization)
- **Email**: `admin@lolc.com` | **Password**: `admin123` | **Level**: General Manager
- **Email**: `sarah.johnson@lolc.com` | **Password**: `password123` | **Level**: General Manager

### **Zonal Managers** (Can see activities in their zone)
- **Email**: `michael.chen@lolc.com` | **Password**: `password123` | **Zone**: Central Zone
- **Email**: `emily.rodriguez@lolc.com` | **Password**: `password123` | **Zone**: Metro Zone

### **Regional Managers** (Can see activities in their region)
- **Email**: `david.kim@lolc.com` | **Password**: `password123` | **Region**: Central Region
- **Email**: `lisa.wang@lolc.com` | **Password**: `password123` | **Region**: Metro Region

### **Branch Managers** (Can see activities in their branch)
- **Email**: `james.wilson@lolc.com` | **Password**: `password123` | **Branch**: Downtown Branch
- **Email**: `maria.garcia@lolc.com` | **Password**: `password123` | **Branch**: Uptown Branch
- **Email**: `robert.taylor@lolc.com` | **Password**: `password123` | **Branch**: Metro East Branch

### **Team Leaders** (Can see activities in their team)
- **Email**: `alex.thompson@lolc.com` | **Password**: `password123` | **Team**: Epsilon Team
- **Email**: `rachel.brown@lolc.com` | **Password**: `password123` | **Team**: Zeta Team
- **Email**: `kevin.davis@lolc.com` | **Password**: `password123` | **Team**: Eta Team

### **ARSM** (Can see own + team activities)
- **Email**: `chris.johnson@lolc.com` | **Password**: `password123` | **Team**: Epsilon Team
- **Email**: `nicole.white@lolc.com` | **Password**: `password123` | **Team**: Zeta Team

### **Advisors** (Can see own + team activities)
- **Email**: `tom.harris@lolc.com` | **Password**: `password123` | **Team**: Epsilon Team
- **Email**: `emma.lewis@lolc.com` | **Password**: `password123` | **Team**: Epsilon Team
- **Email**: `ryan.moore@lolc.com` | **Password**: `password123` | **Team**: Zeta Team

---

## 📊 **Test Data Overview**

### **Organizational Structure**
- **12 Zones**: North, South, East, West, Central, Metro, etc.
- **9 Regions**: Various regions across zones
- **11 Branches**: Downtown, Uptown, Metro East/West, etc.
- **13 Teams**: Alpha, Beta, Gamma, Delta, Epsilon, Zeta, Eta, etc.
- **43 Users**: Across all organizational levels
- **25 Activities**: New business, recruitment, management activities

### **Activity Categories**
- **New Business** (9 activities): Loans, accounts, investments
- **Recruitment** (7 activities): Hiring, training, development
- **Management** (9 activities): Reviews, planning, compliance

---

## 🧪 **Testing Scenarios**

### **1. Hierarchical Viewing Test**
1. Login as **General Manager** (`admin@lolc.com`)
   - Go to `/hierarchy/activities`
   - Should see ALL 25 activities across organization

2. Login as **Zonal Manager** (`michael.chen@lolc.com`)
   - Go to `/hierarchy/activities`
   - Should see only activities from Central Zone

3. Login as **Branch Manager** (`james.wilson@lolc.com`)
   - Go to `/hierarchy/activities`
   - Should see only activities from Downtown Branch

4. Login as **Team Leader** (`alex.thompson@lolc.com`)
   - Go to `/hierarchy/activities`
   - Should see only activities from Epsilon Team

5. Login as **Advisor** (`tom.harris@lolc.com`)
   - Go to `/hierarchy/activities`
   - Should see own activities + team activities

### **2. Branch Management Test**
1. Login as any user
2. Go to `/hierarchy/branches`
3. Test:
   - **Add Branch**: Click "Add Branch" button
   - **Edit Branch**: Click edit icon on any branch
   - **Delete Branch**: Click delete icon (will show safety warning)

### **3. Team Management Test**
1. Login as any user
2. Go to `/hierarchy/teams`
3. Test:
   - **View Teams**: See all teams with member counts
   - **Add Team**: Click "Add Team" button
   - **Edit Team**: Click edit icon on any team
   - **View Team Details**: Click view icon to see team members

### **4. Activity Filtering Test**
1. Go to `/hierarchy/activities`
2. Use filters:
   - **Zone Filter**: Select different zones
   - **Branch Filter**: Select different branches
   - **Team Filter**: Select different teams
   - **Category Filter**: Filter by new_business, recruitment, management
   - **Date Range**: Filter by date range

### **5. Dashboard Overview Test**
1. Go to `/hierarchy`
2. Check:
   - **Statistics Cards**: Total teams, branches, members, activities
   - **Recent Activities**: Latest activities with hierarchy context
   - **Navigation Tabs**: Overview, Teams, Branches, Users

---

## 🔍 **What to Look For**

### **✅ Expected Behavior**
- Higher organizational levels see more data than lower levels
- Activities show proper team/branch/zone context
- Filters work correctly to narrow down results
- Branch management allows full CRUD operations
- Team management shows proper member assignments
- No approval buttons (approval system removed)

### **🚨 Issues to Report**
- Users seeing activities they shouldn't have access to
- Missing hierarchy context in activity displays
- Filters not working properly
- Branch/team management operations failing
- Navigation items not showing up
- Performance issues with large datasets

---

## 📱 **Mobile Testing**

### **Android URLs**
- **Main Dashboard**: `http://localhost:5173/android/hierarchy`
- **Team Management**: `http://localhost:5173/android/hierarchy/teams`

### **Desktop URLs**
- **Main Dashboard**: `http://localhost:5173/hierarchy`
- **Activity Viewer**: `http://localhost:5173/hierarchy/activities`
- **Team Management**: `http://localhost:5173/hierarchy/teams`
- **Branch Management**: `http://localhost:5173/hierarchy/branches`

---

## 🎯 **Key Features to Test**

1. **No Approval System**: Activities just show status, no approve/reject buttons
2. **Hierarchical Filtering**: Each level sees appropriate data
3. **Branch CRUD**: Full create/read/update/delete for branches
4. **Team Management**: View teams, members, assignments
5. **Activity Context**: All activities show team/branch/zone info
6. **Responsive Design**: Works on both desktop and mobile
7. **Real-time Filtering**: Filters update results immediately

The system now has comprehensive test data and is ready for thorough testing! 🚀
