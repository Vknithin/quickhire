const express = require('express');
const router = express.Router();
const db = require('../db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const nodemailer = require('nodemailer');

// Nodemailer transporter
const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
    },
});

let JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
    if (process.env.NODE_ENV === 'production') {
        throw new Error('CRITICAL: JWT_SECRET must be defined in production environment');
    }
    console.warn('WARNING: Using default insecure JWT_SECRET. Do not use in production!');
    JWT_SECRET = 'secret';
}

// Generate a unique referral code like "QH-A7X2K9"
function generateReferralCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = 'QH-';
    for (let i = 0; i < 6; i++) {
        code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
}

// SEND SIGNUP OTP — verify email before creating account
router.post('/send-signup-otp', async (req, res) => {
    try {
        const { email } = req.body;
        if (!email || !email.includes('@')) {
            return res.status(400).json({ error: 'Please provide a valid email address' });
        }

        const [existing] = await db.query('SELECT id FROM users WHERE email = ?', [email]);
        if (existing.length > 0) {
            return res.status(400).json({ error: 'An account with this email already exists' });
        }

        const otp = Math.floor(100000 + Math.random() * 900000).toString();
        const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

        await db.query('DELETE FROM password_reset_tokens WHERE email = ? AND type = ?', [email, 'signup']);
        await db.query(
            'INSERT INTO password_reset_tokens (email, otp, expires_at, type) VALUES (?, ?, ?, ?)',
            [email, otp, expiresAt, 'signup']
        );

        await transporter.sendMail({
            from: `"QuickHire Team" <${process.env.EMAIL_USER}>`,
            to: email,
            subject: 'Verify Your QuickHire Account',
            html: `
                <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 550px; margin: 0 auto; padding: 40px; border: 1px solid #eef2f6; border-radius: 16px; background-color: #ffffff; color: #1a1f36;">
                    <div style="text-align: center; margin-bottom: 30px;">
                        <h1 style="color: #7c3aed; margin: 0; font-size: 28px; font-weight: 800; letter-spacing: -0.5px;">QuickHire</h1>
                        <p style="color: #64748b; font-size: 14px; margin-top: 5px;">Secure Account Verification</p>
                    </div>
                    
                    <div style="background-color: #f8fafc; border-radius: 12px; padding: 30px; text-align: center; margin-bottom: 30px;">
                        <p style="font-size: 16px; line-height: 1.6; margin-bottom: 24px; color: #475569;">
                            Welcome to QuickHire! Please use the following verification code to complete your registration:
                        </p>
                        <div style="font-family: 'Courier New', Courier, monospace; font-size: 42px; font-weight: 800; letter-spacing: 12px; color: #7c3aed; padding: 20px; background: white; border: 2px dashed #cbd5e1; border-radius: 8px; display: inline-block; margin-bottom: 10px;">
                            ${otp}
                        </div>
                        <p style="font-size: 13px; color: #94a3b8; margin-top: 15px;">
                            This code will expire in <strong>10 minutes</strong>.
                        </p>
                    </div>
                    
                    <p style="font-size: 14px; line-height: 1.6; color: #64748b; text-align: center;">
                        If you did not request this email, please ignore it or contact our support team if you have concerns.
                    </p>
                    
                    <div style="border-top: 1px solid #f1f5f9; margin-top: 40px; padding-top: 20px; text-align: center;">
                        <p style="font-size: 12px; color: #94a3b8; margin: 0;">
                            &copy; ${new Date().getFullYear()} QuickHire Inc. All rights reserved.
                        </p>
                    </div>
                </div>
            `,
        });

        res.json({ message: 'Verification code sent.' });
    } catch (error) {
        console.error('Send signup OTP error:', error);
        res.status(500).json({ error: 'Failed to send verification code' });
    }
});

// VERIFY SIGNUP OTP
router.post('/verify-signup-otp', async (req, res) => {
    try {
        const { email, otp } = req.body;
        const [rows] = await db.query(
            'SELECT * FROM password_reset_tokens WHERE email = ? AND otp = ? AND expires_at > NOW() AND type = ?',
            [email, otp, 'signup']
        );
        if (rows.length === 0) return res.status(400).json({ error: 'Invalid or expired code' });
        res.json({ message: 'Email verified' });
    } catch (error) {
        res.status(500).json({ error: 'Internal server error' });
    }
});

// SIGN UP
router.post('/signup', async (req, res) => {
    try {
        const { email, password, role, displayName, referralCode, signupOtp } = req.body;

        if (!email || !email.includes('@')) return res.status(400).json({ error: 'Valid email required' });
        if (!password || password.length < 6) return res.status(400).json({ error: 'Password too short' });

        // MANDATORY OTP FOR ALL
        const [otpRows] = await db.query(
            'SELECT * FROM password_reset_tokens WHERE email = ? AND otp = ? AND expires_at > NOW() AND type = ?',
            [email, signupOtp, 'signup']
        );
        if (otpRows.length === 0) return res.status(400).json({ error: 'Invalid or missing verification code' });

        const [existingUsers] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
        if (existingUsers.length > 0) return res.status(400).json({ error: 'User already exists' });

        const hashedPassword = await bcrypt.hash(password, 10);
        const newReferralCode = generateReferralCode();

        const [result] = await db.query(
            'INSERT INTO users (email, password, role, display_name, referral_code) VALUES (?, ?, ?, ?, ?)',
            [email, hashedPassword, role, displayName, newReferralCode]
        );

        const userId = result.insertId;

        // Clean up OTP
        await db.query('DELETE FROM password_reset_tokens WHERE email = ? AND type = ?', [email, 'signup']);

        const token = jwt.sign({ id: userId, role }, JWT_SECRET, { expiresIn: '7d' });
        res.status(201).json({
            token,
            user: { id: userId, email, role, display_name: displayName, referral_code: newReferralCode }
        });
    } catch (error) {
        console.error('Signup error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// LOGIN
router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        const [users] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
        if (users.length === 0) return res.status(401).json({ error: 'Invalid credentials' });

        const user = users[0];
        const valid = await bcrypt.compare(password, user.password);
        if (!valid) return res.status(401).json({ error: 'Invalid credentials' });

        // MANDATORY OTP FOR ALL LOGIN
        const otp = Math.floor(100000 + Math.random() * 900000).toString();
        const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

        await db.query('DELETE FROM password_reset_tokens WHERE email = ? AND type = ?', [email, 'login']);
        await db.query(
            'INSERT INTO password_reset_tokens (email, otp, expires_at, type) VALUES (?, ?, ?, ?)',
            [email, otp, expiresAt, 'login']
        );

        await transporter.sendMail({
            from: `"QuickHire Security" <${process.env.EMAIL_USER}>`,
            to: email,
            subject: 'Your QuickHire Sign-In Code',
            html: `
                <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 550px; margin: 0 auto; padding: 40px; border: 1px solid #eef2f6; border-radius: 16px; background-color: #ffffff; color: #1a1f36;">
                    <div style="text-align: center; margin-bottom: 30px;">
                        <h1 style="color: #7c3aed; margin: 0; font-size: 28px; font-weight: 800; letter-spacing: -0.5px;">QuickHire</h1>
                        <p style="color: #64748b; font-size: 14px; margin-top: 5px;">Security Verification</p>
                    </div>
                    
                    <div style="background-color: #f8fafc; border-radius: 12px; padding: 30px; text-align: center; margin-bottom: 30px;">
                        <p style="font-size: 16px; line-height: 1.6; margin-bottom: 24px; color: #475569;">
                            We received a sign-in attempt for your account. Please enter the following code to continue:
                        </p>
                        <div style="font-family: 'Courier New', Courier, monospace; font-size: 42px; font-weight: 800; letter-spacing: 12px; color: #1e293b; padding: 20px; background: white; border: 1px solid #e2e8f0; border-radius: 8px; display: inline-block; margin-bottom: 10px; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);">
                            ${otp}
                        </div>
                        <p style="font-size: 13px; color: #94a3b8; margin-top: 15px;">
                            Verification code expires in <strong>10 minutes</strong>.
                        </p>
                    </div>
                    
                    <p style="font-size: 14px; line-height: 1.6; color: #64748b; text-align: center;">
                        <strong>Security Note:</strong> If you did not attempt to sign in, someone else may be trying to access your account. We recommend changing your password immediately.
                    </p>
                    
                    <div style="border-top: 1px solid #f1f5f9; margin-top: 40px; padding-top: 20px; text-align: center;">
                        <p style="font-size: 12px; color: #94a3b8; margin: 0;">
                            &copy; ${new Date().getFullYear()} QuickHire Inc. All rights reserved.
                        </p>
                    </div>
                </div>
            `,
        });

        res.json({ requiresOtp: true, email });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// VERIFY LOGIN OTP
router.post('/verify-login-otp', async (req, res) => {
    try {
        const { email, otp } = req.body;
        const [rows] = await db.query(
            'SELECT * FROM password_reset_tokens WHERE email = ? AND otp = ? AND expires_at > NOW() AND type = ?',
            [email, otp, 'login']
        );
        if (rows.length === 0) return res.status(400).json({ error: 'Invalid or expired code' });

        await db.query('DELETE FROM password_reset_tokens WHERE email = ? AND type = ?', [email, 'login']);

        const [users] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
        const user = users[0];
        const token = jwt.sign({ id: user.id, role: user.role }, JWT_SECRET, { expiresIn: '7d' });

        res.json({
            token,
            user: { id: user.id, email: user.email, role: user.role, display_name: user.display_name, referral_code: user.referral_code }
        });
    } catch (error) {
        console.error('Verify login OTP error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// FORGOT/RESET flows...
router.post('/forgot-password', async (req, res) => {
    try {
        const { email } = req.body;
        const otp = Math.floor(100000 + Math.random() * 900000).toString();
        const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
        await db.query('DELETE FROM password_reset_tokens WHERE email = ? AND type = ?', [email, 'reset']);
        await db.query('INSERT INTO password_reset_tokens (email, otp, expires_at, type) VALUES (?, ?, ?, ?)', [email, otp, expiresAt, 'reset']);
        await transporter.sendMail({
            from: `"QuickHire Support" <${process.env.EMAIL_USER}>`,
            to: email,
            subject: 'Reset Your QuickHire Password',
            html: `
                <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 550px; margin: 0 auto; padding: 40px; border: 1px solid #eef2f6; border-radius: 16px; background-color: #ffffff; color: #1a1f36;">
                    <div style="text-align: center; margin-bottom: 30px;">
                        <h1 style="color: #7c3aed; margin: 0; font-size: 28px; font-weight: 800; letter-spacing: -0.5px;">QuickHire</h1>
                        <p style="color: #64748b; font-size: 14px; margin-top: 5px;">Password Recovery</p>
                    </div>
                    
                    <div style="background-color: #fff1f2; border-radius: 12px; padding: 30px; text-align: center; margin-bottom: 30px;">
                        <p style="font-size: 16px; line-height: 1.6; margin-bottom: 24px; color: #9f1239;">
                            You requested a password reset. Please use the following code to proceed:
                        </p>
                        <div style="font-family: 'Courier New', Courier, monospace; font-size: 42px; font-weight: 800; letter-spacing: 12px; color: #be123c; padding: 20px; background: white; border: 2px solid #fecdd3; border-radius: 8px; display: inline-block; margin-bottom: 10px;">
                            ${otp}
                        </div>
                    </div>
                    
                    <p style="font-size: 14px; line-height: 1.6; color: #64748b; text-align: center;">
                        If you did not request a password reset, please ignore this email. Your current password will remain unchanged.
                    </p>
                    
                    <div style="border-top: 1px solid #f1f5f9; margin-top: 40px; padding-top: 20px; text-align: center;">
                        <p style="font-size: 12px; color: #94a3b8; margin: 0;">
                            &copy; ${new Date().getFullYear()} QuickHire Inc. All rights reserved.
                        </p>
                    </div>
                </div>
            `,
        });
        res.json({ message: 'OTP sent' });
    } catch (error) { res.status(500).json({ error: 'Error' }); }
});

router.post('/verify-otp', async (req, res) => {
    try {
        const { email, otp } = req.body;
        const [rows] = await db.query('SELECT * FROM password_reset_tokens WHERE email = ? AND otp = ? AND type = ?', [email, otp, 'reset']);
        if (rows.length === 0) return res.status(400).json({ error: 'Invalid' });
        res.json({ message: 'OK' });
    } catch (error) { res.status(500).json({ error: 'Error' }); }
});

router.post('/reset-password', async (req, res) => {
    try {
        const { email, otp, newPassword } = req.body;
        const hashed = await bcrypt.hash(newPassword, 10);
        await db.query('UPDATE users SET password = ? WHERE email = ?', [hashed, email]);
        await db.query('DELETE FROM password_reset_tokens WHERE email = ? AND type = ?', [email, 'reset']);
        res.json({ message: 'Done' });
    } catch (error) { res.status(500).json({ error: 'Error' }); }
});

module.exports = router;
