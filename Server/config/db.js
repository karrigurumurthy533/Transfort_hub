import mongoose from 'mongoose';
import env from './env.js';

export async function connectDatabase() {
  if (!env.mongoUri) {
    throw new Error('MONGODB_URI is not configured');
  }
  await mongoose.connect(env.mongoUri, {
    dbName: env.mongoDatabase,
  });
}

export async function checkDatabaseConnection() {
  if (mongoose.connection.readyState !== 1 || !mongoose.connection.db) {
    throw new Error('MongoDB is not connected');
  }
  await mongoose.connection.db.command({ ping: 1 });
}

export async function closeDatabaseConnection() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}
