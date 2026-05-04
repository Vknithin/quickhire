const express = require('express');
const router = express.Router();
const db = require('../db');
const { requireAuth, requireRole } = require('../middleware/auth');

// All admin routes require authentication AND admin role
router.use(requireAuth, requireRole('admin'));

// ─── GET /api/admin/stats ─────────────────────────────────────────────────────
router.get('/stats', async (req, res) => {
    try {
        const [[{ totalUsers }]]        = await db.query('SELECT COUNT(*) AS totalUsers FROM users WHERE role != "admin"');
        const [[{ totalCandidates }]]   = await db.query('SELECT COUNT(*) AS totalCandidates FROM users WHERE role = "worker"');
        const [[{ totalCompanies }]]    = await db.query('SELECT COUNT(*) AS totalCompanies FROM users WHERE role = "employer"');
        const [[{ totalJobs }]]         = await db.query('SELECT COUNT(*) AS totalJobs FROM jobs');
        const [[{ openJobs }]]          = await db.query('SELECT COUNT(*) AS openJobs FROM jobs WHERE status = "open"');
        const [[{ totalApplications }]] = await db.query('SELECT COUNT(*) AS totalApplications FROM applications');
        const [[{ totalCourses }]]      = await db.query('SELECT COUNT(*) AS totalCourses FROM courses');
        const [[{ newUsersThisWeek }]]  = await db.query(
            'SELECT COUNT(*) AS newUsersThisWeek FROM users WHERE created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)'
        );

        res.json({
            totalUsers,
            totalCandidates,
            totalCompanies,
            totalJobs,
            openJobs,
            totalApplications,
            totalCourses,
            newUsersThisWeek,
        });
    } catch (err) {
        console.error('Admin stats error:', err);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// ─── GET /api/admin/users ─────────────────────────────────────────────────────
router.get('/users', async (req, res) => {
    try {
        const [users] = await db.query(`
            SELECT 
                u.id, u.email, u.role, u.display_name, u.created_at,
                (SELECT COUNT(*) FROM jobs WHERE employer_id = u.id) AS job_count,
                (SELECT COUNT(*) FROM applications WHERE worker_id = u.id) AS application_count
            FROM users u
            WHERE u.role != 'admin'
            ORDER BY u.created_at DESC
        `);
        res.json(users);
    } catch (err) {
        console.error('Admin get users error:', err);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// ─── DELETE /api/admin/users/:id ─────────────────────────────────────────────
router.delete('/users/:id', async (req, res) => {
    try {
        const userId = req.params.id;

        // Prevent deleting another admin
        const [rows] = await db.query('SELECT role FROM users WHERE id = ?', [userId]);
        if (rows.length === 0) return res.status(404).json({ error: 'User not found' });
        if (rows[0].role === 'admin') return res.status(403).json({ error: 'Cannot delete admin accounts' });

        await db.query('DELETE FROM users WHERE id = ?', [userId]);
        res.json({ message: 'User deleted successfully' });
    } catch (err) {
        console.error('Admin delete user error:', err);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// ─── GET /api/admin/jobs ──────────────────────────────────────────────────────
router.get('/jobs', async (req, res) => {
    try {
        const [jobs] = await db.query(`
            SELECT 
                j.id, j.title, j.location, j.job_type, j.status, j.created_at,
                u.display_name AS company_name, u.email AS company_email,
                (SELECT COUNT(*) FROM applications WHERE job_id = j.id) AS application_count
            FROM jobs j
            JOIN users u ON j.employer_id = u.id
            ORDER BY j.created_at DESC
        `);
        res.json(jobs);
    } catch (err) {
        console.error('Admin get jobs error:', err);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// ─── DELETE /api/admin/jobs/:id ───────────────────────────────────────────────
router.delete('/jobs/:id', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT id FROM jobs WHERE id = ?', [req.params.id]);
        if (rows.length === 0) return res.status(404).json({ error: 'Job not found' });

        await db.query('DELETE FROM jobs WHERE id = ?', [req.params.id]);
        res.json({ message: 'Job deleted successfully' });
    } catch (err) {
        console.error('Admin delete job error:', err);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// ─── GET /api/admin/courses ───────────────────────────────────────────────────
router.get('/courses', async (req, res) => {
    try {
        const [courses] = await db.query(`
            SELECT 
                c.id, c.title, c.category, c.difficulty, c.mode, c.price, c.status, c.created_at,
                u.display_name AS company_name,
                (SELECT COUNT(*) FROM course_enrollments WHERE course_id = c.id) AS enrollment_count
            FROM courses c
            JOIN users u ON c.employer_id = u.id
            ORDER BY c.created_at DESC
        `);
        res.json(courses);
    } catch (err) {
        console.error('Admin get courses error:', err);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// ─── DELETE /api/admin/courses/:id ───────────────────────────────────────────
router.delete('/courses/:id', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT id FROM courses WHERE id = ?', [req.params.id]);
        if (rows.length === 0) return res.status(404).json({ error: 'Course not found' });

        await db.query('DELETE FROM courses WHERE id = ?', [req.params.id]);
        res.json({ message: 'Course deleted successfully' });
    } catch (err) {
        console.error('Admin delete course error:', err);
        res.status(500).json({ error: 'Internal server error' });
    }
});

module.exports = router;
