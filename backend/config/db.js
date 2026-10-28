const { MongoClient } = require('mongodb');

let client = null;
let database = null;
let connectPromise = null;

/**
 * Connect once and reuse a single MongoClient. Safe to call multiple times.
 */
async function connectDB(uri) {
  if (database) return database;
  if (connectPromise) return connectPromise;

  if (!uri) {
    throw new Error('MONGO_URI is missing. Add it to backend/.env');
  }

  const connection = new MongoClient(uri, {
    serverSelectionTimeoutMS: 5000,
    connectTimeoutMS: 5000,
  });

  connectPromise = connection
    .connect()
    .then(() => {
      client = connection;
      database = client.db();
      return database;
    })
    .catch((error) => {
      client = null;
      database = null;
      connectPromise = null;
      throw error;
    });

  return connectPromise;
}

function getDB() {
  if (!database) {
    throw new Error('Database is not connected');
  }
  return database;
}

function isConnected() {
  return Boolean(database && client);
}

async function pingDatabase(timeoutMs = 1500) {
  if (!client || !database) return false;
  try {
    await database.command({ ping: 1 }, { maxTimeMS: timeoutMs });
    return true;
  } catch {
    return false;
  }
}

async function closeDB() {
  if (client) {
    await client.close();
  }
  client = null;
  database = null;
  connectPromise = null;
}

module.exports = { connectDB, getDB, isConnected, pingDatabase, closeDB };
