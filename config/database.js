const mysql = require('mysql2/promise');
require('dotenv').config();

// Validate environment variables
if (!process.env.DB_PASSWORD && process.env.DB_PASSWORD !== '') {
  console.warn('⚠️  Warning: DB_PASSWORD not found in .env file');
}

const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'resume_builder',
  port: parseInt(process.env.DB_PORT) || 3306,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
};

// Debug: Log connection config (without password)
console.log('📊 Database Config:', {
  host: dbConfig.host,
  user: dbConfig.user,
  password: dbConfig.password ? '***' : '(empty)',
  database: dbConfig.database,
  port: dbConfig.port
});

// Create connection pool
const pool = mysql.createPool(dbConfig);

// Test connection (non-blocking - server will start even if DB is not ready)
pool.getConnection()
  .then(connection => {
    console.log('✅ Database connected successfully');
    connection.release();
  })
  .catch(err => {
    console.error('❌ Database connection error:', err.message);
    console.error('💡 Check if:');
    console.error('   1. MySQL server is running');
    console.error('   2. Database "resume_builder" exists');
    console.error('   3. User and password are correct in .env file');
    console.error('   4. .env file exists in root directory');
    console.error('⚠️  Server will continue to start, but database operations may fail.');
  });

module.exports = pool;

