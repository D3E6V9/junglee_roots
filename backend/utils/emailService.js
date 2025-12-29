const nodemailer = require('nodemailer');

// Configure email transport with better error handling
let transporter = null;
let emailConfigChecked = false;

const initializeTransporter = () => {
  // Return cached transporter if already initialized
  if (emailConfigChecked && transporter) return transporter;
  if (emailConfigChecked && !transporter) return null;

  emailConfigChecked = true;

  // Check if email credentials are configured
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASSWORD) {
    console.warn('⚠️ WARNING: Email credentials not configured.');
    console.warn('Set EMAIL_USER and EMAIL_PASSWORD in .env file to enable email notifications.');
    return null;
  }

  try {
    // If MAIL_HOST is set, prefer explicit SMTP options (useful for Mailtrap or custom SMTP)
    if (process.env.MAIL_HOST) {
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
      transporter = nodemailer.createTransport({
        service: process.env.EMAIL_SERVICE || 'gmail',
        auth: {
          user: process.env.EMAIL_USER,
          pass: process.env.EMAIL_PASSWORD
        }
      });
    }
    
    // Test the transporter (async, don't block on this)
    transporter.verify((error, success) => {
      if (error) {
        console.error('❌ Email configuration error:', error.message);
      } else {
        console.log('✅ Email service configured and verified successfully');
      }
    });
    
    return transporter;
  } catch (error) {
    console.error('❌ Error initializing email transporter:', error);
    transporter = null;
    return null;
  }
};

// Send password reset email
const sendPasswordResetEmail = async (email, resetToken, resetUrl) => {
  try {
    const mailer = initializeTransporter();
    if (!mailer) {
      console.log(`[EMAIL DISABLED] Password reset email would be sent to ${email}`);
      return { sent: false, reason: 'Email service not configured' };
    }

    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: email,
      subject: 'Password Reset Request - Junglee Admin',
      html: `
        <h2>Password Reset Request</h2>
        <p>You requested a password reset for your Junglee Admin account.</p>
        <p>Click the link below to reset your password:</p>
        <a href="${resetUrl}" style="display: inline-block; padding: 10px 20px; background-color: #2c5530; color: white; text-decoration: none; border-radius: 5px;">
          Reset Password
        </a>
        <p>This link will expire in 1 hour.</p>
        <p>If you didn't request this, please ignore this email.</p>
      `
    };

    const result = await mailer.sendMail(mailOptions);
    console.log(`✅ Password reset email sent to ${email}`);
    return { sent: true, messageId: result.messageId };
  } catch (error) {
    console.error('❌ Error sending password reset email:', error.message);
    throw new Error(`Failed to send password reset email: ${error.message}`);
  }
};

// Send welcome email with temporary password
const sendWelcomeEmail = async (email, tempPassword, verificationToken) => {
  try {
    const mailer = initializeTransporter();
    if (!mailer) {
      console.log(`[EMAIL DISABLED] Welcome email would be sent to ${email} with password: ${tempPassword}`);
      return { sent: false, reason: 'Email service not configured' };
    }

    const verifyUrl = verificationToken 
      ? `${process.env.FRONTEND_URL || 'http://localhost:3001'}/admin/verify-email?token=${verificationToken}`
      : null;

    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: email,
      subject: 'Welcome to Junglee Admin Panel',
      html: `
        <div style="font-family: Arial, sans-serif; color: #333;">
          <h2 style="color: #2c5530;">Welcome to Junglee Admin Panel</h2>
          <p>Your admin account has been successfully created. Here are your login credentials:</p>
          
          <div style="background-color: #f5f5f5; padding: 15px; border-radius: 5px; margin: 20px 0;">
            <p style="margin: 5px 0;"><strong>Email:</strong> ${email}</p>
            <p style="margin: 5px 0;"><strong>Temporary Password:</strong> <code style="background-color: #e0e0e0; padding: 2px 5px; border-radius: 3px;">${tempPassword}</code></p>
          </div>
          
          <p style="color: #d9534f;"><strong>⚠️ Important:</strong> Please log in immediately and change your password for security.</p>
          
          ${verifyUrl ? `
          <p>Please verify your email address by clicking the link below:</p>
          <a href="${verifyUrl}" style="display: inline-block; padding: 10px 20px; background-color: #2c5530; color: white; text-decoration: none; border-radius: 5px; margin-bottom: 20px;">
            Verify Email Address
          </a>
          <p style="font-size: 0.9rem; color: #999;">This verification link will expire in 24 hours.</p>
          ` : ''}
          
          <p>
            <a href="${process.env.FRONTEND_URL || 'http://localhost:3001'}/admin/login" style="display: inline-block; padding: 10px 20px; background-color: #2c5530; color: white; text-decoration: none; border-radius: 5px;">
              Go to Admin Panel
            </a>
          </p>
          
          <hr style="border: none; border-top: 1px solid #e0e0e0; margin: 30px 0;">
          <p style="font-size: 0.85rem; color: #999;">
            If you did not expect this email, please contact the administrator.
          </p>
        </div>
      `
    };

    const result = await mailer.sendMail(mailOptions);
    console.log(`✅ Welcome email sent to ${email}`);
    return { sent: true, messageId: result.messageId };
  } catch (error) {
    console.error('❌ Error sending welcome email to', email, ':', error.message);
    throw new Error(`Failed to send welcome email: ${error.message}`);
  }
};

// Send password changed confirmation email
const sendPasswordChangedEmail = async (email) => {
  try {
    const mailer = initializeTransporter();
    if (!mailer) {
      console.log(`[EMAIL DISABLED] Password changed email would be sent to ${email}`);
      return { sent: false, reason: 'Email service not configured' };
    }

    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: email,
      subject: 'Password Changed - Junglee Admin',
      html: `
        <h2>Password Changed Successfully</h2>
        <p>Your password for the Junglee Admin account has been changed successfully.</p>
        <p>If you didn't make this change, please contact support immediately.</p>
      `
    };

    const result = await mailer.sendMail(mailOptions);
    console.log(`✅ Password changed email sent to ${email}`);
    return { sent: true, messageId: result.messageId };
  } catch (error) {
    console.error('❌ Error sending password changed email:', error.message);
    throw new Error(`Failed to send password changed email: ${error.message}`);
  }
};

module.exports = {
  sendPasswordResetEmail,
  sendWelcomeEmail,
  sendPasswordChangedEmail,
  transporter,
  initializeTransporter
};
