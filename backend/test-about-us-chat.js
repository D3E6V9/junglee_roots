/**
 * Test About Us Information in Chatbot
 */

const axios = require('axios');

async function testAboutUsChat() {
  try {
    console.log('🤖 Testing chatbot About Us response...\n');

    const response = await axios.post('http://localhost:5000/api/chat/query', {
      message: 'Can you tell me about your company and who are you?',
      sessionId: 'test-session-' + Date.now()
    });

    const message = response.data.answer || response.data.message || response.data.reply;
    
    console.log('✅ Response received:\n');
    console.log('Bot says:');
    console.log('─'.repeat(60));
    console.log(message);
    console.log('─'.repeat(60));
    
    if (message && (message.toLowerCase().includes('mission') || message.toLowerCase().includes('about') || message.toLowerCase().includes('vision'))) {
      console.log('\n🎉 SUCCESS! About Us information is now accessible!');
    } else {
      console.log('\n⚠️  Response may not contain full About Us data');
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

testAboutUsChat();
