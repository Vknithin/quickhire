const express = require('express');
const router = express.Router();
const db = require('../db');
const { requireAuth } = require('../middleware/auth');

// GET All Freelancers (Public API)
router.get('/browse/freelancers', async (req, res) => {
    try {
        const [freelancers] = await db.query(`
            SELECT 
                wp.user_id, wp.full_name, wp.phone, wp.headline, wp.skills, wp.experience_years, 
                wp.portfolio_url, u.avatar_url 
            FROM worker_profiles wp
            JOIN users u ON wp.user_id = u.id
            WHERE wp.employment_type = 'Freelancer'
        `);
        res.json(freelancers);
    } catch (error) {
        console.error('Error fetching freelancers:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// GET Profile by User ID (authenticated)
router.get('/:userId', requireAuth, async (req, res) => {
    try {
        const userId = req.params.userId;

        // First, determine user role
        const [users] = await db.query('SELECT role FROM users WHERE id = ?', [userId]);
        if (users.length === 0) {
            return res.status(404).json({ error: 'User not found' });
        }
        const role = users[0].role;

        if (role === 'employer') {
            const [profiles] = await db.query(
                'SELECT p.*, u.email FROM employer_profiles p JOIN users u ON p.user_id = u.id WHERE p.user_id = ?', 
                [userId]
            );
            return res.json({ role, profile: profiles[0] || null });
        } else {
            const [profiles] = await db.query(
                'SELECT p.*, u.email FROM worker_profiles p JOIN users u ON p.user_id = u.id WHERE p.user_id = ?', 
                [userId]
            );
            return res.json({ role, profile: profiles[0] || null });
        }
    } catch (error) {
        console.error('Error fetching profile:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// UPDATE/CREATE Profile (only your own)
router.put('/:userId', requireAuth, async (req, res) => {
    try {
        const userId = req.params.userId;

        // Only allow users to update their own profile
        if (parseInt(userId) !== req.user.id) {
            return res.status(403).json({ error: 'You can only update your own profile' });
        }

        const { role, ...profileData } = req.body;

        if (role === 'employer') {
            const { companyName, companyWebsite, companyDescription, logoUrl, location } = profileData;

            // Check if profile exists
            const [existing] = await db.query('SELECT id FROM employer_profiles WHERE user_id = ?', [userId]);

            if (existing.length > 0) {
                await db.query(
                    'UPDATE employer_profiles SET company_name=?, company_website=?, company_description=?, logo_url=?, location=? WHERE user_id=?',
                    [companyName, companyWebsite, companyDescription, logoUrl, location, userId]
                );
            } else {
                await db.query(
                    'INSERT INTO employer_profiles (user_id, company_name, company_website, company_description, logo_url, location) VALUES (?, ?, ?, ?, ?, ?)',
                    [userId, companyName, companyWebsite, companyDescription, logoUrl, location]
                );
            }
        } else {
            const { fullName, phone, resumeUrl, skills, experienceYears, education, portfolioUrl, headline, about, employmentType } = profileData;

            const [existing] = await db.query('SELECT id FROM worker_profiles WHERE user_id = ?', [userId]);

            if (existing.length > 0) {
                await db.query(
                    'UPDATE worker_profiles SET full_name=?, phone=?, resume_url=?, skills=?, experience_years=?, education=?, portfolio_url=?, headline=?, about=?, employment_type=? WHERE user_id=?',
                    [fullName, phone, resumeUrl, skills, experienceYears, education, portfolioUrl, headline, about, employmentType || 'Full-Time Professional', userId]
                );
            } else {
                await db.query(
                    'INSERT INTO worker_profiles (user_id, full_name, phone, resume_url, skills, experience_years, education, portfolio_url, headline, about, employment_type) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
                    [userId, fullName, phone, resumeUrl, skills, experienceYears, education, portfolioUrl, headline, about, employmentType || 'Full-Time Professional']
                );
            }
        }

        res.json({ message: 'Profile updated successfully' });
    } catch (error) {
        console.error('Error updating profile:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

module.exports = router;
