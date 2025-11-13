/**
 * Complete Reports Module Installation
 * This script runs all necessary steps to install the reports module
 */

require('dotenv').config();
const { execSync } = require('child_process');
const path = require('path');

console.log('╔════════════════════════════════════════════════════════════╗');
console.log('║       LOLC Reports Module - Complete Installation         ║');
console.log('╚════════════════════════════════════════════════════════════╝\n');

const steps = [
  {
    name: 'Run Reports Migration',
    description: 'Create database tables, views, and insert permissions',
    command: 'node database/run-reports-migration.cjs'
  },
  {
    name: 'Assign Permissions',
    description: 'Grant all report permissions to System Administrator',
    command: 'node database/assign-report-permissions.cjs'
  }
];

async function runInstallation() {
  console.log('Starting installation...\n');
  
  for (let i = 0; i < steps.length; i++) {
    const step = steps[i];
    console.log(`\n${'='.repeat(60)}`);
    console.log(`Step ${i + 1}/${steps.length}: ${step.name}`);
    console.log(`${step.description}`);
    console.log('='.repeat(60));
    
    try {
      execSync(step.command, { 
        stdio: 'inherit',
        cwd: path.join(__dirname, '..')
      });
      console.log(`\n✅ ${step.name} completed successfully!`);
    } catch (error) {
      console.error(`\n❌ ${step.name} failed!`);
      console.error('Installation aborted. Please fix the error and try again.');
      process.exit(1);
    }
  }

  console.log('\n\n╔════════════════════════════════════════════════════════════╗');
  console.log('║            Installation Completed Successfully!           ║');
  console.log('╚════════════════════════════════════════════════════════════╝\n');

  console.log('📋 What was installed:');
  console.log('  ✓ Database tables: reports, report_templates, report_schedules, report_access_logs');
  console.log('  ✓ Database views: report_analytics_view, user_report_activity_view');
  console.log('  ✓ Permissions: 24 report permissions added');
  console.log('  ✓ Administrator: All report permissions granted to System Admin\n');

  console.log('🚀 Next Steps:');
  console.log('  1. Restart your API server: npm run dev');
  console.log('  2. Access Web Reports at: http://localhost:5173/reports');
  console.log('  3. Access Mobile Reports at: http://localhost:5173/mobile/reports\n');

  console.log('📚 Documentation:');
  console.log('  Read REPORTS_MODULE_README.md for complete documentation\n');

  console.log('🎉 You can now:');
  console.log('  • Generate activity reports with advanced filters');
  console.log('  • Export reports as PDF and Excel');
  console.log('  • Filter by team, branch, zone, advisor, date range');
  console.log('  • View reports on web and mobile devices');
  console.log('  • Create report templates and schedules');
  console.log('  • Track report analytics\n');
}

runInstallation();
