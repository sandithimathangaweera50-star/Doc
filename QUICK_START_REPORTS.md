# Reports Module - Quick Start Guide

## 🚀 Get Started in 3 Steps

### Step 1: Verify Installation ✅
The Reports module is already installed and configured. All dependencies are in place.

### Step 2: Start Your Server
```bash
# Start the backend server
node server.cjs
```

In a new terminal:
```bash
# Start the frontend (if not already running)
npm run dev
```

### Step 3: Access Reports
Open your browser and navigate to:
- **Web**: http://localhost:5173/reports
- **Android**: http://localhost:5173/android/reports

---

## 📊 What You Can Do

### View Reports
1. **Dashboard** - See overview metrics and charts
2. **Activity Summary** - Detailed activity reports with filtering
3. **Performance** - User and team performance metrics
4. **Zone/Branch/Team/Advisor Reports** - Hierarchical reporting

### Export Reports
1. Click the **"Export Center"** tab
2. Select report type (Activity Summary, Zone Performance, etc.)
3. Choose format: **PDF** or **Excel**
4. Enter a title
5. Click **"Export Report"**
6. Download from the export history

---

## 🔐 Login Credentials

Use your existing admin credentials:
- **Email**: admin@lolc.com
- **Password**: admin123

---

## 📁 Where Are Exports Saved?

Exported files are saved in:
```
d:\Projects\React\Lolc\exports\
```

Files are named: `{reportType}_{timestamp}.{pdf|xlsx}`

Example: `activity_summary_1731456789123.xlsx`

---

## 🎯 Key Features

### ✅ What's Working:
- [x] Dashboard with charts and metrics
- [x] Date range filtering
- [x] Role-based data access
- [x] Zone, Branch, Team, Advisor reports
- [x] **PDF export** (fully functional)
- [x] **Excel export** (fully functional)
- [x] Export history tracking
- [x] File download system
- [x] Android compatibility

### 📱 Mobile Access:
The reports work perfectly on Android WebView with the same features as the web version.

---

## 🎨 Report Types

| Report Type | Description | Export |
|------------|-------------|--------|
| Dashboard | Overview with charts | ✅ |
| Activity Summary | Detailed activity list | ✅ PDF & Excel |
| Performance | User/team metrics | ✅ PDF & Excel |
| Zone Reports | Zone-wise breakdown | ✅ PDF & Excel |
| Branch Reports | Branch performance | ✅ PDF & Excel |
| Team Reports | Team activities | ✅ PDF & Excel |
| Advisor Reports | Individual performance | ✅ PDF & Excel |

---

## 🔧 Troubleshooting

### Can't see the Reports menu?
- Make sure you're logged in
- Verify your user has `reports.view_own` permission
- Check if you're using the correct URL

### Export not working?
- Check server console for errors
- Verify `/exports` directory exists
- Ensure you have write permissions

### No data showing?
- Check if activities exist in the database
- Verify your role has proper scope permissions
- Try changing the date range

---

## 📞 Need Help?

1. Check `REPORTS_IMPLEMENTATION_COMPLETE.md` for detailed documentation
2. Review server console logs
3. Check browser console for frontend errors
4. Verify database connection

---

## 🎉 You're All Set!

The Reports Module is fully functional and ready to use. Start by:
1. Opening http://localhost:5173/reports
2. Exploring the dashboard
3. Trying different report types
4. Exporting your first report

**Enjoy your comprehensive reporting system!** 📊✨
