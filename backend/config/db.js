/**
 * Database Configuration Module
 * Owner: ROLE 1 — NIVAS (252U1R7089)
 *
 * Configures and establishes the MongoDB Atlas connection using Mongoose.
 */

const mongoose = require('mongoose');

/**
 * Connect to MongoDB Atlas using MONGODB_URI from environment variables.
 * Uses async/await and fails fast with a clear message if configuration is missing.
 *
 * @returns {Promise<mongoose.Connection>} Active Mongoose connection instance
 */
async function connectDB() {
  const mongoUri = process.env.MONGODB_URI;

  if (!mongoUri || !mongoUri.trim()) {
    throw new Error(
      'MONGODB_URI is not configured. Set MONGODB_URI in your .env file before starting the server.'
    );
  }

  const conn = await mongoose.connect(mongoUri);
  console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
  return conn.connection;
}

/**
 * Gracefully close the MongoDB connection.
 *
 * @returns {Promise<void>}
 */
async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
  }
}

module.exports = {
  connectDB,
  disconnectDB
};
