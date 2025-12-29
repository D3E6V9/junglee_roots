#!/usr/bin/env node

/**
 * Email Configuration Tester
 * Run this script to verify email service is working properly
 */

const nodemailer = require('nodemailer');
require('dotenv').config({ path: require('path').join(__dirname, '../.env') });

async function testEmailConfig() {
  console.log('\n🔍 Email Configuration Test\n');
  console.log('='*50);
  
  // Check environment variables
  console.log('\n📋 Environment Variables:');
  console.log('  EMAIL_USER:', process.env.EMAIL_USER ? '✅ Set' : '❌ NOT SET');
  console.log('  EMAIL_PASSWORD:', process.env.EMAIL_PASSWORD ? '✅ Set (length: ' + process.env.EMAIL_PASSWORD.length + ')' : '❌ NOT SET');
  console.log('  EMAIL_SERVICE:', process.env.EMAIL_SERVICE || 'gmail (default)');
  console.log('  MAIL_HOST:', process.env.MAIL_HOST || 'Not set (using service)');
  
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASSWORD) {
    console.error('\n❌ ERROR: EMAIL_USER and EMAIL_PASSWORD must be set in .env file');
    console.log('\n📝 Setup instructions:');
    console.log('  1. Set EMAIL_USER=your-email@gmail.com');
    console.log('  2. Set EMAIL_PASSWORD=your-app-specific-password');
    console.log('  3. Get app password from: https://myaccount.google.com/apppasswords\n');
    process.exit(1);
  }

  // Create transporter
  console.log('\n🔧 Initializing Transporter...');
  let transporter;
  
  try {
    if (process.env.MAIL_HOST) {
      console.log('  Using custom SMTP server:', process.env.MAIL_HOST);
      transporter = nodemailer.createTransport({
        host: process.env.MAIL_HOST,
        port: process.env.MAIL_PORT ? parseInt(process.env.MAIL_PORT, 10) : 587,
        secure: (process.env.MAIL_SECURE === 'true'),
        auth: {
          user: process.env.EMAIL_USER,
          pass: process.env.EMAIL_PASSWORD
        }
      });
    } else {
      console.log('  Using Gmail service');
      transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
          user: process.env.EMAIL_USER,
          pass: process.env.EMAIL_PASSWORD
        }
      });
    }
    console.log('✅ Transporter created');
  } catch (error) {
    console.error('❌ Error creating transporter:', error.message);
    process.exit(1);
  }

  // Verify connection
  console.log('\n🔐 Verifying SMTP Connection...');
  try {
    const verified = await transporter.verify();
    if (verified) {
      console.log('✅ SMTP connection verified!');
    }
  } catch (error) {
    console.error('❌ Connection verification failed:', error.message);
    console.log('\n💡 Possible causes:');
    console.log('  1. Wrong email address or password');
    console.log('  2. For Gmail: Using account password instead of app-specific password');
    console.log('  3. Gmail security settings blocking the connection');
    console.log('  4. Check: https://myaccount.google.com/apppasswords\n');
    process.exit(1);
  }

  // Send test email
  console.log('\n📧 Sending Test Email...');
  const testEmail = process.env.EMAIL_USER; // Send to self
  
  try {
    const result = await transporter.sendMail({
      from: process.env.EMAIL_USER,
      to: testEmail,
      subject: '✅ Email Service Test - Bonsai Admin',
      html: `
        <h2>Email Service Working!</h2>
        <p>This is a test email from your Bonsai admin email service.</p>
        <p>If you received this, your email configuration is correct.</p>
        <p><strong>Email sent to:</strong> ${testEmail}</p>
        <p><strong>Timestamp:</strong> ${new Date().toLocaleString()}</p>
      `
    });
    
    console.log('✅ Test email sent successfully!');
    console.log('   Message ID:', result.messageId);
    console.log('\n📬 Check your email:', testEmail);
  } catch (error) {
    console.error('❌ Failed to send test email:', error.message);
    process.exit(1);
  }

  console.log('\n' + '='*50);
  console.log('✅ Email configuration is working properly!\n');
  process.exit(0);
}

testEmailConfig().catch(error => {
  console.error('Unexpected error:', error);
  process.exit(1);
});
