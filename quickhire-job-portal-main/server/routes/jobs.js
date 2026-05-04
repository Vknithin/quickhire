const express = require('express');
const router = express.Router();
const db = require('../db');
const { requireAuth, requireRole, optionalAuth } = require('../middleware/auth');

// GET all jobs (public) — supports search & filters via query params
router.get('/', async (req, res) => {
    try {
        const { q, type, location, salaryMin, salaryMax } = req.query;

        let sql = `SELECT j.*, u.display_name as company_name
                    FROM jobs j
                    JOIN users u ON j.employer_id = u.id`;
        const conditions = [];
        const params = [];

        // Keyword search across title, description, location, company name
        if (q) {
            conditions.push(`(j.title LIKE ? OR j.description LIKE ? OR j.location LIKE ? OR u.display_name LIKE ?)`);
            const like = `%${q}%`;
            params.push(like, like, like, like);
        }

        // Job type filter (comma-separated for multiple, e.g. "full-time,remote")
        if (type) {
            const types = type.split(',').map(t => t.trim()).filter(Boolean);
            if (types.length > 0) {
                conditions.push(`j.job_type IN (${types.map(() => '?').join(',')})`);
                params.push(...types);
            }
        }

        // Location filter
        if (location) {
            conditions.push(`j.location LIKE ?`);
            params.push(`%${location}%`);
        }

        // Salary range filter
        if (salaryMin) {
            conditions.push(`j.salary_range >= ?`);
            params.push(salaryMin);
        }
        if (salaryMax) {
            conditions.push(`j.salary_range <= ?`);
            params.push(salaryMax);
        }

        if (conditions.length > 0) {
            sql += ` WHERE ` + conditions.join(' AND ');
        }

        sql += ` ORDER BY j.created_at DESC LIMIT 100`;

        const [jobs] = await db.query(sql, params);
        res.json(jobs);
    } catch (error) {
        console.error('Error fetching jobs:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// GET jobs by employer (authenticated employer)
// IMPORTANT: must be BEFORE /:id to avoid "employer" being matched as :id
router.get('/employer/:employerId', requireAuth, async (req, res) => {
    try {
        const [jobs] = await db.query('SELECT * FROM jobs WHERE employer_id = ? ORDER BY created_at DESC', [req.params.employerId]);
        res.json(jobs);
    } catch (error) {
        console.error('Error fetching employer jobs:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// GET single job by ID (public)
router.get('/:id', async (req, res) => {
    try {
        const [jobs] = await db.query(
            `SELECT j.*, u.display_name as company_name, u.email as employer_email,
                    ep.company_website, ep.company_description, ep.logo_url, ep.location as company_location
             FROM jobs j
             JOIN users u ON j.employer_id = u.id
             LEFT JOIN employer_profiles ep ON j.employer_id = ep.user_id
             WHERE j.id = ?`,
            [req.params.id]
        );

        if (jobs.length === 0) {
            return res.status(404).json({ error: 'Job not found' });
        }

        // Also count applications
        const [countResult] = await db.query('SELECT COUNT(*) as count FROM applications WHERE job_id = ?', [req.params.id]);

        res.json({ ...jobs[0], application_count: countResult[0].count });
    } catch (error) {
        console.error('Error fetching job:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// POST a new job (employer only)
router.post('/', requireAuth, requireRole('employer'), async (req, res) => {
    try {
        const { title, description, location, salaryRange, jobType, status } = req.body;
        const employerId = req.user.id;

        const [result] = await db.query(
            'INSERT INTO jobs (employer_id, title, description, location, salary_range, job_type, status) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [employerId, title, description, location, salaryRange, jobType, status || 'open']
        );
        res.status(201).json({ id: result.insertId, message: 'Job created successfully' });
    } catch (error) {
        console.error('Error creating job:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// PUT - Update a job (employer who owns it)
router.put('/:id', requireAuth, requireRole('employer'), async (req, res) => {
    try {
        const jobId = req.params.id;

        // Verify ownership
        const [existing] = await db.query('SELECT * FROM jobs WHERE id = ? AND employer_id = ?', [jobId, req.user.id]);
        if (existing.length === 0) {
            return res.status(403).json({ error: 'You do not own this job listing' });
        }

        const { title, description, location, salaryRange, jobType, status } = req.body;

        await db.query(
            'UPDATE jobs SET title=?, description=?, location=?, salary_range=?, job_type=?, status=? WHERE id = ?',
            [title, description, location, salaryRange, jobType, status, jobId]
        );

        res.json({ message: 'Job updated successfully' });
    } catch (error) {
        console.error('Error updating job:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// PATCH - Toggle job status (employer who owns it)
router.patch('/:id/status', requireAuth, requireRole('employer'), async (req, res) => {
    try {
        const jobId = req.params.id;
        const { status } = req.body;

        if (!['open', 'closed'].includes(status)) {
            return res.status(400).json({ error: 'Status must be "open" or "closed"' });
        }

        const [existing] = await db.query('SELECT * FROM jobs WHERE id = ? AND employer_id = ?', [jobId, req.user.id]);
        if (existing.length === 0) {
            return res.status(403).json({ error: 'You do not own this job listing' });
        }

        await db.query('UPDATE jobs SET status = ? WHERE id = ?', [status, jobId]);
        res.json({ message: `Job ${status === 'open' ? 'reopened' : 'closed'} successfully` });
    } catch (error) {
        console.error('Error toggling job status:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// DELETE a job (employer who owns it)
router.delete('/:id', requireAuth, requireRole('employer'), async (req, res) => {
    try {
        const jobId = req.params.id;

        // Verify ownership
        const [existing] = await db.query('SELECT * FROM jobs WHERE id = ? AND employer_id = ?', [jobId, req.user.id]);
        if (existing.length === 0) {
            return res.status(403).json({ error: 'You do not own this job listing' });
        }

        await db.query('DELETE FROM jobs WHERE id = ?', [jobId]);
        res.json({ message: 'Job deleted' });
    } catch (error) {
        console.error('Error deleting job:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

module.exports = router;
