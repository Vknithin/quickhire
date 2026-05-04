const express = require('express');
const router = express.Router();
const db = require('../db');
const { requireAuth, requireRole } = require('../middleware/auth');

// GET all active courses (public) — supports search & filters
router.get('/', async (req, res) => {
    try {
        const { q, category, difficulty, mode } = req.query;

        let sql = `SELECT c.*, u.display_name as company_name, j.title as job_title
                    FROM courses c
                    JOIN users u ON c.employer_id = u.id
                    LEFT JOIN jobs j ON c.job_id = j.id`;
        const conditions = [];
        const params = [];

        if (q) {
            conditions.push(`(c.title LIKE ? OR c.description LIKE ? OR c.category LIKE ? OR u.display_name LIKE ?)`);
            const like = `%${q}%`;
            params.push(like, like, like, like);
        }

        if (category) {
            conditions.push(`c.category = ?`);
            params.push(category);
        }

        if (difficulty) {
            conditions.push(`c.difficulty = ?`);
            params.push(difficulty);
        }

        if (mode) {
            conditions.push(`c.mode = ?`);
            params.push(mode);
        }

        if (conditions.length > 0) {
            sql += ` WHERE ` + conditions.join(' AND ');
        }

        sql += ` ORDER BY c.created_at DESC LIMIT 100`;

        const [courses] = await db.query(sql, params);
        res.json(courses);
    } catch (error) {
        console.error('Error fetching courses:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// GET enrolled courses for the logged-in worker
// IMPORTANT: must be BEFORE /:id to avoid "enrolled" being matched as :id
router.get('/enrolled', requireAuth, async (req, res) => {
    try {
        const [courses] = await db.query(
            `SELECT c.*, u.display_name as company_name, j.title as job_title,
                    ce.status as enrollment_status, ce.enrolled_at, ce.completed_at
             FROM course_enrollments ce
             JOIN courses c ON ce.course_id = c.id
             JOIN users u ON c.employer_id = u.id
             LEFT JOIN jobs j ON c.job_id = j.id
             WHERE ce.worker_id = ?
             ORDER BY ce.enrolled_at DESC`,
            [req.user.id]
        );
        res.json(courses);
    } catch (error) {
        console.error('Error fetching enrolled courses:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// GET completed certifications for a user (public — for profile display)
router.get('/completed/:userId', async (req, res) => {
    try {
        const [certs] = await db.query(
            `SELECT c.id, c.title, c.category, c.difficulty, c.certificate_provided,
                    u.display_name as company_name,
                    j.title as job_title,
                    ce.completed_at
             FROM course_enrollments ce
             JOIN courses c ON ce.course_id = c.id
             JOIN users u ON c.employer_id = u.id
             LEFT JOIN jobs j ON c.job_id = j.id
             WHERE ce.worker_id = ? AND ce.status = 'completed'
             ORDER BY ce.completed_at DESC`,
            [req.params.userId]
        );
        res.json(certs);
    } catch (error) {
        console.error('Error fetching completed certifications:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// GET courses by employer
router.get('/employer/:employerId', requireAuth, async (req, res) => {
    try {
        const [courses] = await db.query(
            `SELECT c.*, j.title as job_title,
                    (SELECT COUNT(*) FROM course_enrollments WHERE course_id = c.id) as enrollment_count
             FROM courses c
             LEFT JOIN jobs j ON c.job_id = j.id
             WHERE c.employer_id = ?
             ORDER BY c.created_at DESC`,
            [req.params.employerId]
        );
        res.json(courses);
    } catch (error) {
        console.error('Error fetching employer courses:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// GET single course by ID (public)
router.get('/:id', async (req, res) => {
    try {
        const [courses] = await db.query(
            `SELECT c.*, u.display_name as company_name, u.email as employer_email,
                    ep.company_website, ep.company_description, ep.logo_url,
                    j.title as job_title, j.id as linked_job_id
             FROM courses c
             JOIN users u ON c.employer_id = u.id
             LEFT JOIN employer_profiles ep ON c.employer_id = ep.user_id
             LEFT JOIN jobs j ON c.job_id = j.id
             WHERE c.id = ?`,
            [req.params.id]
        );

        if (courses.length === 0) {
            return res.status(404).json({ error: 'Course not found' });
        }

        const [countResult] = await db.query(
            'SELECT COUNT(*) as count FROM course_enrollments WHERE course_id = ?',
            [req.params.id]
        );

        res.json({ ...courses[0], enrollment_count: countResult[0].count });
    } catch (error) {
        console.error('Error fetching course:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// POST a new course (employer only)
router.post('/', requireAuth, requireRole('employer'), async (req, res) => {
    try {
        const { title, description, category, difficulty, duration, mode, price, certificateProvided, maxEnrollments, jobId } = req.body;
        const employerId = req.user.id;

        const [result] = await db.query(
            `INSERT INTO courses (employer_id, job_id, title, description, category, difficulty, duration, mode, price, certificate_provided, max_enrollments)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [employerId, jobId || null, title, description, category, difficulty, duration, mode, price || 0, certificateProvided !== false, maxEnrollments || null]
        );
        res.status(201).json({ id: result.insertId, message: 'Course created successfully' });
    } catch (error) {
        console.error('Error creating course:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// PUT - Update a course (employer who owns it)
router.put('/:id', requireAuth, requireRole('employer'), async (req, res) => {
    try {
        const courseId = req.params.id;
        const [existing] = await db.query('SELECT * FROM courses WHERE id = ? AND employer_id = ?', [courseId, req.user.id]);
        if (existing.length === 0) {
            return res.status(403).json({ error: 'You do not own this course' });
        }

        const { title, description, category, difficulty, duration, mode, price, certificateProvided, maxEnrollments, jobId } = req.body;

        await db.query(
            `UPDATE courses SET title=?, description=?, category=?, difficulty=?, duration=?, mode=?, price=?, certificate_provided=?, max_enrollments=?, job_id=? WHERE id = ?`,
            [title, description, category, difficulty, duration, mode, price || 0, certificateProvided !== false, maxEnrollments || null, jobId || null, courseId]
        );

        res.json({ message: 'Course updated successfully' });
    } catch (error) {
        console.error('Error updating course:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// PATCH - Toggle course status
router.patch('/:id/status', requireAuth, requireRole('employer'), async (req, res) => {
    try {
        const courseId = req.params.id;
        const { status } = req.body;

        if (!['active', 'closed'].includes(status)) {
            return res.status(400).json({ error: 'Status must be "active" or "closed"' });
        }

        const [existing] = await db.query('SELECT * FROM courses WHERE id = ? AND employer_id = ?', [courseId, req.user.id]);
        if (existing.length === 0) {
            return res.status(403).json({ error: 'You do not own this course' });
        }

        await db.query('UPDATE courses SET status = ? WHERE id = ?', [status, courseId]);
        res.json({ message: `Course ${status === 'active' ? 'activated' : 'closed'} successfully` });
    } catch (error) {
        console.error('Error toggling course status:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// DELETE a course (employer who owns it)
router.delete('/:id', requireAuth, requireRole('employer'), async (req, res) => {
    try {
        const courseId = req.params.id;
        const [existing] = await db.query('SELECT * FROM courses WHERE id = ? AND employer_id = ?', [courseId, req.user.id]);
        if (existing.length === 0) {
            return res.status(403).json({ error: 'You do not own this course' });
        }

        await db.query('DELETE FROM courses WHERE id = ?', [courseId]);
        res.json({ message: 'Course deleted' });
    } catch (error) {
        console.error('Error deleting course:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// POST - Enroll in a course (worker only)
router.post('/:id/enroll', requireAuth, requireRole('worker'), async (req, res) => {
    try {
        const courseId = req.params.id;

        // Check course exists and is active
        const [course] = await db.query('SELECT * FROM courses WHERE id = ? AND status = "active"', [courseId]);
        if (course.length === 0) {
            return res.status(404).json({ error: 'Course not found or not active' });
        }

        // Atomic check and insert
        if (course[0].max_enrollments) {
            const [result] = await db.query(`
                INSERT INTO course_enrollments (course_id, worker_id)
                SELECT ?, ? FROM DUAL
                WHERE (SELECT COUNT(*) FROM course_enrollments WHERE course_id = ?) < ?
            `, [courseId, req.user.id, courseId, course[0].max_enrollments]);
            
            if (result.affectedRows === 0) {
                return res.status(400).json({ error: 'Course is full' });
            }
        } else {
            await db.query(
                'INSERT INTO course_enrollments (course_id, worker_id) VALUES (?, ?)',
                [courseId, req.user.id]
            );
        }
        
        res.status(201).json({ message: 'Enrolled successfully' });
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ error: 'Already enrolled in this course' });
        }
        console.error('Error enrolling in course:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// DELETE - Unenroll from a course (worker only)
router.delete('/:id/enroll', requireAuth, requireRole('worker'), async (req, res) => {
    try {
        const courseId = req.params.id;
        await db.query(
            'DELETE FROM course_enrollments WHERE course_id = ? AND worker_id = ?',
            [courseId, req.user.id]
        );
        res.json({ message: 'Unenrolled successfully' });
    } catch (error) {
        console.error('Error unenrolling from course:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// PATCH - Mark course as completed (worker)
router.patch('/:id/complete', requireAuth, requireRole('worker'), async (req, res) => {
    try {
        const courseId = req.params.id;
        const [enrollment] = await db.query(
            'SELECT * FROM course_enrollments WHERE course_id = ? AND worker_id = ?',
            [courseId, req.user.id]
        );
        if (enrollment.length === 0) {
            return res.status(404).json({ error: 'You are not enrolled in this course' });
        }

        await db.query(
            'UPDATE course_enrollments SET status = "completed", completed_at = NOW() WHERE course_id = ? AND worker_id = ?',
            [courseId, req.user.id]
        );
        res.json({ message: 'Course marked as completed' });
    } catch (error) {
        console.error('Error completing course:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

module.exports = router;
