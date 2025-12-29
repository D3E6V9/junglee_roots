/**
 * Test Social Links in Chatbot
 * Sends a test query about Instagram
 */

const axios = require('axios');

async function testSocialLinksChat() {
  try {
    console.log('🤖 Testing chatbot social links response...\n');

    const response = await axios.post('http://localhost:5000/api/chat/query', {
      message: 'Can you provide me the Instagram link?',
      sessionId: 'test-session-' + Date.now()
    });

    console.log('✅ Response received:');
    console.log('\nFull response object:');
    console.log(JSON.stringify(response.data, null, 2));
    
    // Check different possible response keys
    const message = response.data.message || response.data.reply || response.data.answer || response.data.data;
    
    if (message) {
      console.log('\nBot says:');
      console.log(message);
      
      if (String(message).toLowerCase().includes('instagram')) {
        console.log('\n🎉 SUCCESS! Social links are now accessible!');
      } else {
        console.log('\n⚠️  Response does not contain Instagram link');
      }
    } else {
      console.log('\n⚠️  Could not find message in response');
    }
  } catch (error) {
    console.error('❌ Error testing chatbot:');
    if (error.response?.data) {
      console.error(error.response.data);
    } else {
      console.error(error.message);
    }
  }
}

testSocialLinksChat();
