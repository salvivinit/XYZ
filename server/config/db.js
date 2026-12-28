
import dns from 'node:dns';
import mongoose from 'mongoose';
import { env } from './env.js';

// Fix local Windows DNS resolution for MongoDB Atlas
dns.setServers(['8.8.8.8', '1.1.1.1']);

export async function connectDB(uri = env.mongoUri) {
  mongoose.set('strictQuery', true);

  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  await mongoose.connect(uri, {
    autoIndex: true,
    serverSelectionTimeoutMS: 10_000,
    maxPoolSize: 10,
  });

  console.log('MongoDB connected');
  return mongoose.connection;
}