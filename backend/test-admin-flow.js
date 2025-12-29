const axios = require('axios');

async function testAdminFlow() {
  try {
    // Step 1: Login
    console.log('\n1. Attempting admin login...');
    const loginRes = await axios.post('http://localhost:5000/api/admin/login', {
      email: 'admin@bonsai.com',
      password: 'password123'
    });
    
    const token = loginRes.data.token;
    console.log('✓ Login successful');
    console.log('Token:', token.substring(0, 50) + '...');
    
    // Step 2: List admins
    console.log('\n2. Fetching admin list...');
    const listRes = await axios.get('http://localhost:5000/api/admin/list-admins', {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    
    console.log('✓ Admin list fetched');
    console.log('Total admins:', listRes.data.admins.length);
    listRes.data.admins.forEach(admin => {
      console.log(`  - ${admin.name} (${admin.email}) - Verified: ${admin.emailVerified}`);
    });
    
    // Step 3: Test create admin
    console.log('\n3. Creating new admin...');
    const createRes = await axios.post('http://localhost:5000/api/admin/create-admin', {
      email: 'testadmin' + Date.now() + '@example.com',
      name: 'Test Admin ' + Date.now()
    }, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    
    console.log('✓ Admin created');
    console.log('Response:', JSON.stringify(createRes.data, null, 2));
    
  } catch (error) {
    console.error('❌ Error:', error.response?.data || error.message);
  }
}

testAdminFlow();
