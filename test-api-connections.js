/**
 * API Connection Test Script
 */

const axios = require('axios');

const API_BASE = 'http://localhost:3002';

async function testAPIConnections() {
  console.log('🔍 Testing API connections...\n');

  const tests = [
    { name: 'Health Check', url: `${API_BASE}/health` },
    { name: 'System Status', url: `${API_BASE}/status` },
    { name: 'API Gateway Health', url: `${API_BASE}/api/v1/gateway/health` },
    { name: 'Content Ingestion Health', url: `${API_BASE}/api/v1/content/health` },
    { name: 'Language Detection Health', url: `${API_BASE}/api/v1/language/health` }
  ];

  for (const test of tests) {
    try {
      console.log(`Testing ${test.name}...`);
      const response = await axios.get(test.url, { timeout: 5000 });
      console.log(`✅ ${test.name}: OK (${response.status})`);
      if (response.data) {
        console.log(`   Response:`, JSON.stringify(response.data, null, 2));
      }
    } catch (error) {
      if (error.code === 'ECONNREFUSED') {
        console.log(`❌ ${test.name}: Server not running`);
      } else if (error.response) {
        console.log(`⚠️  ${test.name}: ${error.response.status} - ${error.response.statusText}`);
      } else {
        console.log(`❌ ${test.name}: ${error.message}`);
      }
    }
    console.log('');
  }

  console.log('🏁 API connection test completed');
}

if (require.main === module) {
  testAPIConnections().catch(console.error);
}

module.exports = { testAPIConnections };