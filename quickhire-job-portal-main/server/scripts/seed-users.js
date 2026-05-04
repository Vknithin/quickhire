const db = require('../db');
const bcrypt = require('bcryptjs');

function generateReferralCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = 'QH-';
    for (let i = 0; i < 6; i++) {
        code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
}

async function getUniqueReferralCode() {
    let newReferralCode;
    let codeExists = true;
    while (codeExists) {
        newReferralCode = generateReferralCode();
        const [existing] = await db.query('SELECT id FROM users WHERE referral_code = ?', [newReferralCode]);
        codeExists = existing.length > 0;
    }
    return newReferralCode;
}

async function createUser(email, password, role, displayName) {
    const [existing] = await db.query('SELECT id FROM users WHERE email = ?', [email]);
    if (existing.length > 0) {
        console.log(`User ${email} already exists, skipping...`);
        return existing[0].id;
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const refCode = await getUniqueReferralCode();

    const [result] = await db.query(
        'INSERT INTO users (email, password, role, display_name, referral_code) VALUES (?, ?, ?, ?, ?)',
        [email, hashedPassword, role, displayName, refCode]
    );

    return result.insertId;
}

async function seed() {
    try {
        console.log('Seeding data...');
        const commonPassword = 'password123';

        // 1. Create 5 Companies (Employers)
        for (let i = 1; i <= 5; i++) {
            const email = `company${i}@example.com`;
            const name = `Test Company ${i}`;
            const userId = await createUser(email, commonPassword, 'employer', name);
            
            // Create profile
            const [profileExists] = await db.query('SELECT id FROM employer_profiles WHERE user_id = ?', [userId]);
            if (profileExists.length === 0) {
                await db.query(
                    'INSERT INTO employer_profiles (user_id, company_name, company_description, location) VALUES (?, ?, ?, ?)',
                    [userId, name, `Description for ${name}`, 'New York, NY']
                );
            }

            // Create a course published by the company
            const courseTitle = `Introduction to ${name} Technologies`;
            const [courseExists] = await db.query('SELECT id FROM courses WHERE employer_id = ? AND title = ?', [userId, courseTitle]);
            if (courseExists.length === 0) {
                await db.query(
                    'INSERT INTO courses (employer_id, title, description, category, difficulty, duration, mode, price) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
                    [userId, courseTitle, `A comprehensive course designed by ${name} covering essential industry skills.`, 'Technology', 'beginner', '4 weeks', 'online', 49.99]
                );
            }
        }
        console.log('Created 5 companies with 1 course each');

        // 2. Create 10 Customers (Workers - Full-Time)
        for (let i = 1; i <= 10; i++) {
            const email = `customer${i}@example.com`;
            const name = `Test Customer ${i}`;
            const userId = await createUser(email, commonPassword, 'worker', name);

            const [profileExists] = await db.query('SELECT id FROM worker_profiles WHERE user_id = ?', [userId]);
            if (profileExists.length === 0) {
                await db.query(
                    'INSERT INTO worker_profiles (user_id, full_name, employment_type, headline) VALUES (?, ?, ?, ?)',
                    [userId, name, 'Full-Time Professional', 'Looking for Full-Time Opportunities']
                );
            }
        }
        console.log('Created 10 customers');

        // 3. Create 5 Freelancers (Workers - Freelance)
        for (let i = 1; i <= 5; i++) {
            const email = `freelancer${i}@example.com`;
            const name = `Test Freelancer ${i}`;
            const userId = await createUser(email, commonPassword, 'worker', name);

            const [profileExists] = await db.query('SELECT id FROM worker_profiles WHERE user_id = ?', [userId]);
            if (profileExists.length === 0) {
                await db.query(
                    'INSERT INTO worker_profiles (user_id, full_name, employment_type, headline) VALUES (?, ?, ?, ?)',
                    [userId, name, 'Freelancer', 'Expert Freelancer']
                );
            }
        }
        console.log('Created 5 freelancers');

        console.log('Seed completed successfully!');
        process.exit(0);
    } catch (error) {
        console.error('Error seeding data:', error);
        process.exit(1);
    }
}

seed();
