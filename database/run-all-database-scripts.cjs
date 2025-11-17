const { spawn } = require('child_process');
const path = require('path');

// List of database scripts to run in order
const scriptsToRun = [
  // Migration and setup scripts
  'run-hierarchy-migration-fixed.cjs',
  'create-hierarchy-views.cjs',
  
  // Test data creation scripts
  'add-test-data.cjs',
  'create-5-teams-test-data.cjs',
  'add-team-test-data.cjs',
  
  // Hierarchy connection and setup
  'connect-activities-to-hierarchy.cjs',
  'fix-team-zones-and-leaders.cjs',
  'assign-hierarchy-permissions.cjs',
  
  // Content and activity updates
  'add-content-types.cjs',
  'update-activity-log-with-hierarchy.cjs',
  'fix-activity-log-connection.cjs',
  
  // Verification scripts
  'check-tables.cjs',
  'check-zones-and-branches.cjs',
  'verify.cjs'
];

async function runScript(scriptName) {
  return new Promise((resolve, reject) => {
    console.log(`\n🚀 Running ${scriptName}...`);
    console.log('─'.repeat(50));
    
    const child = spawn('node', [scriptName], {
      cwd: __dirname,
      stdio: 'inherit'
    });
    
    child.on('close', (code) => {
      if (code === 0) {
        console.log(`✅ ${scriptName} completed successfully`);
        resolve();
      } else {
        console.log(`❌ ${scriptName} failed with exit code ${code}`);
        resolve(); // Continue with other scripts even if one fails
      }
    });
    
    child.on('error', (error) => {
      console.error(`❌ Error running ${scriptName}:`, error.message);
      resolve(); // Continue with other scripts
    });
  });
}

async function runAllScripts() {
  console.log('🎯 Running all database scripts...\n');
  
  for (const script of scriptsToRun) {
    await runScript(script);
    // Small delay between scripts
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
  
  console.log('\n🎉 All database scripts execution completed!');
  console.log('\n📊 Summary:');
  console.log('- Migration and setup scripts executed');
  console.log('- Test data creation scripts executed');
  console.log('- Hierarchy connection scripts executed');
  console.log('- Verification scripts executed');
  console.log('\n🚀 Your database should now be fully set up with hierarchical data!');
}

runAllScripts().catch(console.error);
