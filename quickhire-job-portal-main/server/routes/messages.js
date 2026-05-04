const express = require('express');
const router = express.Router();
const db = require('../db');
const { requireAuth } = require('../middleware/auth');

// Get all conversations for current user
router.get('/conversations', requireAuth, async (req, res) => {
    try {
        const userId = req.user.id;
        
        // This query gets unique users the current user has chatted with
        // and the latest message from each
        const [conversations] = await db.query(`
            SELECT 
                u.id as user_id,
                u.display_name,
                u.email,
                u.avatar_url,
                u.role,
                m.content as latest_message,
                m.created_at,
                m.is_read,
                m.sender_id
            FROM users u
            JOIN (
                SELECT 
                    CASE 
                        WHEN sender_id = ? THEN receiver_id 
                        ELSE sender_id 
                    END as other_user_id,
                    MAX(created_at) as max_created_at
                FROM messages
                WHERE sender_id = ? OR receiver_id = ?
                GROUP BY other_user_id
            ) latest_msg ON u.id = latest_msg.other_user_id
            JOIN messages m ON 
                ((m.sender_id = u.id AND m.receiver_id = ?) OR 
                 (m.sender_id = ? AND m.receiver_id = u.id))
                AND m.created_at = latest_msg.max_created_at
            ORDER BY m.created_at DESC
        `, [userId, userId, userId, userId, userId]);
        
        res.json(conversations);
    } catch (error) {
        console.error('Error fetching conversations:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Get messages with a specific user
router.get('/:userId', requireAuth, async (req, res) => {
    try {
        const currentUserId = req.user.id;
        const otherUserId = req.params.userId;
        
        const [messages] = await db.query(`
            SELECT m.*, 
                   sender.display_name as sender_name, sender.avatar_url as sender_avatar,
                   receiver.display_name as receiver_name, receiver.avatar_url as receiver_avatar
            FROM messages m
            JOIN users sender ON m.sender_id = sender.id
            JOIN users receiver ON m.receiver_id = receiver.id
            WHERE (m.sender_id = ? AND m.receiver_id = ?)
               OR (m.sender_id = ? AND m.receiver_id = ?)
            ORDER BY m.created_at ASC
        `, [currentUserId, otherUserId, otherUserId, currentUserId]);
        
        // Mark messages as read
        await db.query(`
            UPDATE messages 
            SET is_read = TRUE 
            WHERE sender_id = ? AND receiver_id = ? AND is_read = FALSE
        `, [otherUserId, currentUserId]);

        res.json(messages);
    } catch (error) {
        console.error('Error fetching messages:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Send a message
router.post('/', requireAuth, async (req, res) => {
    try {
        const senderId = req.user.id;
        const { receiverId, content } = req.body;
        
        if (!receiverId || !content) {
            return res.status(400).json({ error: 'Receiver ID and content are required' });
        }
        
        const [result] = await db.query(
            'INSERT INTO messages (sender_id, receiver_id, content) VALUES (?, ?, ?)',
            [senderId, receiverId, content]
        );
        
        const [newMessage] = await db.query('SELECT * FROM messages WHERE id = ?', [result.insertId]);
        
        res.status(201).json(newMessage[0]);
    } catch (error) {
        console.error('Error sending message:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

module.exports = router;
