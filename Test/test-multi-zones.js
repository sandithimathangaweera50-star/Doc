const FormData = require('form-data');
const fetch = require('node-fetch');

async function testMultiZoneContent() {
  try {
    const formData = new FormData();
    
    // Simulate creating content with multiple zones
    formData.append('title', 'Test Multi Zone Content');
    formData.append('description', 'Testing multiple zone assignment');
    formData.append('type', 'article');
    formData.append('content_text', 'This is a test content for multiple zones');
    formData.append('required_level', '1');
    formData.append('featured', '0');
    formData.append('status', 'published');
    formData.append('tags', '[]');
    formData.append('created_by', 'u1760009950273');
    
    // Test with multiple zones
    const testZoneIds = ['zone003', 'zone005'];
    formData.append('zone_ids', JSON.stringify(testZoneIds));
    
    console.log('Sending test content with zones:', testZoneIds);
    
    const response = await fetch('http://localhost:3001/api/content', {
      method: 'POST',
      headers: {
        'Authorization': 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiJ1MTc2MDAwOTk1MDI3MyIsImVtYWlsIjoiZGFzdW4uc2FuY2hpdGhhNTBAZ21haWwuY29tIiwiaWF0IjoxNzI4NTkzMzg1LCJleHAiOjE3Mjg2Nzk3ODV9.PZ4UvMN3PUHOSoG3R2vGF61rHfD4_7nwlWNKLW9K7T4'
      },
      body: formData
    });
    
    const result = await response.json();
    console.log('Response:', result);
    
  } catch (error) {
    console.error('Test failed:', error);
  }
}

testMultiZoneContent();