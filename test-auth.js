/**
 * Test Authentication Flow
 * Run with: node test-auth.js
 */

const axios = require('axios');

const API_URL = 'http://localhost:3000/api/v1';

async function testAuth() {
  console.log('🧪 Testing Authentication Flow...\n');

  try {
    // 1. Register a new user
    console.log('1️⃣ Registering new user...');
    const registerData = {
      username: 'testuser_' + Date.now(),
      email: `test${Date.now()}@example.com`,
      password: 'TestPassword123!'
    };

    const registerResponse = await axios.post(`${API_URL}/auth/register`, registerData);
    console.log('✅ Registration successful:', registerResponse.data);
    console.log('   User ID:', registerResponse.data.data.userId);
    console.log('   Username:', registerResponse.data.data.username);
    console.log('');

    // 2. Login with the user
    console.log('2️⃣ Logging in...');
    const loginResponse = await axios.post(`${API_URL}/auth/login`, {
      username: registerData.username,
      password: registerData.password
    });
    console.log('✅ Login successful:', loginResponse.data);
    const sessionToken = loginResponse.data.data.sessionToken;
    console.log('   Session Token:', sessionToken.substring(0, 20) + '...');
    console.log('');

    // 3. Validate session
    console.log('3️⃣ Validating session...');
    const validateResponse = await axios.post(`${API_URL}/auth/validate`, {
      sessionToken
    });
    console.log('✅ Session validation:', validateResponse.data);
    console.log('');

    // 4. Get current user
    console.log('4️⃣ Getting current user info...');
    const userResponse = await axios.get(`${API_URL}/auth/me`, {
      headers: {
        'Authorization': `Bearer ${sessionToken}`
      }
    });
    console.log('✅ Current user:', userResponse.data);
    console.log('');

    // 5. Test invalid token
    console.log('5️⃣ Testing invalid token...');
    try {
      await axios.get(`${API_URL}/auth/me`, {
        headers: {
          'Authorization': 'Bearer invalid_token'
        }
      });
      console.log('❌ Should have failed with invalid token');
    } catch (error) {
      console.log('✅ Invalid token rejected:', error.response?.data?.error);
    }
    console.log('');

    console.log('🎉 All authentication tests passed!');

  } catch (error) {
    console.error('❌ Test failed:', error.response?.data || error.message);
    process.exit(1);
  }
}

// Run tests
testAuth();
