const nodemailer = require('nodemailer');
const crypto = require('crypto');
const User = require('../models/mongodb/User');
const bcrypt = require('bcryptjs');

class PasswordResetService {
  constructor() {
    // Store reset tokens in memory (replace with Redis/DB in production)
    this.resetTokens = new Map();
    
    // Configure email transporter
    this.transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASSWORD
      }
    });
  }

  /**
   * Generate password reset token
   */
  generateResetToken() {
    return crypto.randomBytes(32).toString('hex');
  }

  /**
   * Request password reset
   */
  async requestReset(email) {
    try {
      const user = await User.findOne({ email });
      if (!user) {
        // Don't reveal if email exists for security
        return { success: true, message: 'If email exists, reset link sent' };
      }

      // Generate token with expiry (30 minutes)
      const resetToken = this.generateResetToken();
      const expiresAt = Date.now() + 30 * 60 * 1000;

      // Store token
      this.resetTokens.set(resetToken, {
        userId: user._id,
        email: user.email,
        expiresAt
      });

      // Create reset URL
      const resetUrl = `${process.env.FRONTEND_URL || 'http://localhost:3001'}/reset-password?token=${resetToken}`;

      // Send email
      const mailOptions = {
        from: process.env.EMAIL_USER,
        to: email,
        subject: 'Bonsai - Password Reset Request',
        html: this.getResetEmailTemplate(user.name, resetUrl)
      };

      await this.transporter.sendMail(mailOptions);

      return { 
        success: true, 
        message: 'Password reset link sent to email'
      };
    } catch (error) {
      console.error('Password reset request error:', error);
      return { 
        success: false, 
        message: 'Failed to process reset request',
        error: error.message
      };
    }
  }

  /**
   * Verify reset token
   */
  verifyResetToken(token) {
    const tokenData = this.resetTokens.get(token);
    
    if (!tokenData) {
      return { valid: false, message: 'Invalid or expired token' };
    }

    if (tokenData.expiresAt < Date.now()) {
      this.resetTokens.delete(token);
      return { valid: false, message: 'Token has expired' };
    }

    return { valid: true, email: tokenData.email };
  }

  /**
   * Reset password with token
   */
  async resetPassword(token, newPassword) {
    try {
      const tokenData = this.resetTokens.get(token);

      if (!tokenData) {
        return { 
          success: false, 
          message: 'Invalid or expired reset token'
        };
      }

      if (tokenData.expiresAt < Date.now()) {
        this.resetTokens.delete(token);
        return { 
          success: false, 
          message: 'Reset token has expired'
        };
      }

      // Validate password strength
      if (!newPassword || newPassword.length < 6) {
        return { 
          success: false, 
          message: 'Password must be at least 6 characters'
        };
      }

      // Hash new password
      const hashedPassword = await bcrypt.hash(newPassword, 8);

      // Update user password
      const user = await User.findByIdAndUpdate(
        tokenData.userId,
        { password: hashedPassword },
        { new: true }
      );

      if (!user) {
        return { 
          success: false, 
          message: 'User not found'
        };
      }

      // Delete used token
      this.resetTokens.delete(token);

      // Send confirmation email
      const mailOptions = {
        from: process.env.EMAIL_USER,
        to: tokenData.email,
        subject: 'Bonsai - Password Changed Successfully',
        html: this.getResetSuccessEmailTemplate(user.name)
      };

      try {
        await this.transporter.sendMail(mailOptions);
      } catch (emailError) {
        console.error('Confirmation email failed:', emailError);
        // Don't fail the reset if confirmation email fails
      }

      return { 
        success: true, 
        message: 'Password reset successfully'
      };
    } catch (error) {
      console.error('Password reset error:', error);
      return { 
        success: false, 
        message: 'Failed to reset password',
        error: error.message
      };
    }
  }

  /**
   * Email template for reset link
   */
  getResetEmailTemplate(name, resetUrl) {
    return `
      <div style="font-family: Arial, sans-serif; background-color: #f5f5f5; padding: 20px;">
        <div style="max-width: 600px; margin: 0 auto; background-color: white; padding: 30px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
          <h1 style="color: #2c5530; margin-bottom: 20px;">Password Reset Request</h1>
          
          <p style="color: #333; font-size: 16px; margin-bottom: 15px;">Hello ${name},</p>
          
          <p style="color: #666; font-size: 14px; margin-bottom: 20px;">
            We received a request to reset your password. Click the button below to create a new password.
          </p>
          
          <div style="text-align: center; margin: 30px 0;">
            <a href="${resetUrl}" style="background-color: #667eea; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; font-weight: bold; display: inline-block;">
              Reset Password
            </a>
          </div>
          
          <p style="color: #999; font-size: 12px; margin-bottom: 10px;">
            Or copy this link in your browser:
          </p>
          <p style="color: #667eea; font-size: 12px; word-break: break-all; margin-bottom: 20px;">
            ${resetUrl}
          </p>
          
          <p style="color: #999; font-size: 12px; margin-bottom: 10px;">
            This link will expire in 30 minutes.
          </p>
          
          <p style="color: #999; font-size: 12px; margin-bottom: 10px;">
            If you didn't request a password reset, you can ignore this email.
          </p>
          
          <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
          
          <p style="color: #999; font-size: 12px; text-align: center;">
            © 2025 Bonsai. All rights reserved.
          </p>
        </div>
      </div>
    `;
  }

  /**
   * Email template for successful reset
   */
  getResetSuccessEmailTemplate(name) {
    return `
      <div style="font-family: Arial, sans-serif; background-color: #f5f5f5; padding: 20px;">
        <div style="max-width: 600px; margin: 0 auto; background-color: white; padding: 30px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
          <h1 style="color: #27ae60; margin-bottom: 20px;">Password Changed Successfully</h1>
          
          <p style="color: #333; font-size: 16px; margin-bottom: 15px;">Hello ${name},</p>
          
          <p style="color: #666; font-size: 14px; margin-bottom: 20px;">
            Your password has been successfully reset. You can now log in with your new password.
          </p>
          
          <div style="background-color: #f0f8f0; border-left: 4px solid #27ae60; padding: 15px; margin: 20px 0; border-radius: 4px;">
            <p style="color: #27ae60; font-weight: bold; margin: 0;">✓ Your account is secure</p>
          </div>
          
          <p style="color: #999; font-size: 12px; margin-bottom: 10px;">
            If you didn't make this change, please contact us immediately.
          </p>
          
          <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
          
          <p style="color: #999; font-size: 12px; text-align: center;">
            © 2025 Bonsai. All rights reserved.
          </p>
        </div>
      </div>
    `;
  }

  /**
   * Clean up expired tokens periodically
   */
  cleanupExpiredTokens() {
    for (const [token, data] of this.resetTokens.entries()) {
      if (data.expiresAt < Date.now()) {
        this.resetTokens.delete(token);
      }
    }
  }
}

// Run cleanup every hour (skip scheduling during tests to avoid open handles)
if (process.env.NODE_ENV !== 'test') {
  setInterval(() => {
    const service = new PasswordResetService();
    service.cleanupExpiredTokens();
  }, 60 * 60 * 1000);
}

module.exports = new PasswordResetService();
