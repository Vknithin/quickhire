/**
 * QuickHire - Admin Account Creator
 */
const bcrypt = require('bcryptjs');
const mysql = require('mysql2/promise');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '../.env') });

const ADMIN_EMAIL    = 'admin@quickhire.com';
const ADMIN_PASSWORD = 'Admin@1234';
const ADMIN_NAME     = 'QuickHire Admin';

async function createAdmin() {
    const db = await mysql.createConnection({
        host:     process.env.DB_HOST     || 'localhost',
        user:     process.env.DB_USER     || 'root',
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_NAME     || 'quickhire',
    });

    try {
        console.log('🔧 Updating users table to support admin role...');
        await db.execute(`
            ALTER TABLE users
            MODIFY COLUMN role ENUM('employer', 'worker', 'admin') NOT NULL
        `);
        console.log('✅ Role column updated.');

        const [existing] = await db.execute(
            'SELECT id FROM users WHERE email = ?', [ADMIN_EMAIL]
        );
        if (existing.length > 0) {
            console.log('⚠️  Admin already exists with email:', ADMIN_EMAIL);
            return;
        }

        const hashedPassword = await bcrypt.hash(ADMIN_PASSWORD, 12);
        const [result] = await db.execute(
            `INSERT INTO users (email, password, role, display_name)
             VALUES (?, ?, 'admin', ?)`,
            [ADMIN_EMAIL, hashedPassword, ADMIN_NAME]
        );

        console.log('✅ Admin account created successfully!');
    } catch (err) {
        console.error('❌ Error:', err.message);
    } finally {
        await db.end();
    }
}

createAdmin();
