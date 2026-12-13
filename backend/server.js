/**
 * Main Express Application & Node.js Server Entrypoint
 * Owner: ROLE 1 — NIVAS (252U1R7089)
 *
 * Configures Express middleware, mounts API routes, attaches centralized
 * error handling, connects to MongoDB Atlas, and starts the HTTP server.
 */

require('dotenv').config();

const express = require('express');
const { connectDB, disconnectDB } = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const patientRoutes = require('./routes/patientRoutes');
const testRoutes = require('./routes/testRoutes');
const { notFoundHandler, errorHandler } = require('./middleware/errorMiddleware');

/**
 * Create and configure the Express application instance.
 *
 * @returns {import('express').Express}
 */
function createApp() {
  const app = express();

  // Built-in JSON body parser
  app.use(express.json({ limit: '1mb' }));

  // Lightweight request logger middleware (skipped during automated tests)
  if (process.env.NODE_ENV !== 'test') {
    app.use((req, _res, next) => {
      console.log(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl}`);
      next();
    });
  }

  // Health & server verification endpoint
  app.get('/api/health', (_req, res) => {
    res.status(200).json({
      success: true,
      service: 'LG5 Lab Test Reports Management System',
      status: 'OK',
      timestamp: new Date().toISOString()
    });
  });

  // Mount API routes
  app.use('/api/auth', authRoutes);
  app.use('/api/patients', patientRoutes);
  app.use('/api/tests', testRoutes);

  // Missing route and centralized error middleware
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

const app = createApp();

/**
 * Connect to MongoDB Atlas and start listening on PORT.
 *
 * @returns {Promise<import('http').Server>}
 */
async function startServer() {
  if (!process.env.JWT_SECRET || !process.env.JWT_SECRET.trim()) {
    throw new Error('JWT_SECRET is not configured. Set JWT_SECRET in your .env file.');
  }

  await connectDB();

  const port = Number(process.env.PORT) || 5000;
  const server = app.listen(port, () => {
    console.log(`Server running on http://localhost:${port}`);
  });

  const shutdown = async (signal) => {
    console.log(`${signal} received. Closing HTTP server and MongoDB connection...`);
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));

  return server;
}

// Start HTTP server only when executed directly (node server.js)
if (require.main === module) {
  startServer().catch((err) => {
    const configErrors = [
      'JWT_SECRET is not configured. Set JWT_SECRET in your .env file.',
      'MONGODB_URI is not configured. Set MONGODB_URI in your .env file before starting the server.'
    ];
    const message = configErrors.includes(err.message)
      ? err.message
      : 'Server startup failed. Check .env configuration, database connectivity, and port availability.';
    console.error('Failed to start server:', message);
    process.exit(1);
  });
}

module.exports = {
  app,
  createApp,
  startServer
};
