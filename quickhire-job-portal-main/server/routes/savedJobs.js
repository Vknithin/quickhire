const express = require('express');
const router = express.Router();
const db = require('../db');
const { requireAuth } = require('../middleware/auth');

// GET - List all saved jobs for the authenticated user
router.get('/', requireAuth, async (req, res) => {
    try {
        const [savedJobs] = await db.query(
            `SELECT sj.id as save_id, sj.created_at as saved_at, j.*, u.display_name as company_name
             FROM saved_jobs sj
             JOIN jobs j ON sj.job_id = j.id
             JOIN users u ON j.employer_id = u.id
             WHERE sj.user_id = ?
             ORDER BY sj.created_at DESC`,
            [req.user.id]
        );
        res.json(savedJobs);
    } catch (error) {
        console.error('Error fetching saved jobs:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// GET - Get all saved job IDs for the authenticated user (lightweight)
router.get('/ids', requireAuth, async (req, res) => {
    try {
        const [rows] = await db.query(
            'SELECT job_id FROM saved_jobs WHERE user_id = ?',
            [req.user.id]
        );
        const ids = rows.map(r => r.job_id);
        res.json(ids);
    } catch (error) {
        console.error('Error fetching saved job IDs:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// POST - Save/bookmark a job
router.post('/', requireAuth, async (req, res) => {
    try {
        const { jobId } = req.body;

        if (!jobId) {
            return res.status(400).json({ error: 'jobId is required' });
        }

        // Check if already saved
        const [existing] = await db.query(
            'SELECT * FROM saved_jobs WHERE user_id = ? AND job_id = ?',
            [req.user.id, jobId]
        );
        if (existing.length > 0) {
            return res.status(400).json({ error: 'Job already saved' });
        }

        await db.query(
            'INSERT INTO saved_jobs (user_id, job_id) VALUES (?, ?)',
            [req.user.id, jobId]
        );
        res.status(201).json({ message: 'Job saved successfully' });
    } catch (error) {
        console.error('Error saving job:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// DELETE - Unsave/remove bookmark
router.delete('/:jobId', requireAuth, async (req, res) => {
    try {
        const { jobId } = req.params;

        const [result] = await db.query(
            'DELETE FROM saved_jobs WHERE user_id = ? AND job_id = ?',
            [req.user.id, jobId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Saved job not found' });
        }

        res.json({ message: 'Job unsaved successfully' });
    } catch (error) {
        console.error('Error unsaving job:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

module.exports = router;
