const express = require('express');
const router = express.Router();
const db = require('../db');
const { requireAuth } = require('../middleware/auth');

// GET /stats — referral stats for the authed user
router.get('/stats', requireAuth, async (req, res) => {
    try {
        const userId = req.user.id;

        // Get referral code
        const [users] = await db.query('SELECT referral_code FROM users WHERE id = ?', [userId]);
        const referralCode = users[0]?.referral_code || null;

        // Count total referrals
        const [countResult] = await db.query(
            'SELECT COUNT(*) as total FROM referrals WHERE referrer_id = ?',
            [userId]
        );

        // Total points
        const [pointsResult] = await db.query(
            'SELECT COALESCE(SUM(points), 0) as total_points FROM referral_points WHERE user_id = ?',
            [userId]
        );

        // Count successful hires (referred users who got accepted)
        const [hiresResult] = await db.query(
            `SELECT COUNT(DISTINCT r.referred_id) as successful_hires
             FROM referrals r
             JOIN applications a ON a.worker_id = r.referred_id
             WHERE r.referrer_id = ? AND a.status = 'accepted'`,
            [userId]
        );

        // List of referred users
        const [referredUsers] = await db.query(
            `SELECT u.id, u.display_name, u.email, u.created_at, r.created_at as referred_at
             FROM referrals r
             JOIN users u ON r.referred_id = u.id
             WHERE r.referrer_id = ?
             ORDER BY r.created_at DESC`,
            [userId]
        );

        res.json({
            referralCode,
            totalReferrals: countResult[0].total,
            totalPoints: pointsResult[0].total_points,
            successfulHires: hiresResult[0].successful_hires,
            referredUsers,
        });
    } catch (error) {
        console.error('Error fetching referral stats:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// GET /points — point history
router.get('/points', requireAuth, async (req, res) => {
    try {
        const [points] = await db.query(
            `SELECT rp.*, u.display_name as referred_user_name
             FROM referral_points rp
             LEFT JOIN referrals r ON rp.referral_id = r.id
             LEFT JOIN users u ON r.referred_id = u.id
             WHERE rp.user_id = ?
             ORDER BY rp.created_at DESC`,
            [req.user.id]
        );
        res.json(points);
    } catch (error) {
        console.error('Error fetching point history:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// GET /code — get own referral code
router.get('/code', requireAuth, async (req, res) => {
    try {
        const [users] = await db.query('SELECT referral_code FROM users WHERE id = ?', [req.user.id]);
        res.json({ referralCode: users[0]?.referral_code || null });
    } catch (error) {
        console.error('Error fetching referral code:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// GET /leaderboard — top 10 referrers
router.get('/leaderboard', async (req, res) => {
    try {
        const [leaders] = await db.query(
            `SELECT u.id, u.display_name, u.avatar_url,
                    COUNT(r.id) as referral_count,
                    COALESCE(SUM(rp.total_points), 0) as total_points
             FROM users u
             JOIN referrals r ON u.id = r.referrer_id
             LEFT JOIN (
                SELECT user_id, SUM(points) as total_points
                FROM referral_points
                GROUP BY user_id
             ) rp ON u.id = rp.user_id
             GROUP BY u.id
             ORDER BY referral_count DESC
             LIMIT 10`
        );
        res.json(leaders);
    } catch (error) {
        console.error('Error fetching leaderboard:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// GET /user/:userId/count — get referral count for a specific user (for employer view)
router.get('/user/:userId/count', async (req, res) => {
    try {
        const [countResult] = await db.query(
            'SELECT COUNT(*) as count FROM referrals WHERE referrer_id = ?',
            [req.params.userId]
        );
        res.json({ count: countResult[0].count });
    } catch (error) {
        console.error('Error fetching user referral count:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

module.exports = router;
