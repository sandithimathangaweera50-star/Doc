require('dotenv').config({ path: '../.env' });
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');

async function fixAdminPassword() {
  let connection;
  
  try {
    // Create database connection
    connection = await mysql.createConnection({
      host: process.env.DB_HOST,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME
    });

    console.log('🔧 Fixing admin password hash...');

    // Generate a fresh hash for admin123
    const passwordHash = bcrypt.hashSync('admin123', 10);
    console.log('Generated hash:', passwordHash);
    console.log('Hash length:', passwordHash.length);

    // Delete and recreate the admin user to avoid parameter binding issues
    await connection.execute('DELETE FROM user_profiles WHERE email = ?', ['admin@lolc.com']);
    
    // Use a direct SQL query with the hash as a literal string to avoid parameter binding issues
    const sql = `INSERT INTO user_profiles (id, email, password_hash, full_name, status, employee_code) 
                 VALUES ('550e8400-e29b-41d4-a716-446655440000', 'admin@lolc.com', '${passwordHash}', 'System Administrator', 'active', 'ADMIN001')`;
    
    await connection.execute(sql);
    
    // Verify the insertion
    const [rows] = await connection.execute('SELECT email, password_hash, LENGTH(password_hash) as len FROM user_profiles WHERE email = ?', ['admin@lolc.com']);
    console.log('Verification result:');
    console.log(rows[0]);

    // Test the password verification
    const isValid = bcrypt.compareSync('admin123', rows[0].password_hash);
    console.log('Password verification test:', isValid);

    console.log('✅ Admin password fixed successfully!');

  } catch (error) {
    console.error('❌ Error fixing password:', error.message);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

fixAdminPassword();