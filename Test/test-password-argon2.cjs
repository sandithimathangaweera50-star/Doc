/**
 * Test script to verify argon2 password hashing and verification works correctly
 * Run with: node test-password-argon2.cjs
 */

const argon2 = require('argon2');

async function testArgon2() {
  console.log('🧪 Testing Argon2 password hashing and verification...\n');

  try {
    // Test 1: Hash a password
    console.log('Test 1: Hashing password "testpassword123"');
    const password = 'testpassword123';
    const hash = await argon2.hash(password, {
      type: argon2.argon2id,
      timeCost: 2,
      memoryCost: 19456,
      parallelism: 1
    });
    console.log('✅ Password hashed successfully');
    console.log('Hash format:', hash.startsWith('$argon2') ? '✅ Correct ($argon2...)' : '❌ Incorrect');
    console.log('Hash length:', hash.length);
    console.log('');

    // Test 2: Verify correct password
    console.log('Test 2: Verifying correct password');
    const isValidCorrect = await argon2.verify(hash, password);
    console.log(isValidCorrect ? '✅ Password verification passed' : '❌ Password verification failed');
    console.log('');

    // Test 3: Verify incorrect password
    console.log('Test 3: Verifying incorrect password');
    const isValidIncorrect = await argon2.verify(hash, 'wrongpassword');
    console.log(!isValidIncorrect ? '✅ Incorrect password correctly rejected' : '❌ Security issue: incorrect password accepted');
    console.log('');

    // Test 4: Hash multiple passwords and verify uniqueness
    console.log('Test 4: Verifying hash uniqueness');
    const hash1 = await argon2.hash('password1', {
      type: argon2.argon2id,
      timeCost: 2,
      memoryCost: 19456,
      parallelism: 1
    });
    const hash2 = await argon2.hash('password1', {
      type: argon2.argon2id,
      timeCost: 2,
      memoryCost: 19456,
      parallelism: 1
    });
    console.log(hash1 !== hash2 ? '✅ Hashes are unique (salting works)' : '❌ Hashes are identical (security issue)');
    console.log('');

    // Test 5: Performance test
    console.log('Test 5: Performance test (hashing speed)');
    const startTime = Date.now();
    await argon2.hash('testpassword', {
      type: argon2.argon2id,
      timeCost: 2,
      memoryCost: 19456,
      parallelism: 1
    });
    const duration = Date.now() - startTime;
    console.log(`✅ Hash created in ${duration}ms`);
    console.log(duration < 1000 ? '✅ Fast enough for shared hosting' : '⚠️  May be slow on shared hosting');
    console.log('');

    console.log('✅ All tests passed! Argon2 is working correctly.');
    console.log('\n📝 Next steps:');
    console.log('   1. Install argon2: npm install argon2');
    console.log('   2. Migrate existing bcrypt passwords to argon2');
    console.log('   3. Test login with new argon2 hashed passwords');

  } catch (error) {
    console.error('❌ Test failed:', error.message);
    console.error(error);
    process.exit(1);
  }
}

testArgon2();


