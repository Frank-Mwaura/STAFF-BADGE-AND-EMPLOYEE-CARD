// backend/database.js
const mysql = require('mysql2');

// Create connection pool
const db = mysql.createPool({
  host: 'localhost',
  user: 'root', // change if needed
  password: '', // add your MySQL password
  database: 'ntsa_management_system',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// Test connection
db.getConnection((err, connection) => {
  if (err) {
    console.error('❌ Database connection failed:', err);
  } else {
    console.log('✅ Connected to MySQL database');
    connection.release();
  }
});

// Promise wrapper for async/await
const dbPromise = db.promise();

module.exports = { db, dbPromise };