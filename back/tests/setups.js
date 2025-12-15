const { pool } = require('../config/database');

// Test database setup
beforeAll(async () => {
    // Setup test data if needed
});

afterAll(async () => {
    await pool.end();
});