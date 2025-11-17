const fs = require('fs');
const path = require('path');

// Read the current server file
const serverPath = path.join(__dirname, 'server.cjs');
let serverContent = fs.readFileSync(serverPath, 'utf8');

// Find the activity creation endpoint
const activityCreatePattern = /app\.post\(['"]\/api\/activities['"], authenticateToken, async \(req, res\) => \{/;
const match = serverContent.match(activityCreatePattern);

if (!match) {
  console.error('Could not find activity creation endpoint in server file');
  process.exit(1);
}

// Find the position after the activity is successfully inserted
const insertIndex = serverContent.indexOf(match[0]);
const endOfFunctionIndex = serverContent.indexOf('} catch (error) {', insertIndex);

if (endOfFunctionIndex === -1) {
  console.error('Could not find end of activity creation function');
  process.exit(1);
}

// Find the position just before the success response
const successResponseIndex = serverContent.indexOf('res.json({ \n      success: true,', insertIndex);

if (successResponseIndex === -1) {
  console.error('Could not find success response in activity creation');
  process.exit(1);
}

// Auto attendance tracking code to insert
const autoAttendanceCode = `
    // Auto-mark attendance on first activity of the day
    try {
      const attendanceDate = new Date().toISOString().split('T')[0];
      
      // Check if attendance already exists for today
      const [existingAttendance] = await db.execute(\`
        SELECT id FROM attendance_records 
        WHERE user_id = ? AND attendance_date = ?
      \`, [userId, attendanceDate]);
      
      if (existingAttendance.length === 0) {
        // Create new attendance record
        const attendanceId = \`att_\${Date.now()}_\${Math.random().toString(36).substr(2, 8)}\`;
        
        await db.execute(\`
          INSERT INTO attendance_records 
          (id, user_id, attendance_date, status, first_activity_time, last_activity_time, total_activities, is_auto_marked)
          VALUES (?, ?, ?, 'present', NOW(), NOW(), 1, TRUE)
        \`, [attendanceId, userId, attendanceDate]);
        
        console.log(\`✓ Auto-marked attendance for user \${userId} on \${attendanceDate}\`);
      } else {
        // Update existing attendance record
        await db.execute(\`
          UPDATE attendance_records 
          SET 
            last_activity_time = NOW(),
            total_activities = total_activities + 1,
            updated_at = NOW()
          WHERE user_id = ? AND attendance_date = ?
        \`, [userId, attendanceDate]);
        
        console.log(\`✓ Updated attendance for user \${userId} - new activity added\`);
      }
    } catch (attendanceError) {
      console.error('Error auto-marking attendance:', attendanceError);
      // Don't fail the activity creation if attendance fails
    }
`;

// Insert the auto attendance code before the success response
const beforeSuccess = serverContent.substring(0, successResponseIndex);
const afterSuccess = serverContent.substring(successResponseIndex);

const newServerContent = beforeSuccess + autoAttendanceCode + '\n    ' + afterSuccess;

// Write the updated server file
fs.writeFileSync(serverPath, newServerContent, 'utf8');

console.log('✅ Successfully added automatic attendance tracking to activity creation');
console.log('📋 Features added:');
console.log('  - Auto-mark attendance on first daily activity');
console.log('  - Update activity count on subsequent activities');
console.log('  - Error handling to not break activity creation');
console.log('  - Logging for debugging');
console.log('\n🚀 Restart your server to enable automatic attendance tracking');
