const db = require('./db');

async function addPhoneColumn() {
    try {
        console.log('Adding phone column to worker_profiles...');
        await db.query(`ALTER TABLE worker_profiles ADD COLUMN phone VARCHAR(20)`);
        console.log('Successfully added phone column');
    } catch (e) {
        if (e.code === 'ER_DUP_FIELDNAME') {
            console.log('Phone column already exists.');
        } else {
            console.error('Error:', e);
        }
    } finally {
        process.exit();
    }
}

addPhoneColumn();
