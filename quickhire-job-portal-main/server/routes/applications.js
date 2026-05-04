const express = require('express');
const router = express.Router();
const db = require('../db');
const { requireAuth, requireRole } = require('../middleware/auth');

// POST - Apply to a job (worker only)
router.post('/', requireAuth, requireRole('worker'), async (req, res) => {
    try {
        const workerId = req.user.id;
        const { jobId } = req.body;

        if (!jobId) {
            return res.status(400).json({ error: 'jobId is required' });
        }

        // Check if job exists and is open
        const [jobs] = await db.query('SELECT * FROM jobs WHERE id = ? AND status = "open"', [jobId]);
        if (jobs.length === 0) {
            return res.status(404).json({ error: 'Job not found or no longer accepting applications' });
        }

        // Check if user has completed profile
        const [profiles] = await db.query('SELECT * FROM worker_profiles WHERE user_id = ?', [workerId]);
        if (profiles.length === 0) {
            return res.status(400).json({ error: 'Please create your profile before applying' });
        }
        
        const profile = profiles[0];
        if (!profile.full_name || !profile.resume_url || !profile.skills || profile.experience_years === null) {
            return res.status(400).json({ error: 'Please complete your profile (name, resume, skills, and experience) before applying' });
        }

        // Check if already applied
        const [existing] = await db.query('SELECT * FROM applications WHERE job_id = ? AND worker_id = ?', [jobId, workerId]);
        if (existing.length > 0) {
            return res.status(400).json({ error: 'You have already applied to this job' });
        }

        const [result] = await db.query(
            'INSERT INTO applications (job_id, worker_id, status) VALUES (?, ?, "pending")',
            [jobId, workerId]
        );

        res.status(201).json({ id: result.insertId, message: 'Application submitted successfully' });
    } catch (error) {
        console.error('Error applying to job:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// GET - Get applications for a specific job (employer who owns the job)
router.get('/job/:jobId', requireAuth, requireRole('employer'), async (req, res) => {
    try {
        const { jobId } = req.params;

        // Verify employer owns this job
        const [jobs] = await db.query('SELECT * FROM jobs WHERE id = ? AND employer_id = ?', [jobId, req.user.id]);
        if (jobs.length === 0) {
            return res.status(403).json({ error: 'You do not own this job listing' });
        }

        const [applications] = await db.query(
            `SELECT a.*, u.email, u.display_name, wp.full_name, wp.skills, wp.experience_years, wp.education, wp.portfolio_url, wp.resume_url
             FROM applications a
             JOIN users u ON a.worker_id = u.id
             LEFT JOIN worker_profiles wp ON a.worker_id = wp.user_id
             WHERE a.job_id = ?
             ORDER BY a.created_at DESC`,
            [jobId]
        );

        res.json(applications);
    } catch (error) {
        console.error('Error fetching applications:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// GET - Get applications by worker (their own applications)
router.get('/worker', requireAuth, requireRole('worker'), async (req, res) => {
    try {
        const [applications] = await db.query(
            `SELECT a.*, j.title, j.location, j.salary_range, j.job_type, j.status as job_status, u.display_name as company_name
             FROM applications a
             JOIN jobs j ON a.job_id = j.id
             JOIN users u ON j.employer_id = u.id
             WHERE a.worker_id = ?
             ORDER BY a.created_at DESC`,
            [req.user.id]
        );

        res.json(applications);
    } catch (error) {
        console.error('Error fetching worker applications:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// GET - Get application count per job for an employer
router.get('/counts/employer', requireAuth, requireRole('employer'), async (req, res) => {
    try {
        const [counts] = await db.query(
            `SELECT j.id as job_id, COUNT(a.id) as application_count
             FROM jobs j
             LEFT JOIN applications a ON j.id = a.job_id
             WHERE j.employer_id = ?
             GROUP BY j.id`,
            [req.user.id]
        );

        // Also get total count
        const [total] = await db.query(
            `SELECT COUNT(a.id) as total
             FROM applications a
             JOIN jobs j ON a.job_id = j.id
             WHERE j.employer_id = ?`,
            [req.user.id]
        );

        res.json({ counts, total: total[0]?.total || 0 });
    } catch (error) {
        console.error('Error fetching application counts:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// PUT - Update application status (employer only — accept/reject)
router.put('/:id', requireAuth, requireRole('employer'), async (req, res) => {
    try {
        const { status } = req.body;
        const applicationId = req.params.id;

        if (!['accepted', 'rejected'].includes(status)) {
            return res.status(400).json({ error: 'Status must be "accepted" or "rejected"' });
        }

        // Verify employer owns the job tied to this application
        const [apps] = await db.query(
            `SELECT a.*, j.employer_id FROM applications a
             JOIN jobs j ON a.job_id = j.id
             WHERE a.id = ?`,
            [applicationId]
        );

        if (apps.length === 0) {
            return res.status(404).json({ error: 'Application not found' });
        }

        if (apps[0].employer_id !== req.user.id) {
            return res.status(403).json({ error: 'You do not own this job listing' });
        }

        await db.query('UPDATE applications SET status = ? WHERE id = ?', [status, applicationId]);

        // If accepted, check if this worker was referred and award bonus points
        if (status === 'accepted') {
            const workerId = apps[0].worker_id;
            const [referralRows] = await db.query(
                'SELECT * FROM referrals WHERE referred_id = ?',
                [workerId]
            );
            if (referralRows.length > 0) {
                const referral = referralRows[0];
                // Check if bonus was already awarded for this referral
                const [existingBonus] = await db.query(
                    "SELECT id FROM referral_points WHERE referral_id = ? AND reason LIKE '%hired%'",
                    [referral.id]
                );
                if (existingBonus.length === 0) {
                    await db.query(
                        'INSERT INTO referral_points (user_id, points, reason, referral_id) VALUES (?, ?, ?, ?)',
                        [referral.referrer_id, 25, 'Referred user got hired', referral.id]
                    );
                }
            }
        }

        res.json({ message: `Application ${status}` });
    } catch (error) {
        console.error('Error updating application:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// DELETE - Withdraw application (worker only)
router.delete('/:id', requireAuth, requireRole('worker'), async (req, res) => {
    try {
        const applicationId = req.params.id;

        // Only allow deleting own applications
        const [apps] = await db.query('SELECT * FROM applications WHERE id = ? AND worker_id = ?', [applicationId, req.user.id]);
        if (apps.length === 0) {
            return res.status(404).json({ error: 'Application not found' });
        }

        await db.query('DELETE FROM applications WHERE id = ?', [applicationId]);
        res.json({ message: 'Application withdrawn' });
    } catch (error) {
        console.error('Error withdrawing application:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

module.exports = router;
