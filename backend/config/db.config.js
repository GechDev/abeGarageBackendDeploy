const mysql = require('mysql2/promise');
require('dotenv').config(); // Make sure to load environment variables from .env

const dbConfig = {
  connectionLimit: 10,
  password: process.env.DB_PASS,
  user: process.env.DB_USER,
  host: process.env.DB_HOST,
  database: process.env.DB_NAME,
};

// Make sure environment variables are loaded properly
if (!process.env.DB_PASS || !process.env.DB_USER || !process.env.DB_HOST || !process.env.DB_NAME) {
  console.error('Missing required environment variables.');
  process.exit(1);
}

const pool = mysql.createPool(dbConfig);

// Function to check database connection
async function checkConnection() {
  try {
    const [rows] = await pool.execute('SELECT 1');
    console.log(rows)
    console.log('Database connection established successfully.');
  } catch (error) {
    console.error('Failed to connect to the database:', error.message);
    process.exit(1); // Exit the application if connection fails
  }
}

async function query(sql, params) {
  try {
    const [rows, fields] = await pool.execute(sql, params);
    return rows;
  } catch (error) {
    console.error('Database query error:', error);
    throw error; 
  }
}

checkConnection();

module.exports = { query };
