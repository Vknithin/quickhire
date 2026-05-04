const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');

// Load env vars from parent directory
dotenv.config({ path: path.join(__dirname, '..', '.env') });

async function setupDatabase() {
    const config = {
        host: process.env.DB_HOST || 'localhost',
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        multipleStatements: true // Needed to run multiple queries in one go
    };

    console.log('Connecting to MySQL...');
    let connection;

    try {
        // Determine if we can connect to the specific DB or need to connect to 'sys'/'mysql' first to create it
        try {
            connection = await mysql.createConnection({ ...config, database: process.env.DB_NAME || 'quickhire' });
            console.log(`Connected to database ${process.env.DB_NAME || 'quickhire'}.`);
        } catch (err) {
            if (err.code === 'BAD_DB_ERROR') {
                console.log(`Database ${process.env.DB_NAME || 'quickhire'} does not exist. Connecting to server to create it...`);
                connection = await mysql.createConnection(config);
            } else {
                throw err;
            }
        }

        const sqlPath = path.join(__dirname, '..', 'setup.sql');
        const sql = fs.readFileSync(sqlPath, 'utf8');

        console.log('Running setup.sql...');
        await connection.query(sql);

        console.log('Database setup completed successfully!');
        console.log('You can now start the server with: npm start');
    } catch (err) {
        console.error('Error setting up database:', err);
        console.error('Make sure your MySQL server is running and the credentials in .env are correct.');
    } finally {
        if (connection) await connection.end();
    }
}

setupDatabase();
