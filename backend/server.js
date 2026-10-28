const config = require('./config/env');
const { connectDB, getDB, closeDB } = require('./config/db');
const { ensureIndexes } = require('./models/indexes');
const { createApp } = require('./app');

async function startServer() {
  try {
    await connectDB(config.mongoUri);
    await ensureIndexes(getDB());
    console.log('MongoDB connected successfully');
  } catch (error) {
    // We still start the API so /api/health can honestly report the outage.
    console.error('MongoDB connection failed:', error.message);
    console.error('The API will start with database status "disconnected".');
    console.error('Check that MongoDB is running and that MONGO_URI in backend/.env is correct.');
  }

  const app = createApp();
  const server = app.listen(config.port, () => {
    console.log(`Server running at http://localhost:${config.port}`);
  });

  server.on('error', (error) => {
    if (error.code === 'EADDRINUSE') {
      console.error(`Port ${config.port} is already in use. Set a different PORT in backend/.env.`);
    } else {
      console.error('Server failed to start:', error.message);
    }
    process.exit(1);
  });

  let shuttingDown = false;
  const shutdown = (signal) => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(`${signal} received. Closing server...`);
    server.close(async () => {
      try {
        await closeDB();
        console.log('MongoDB connection closed');
      } catch (error) {
        console.error('Error while closing MongoDB:', error.message);
      }
      process.exit(0);
    });

    setTimeout(() => {
      console.error('Forced shutdown after timeout');
      process.exit(1);
    }, 10000).unref();
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));

  return server;
}

startServer();

module.exports = { startServer };
