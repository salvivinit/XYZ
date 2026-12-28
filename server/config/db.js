import mongoose from 'mongoose';
import { env } from './env.js';

export async function connectDB(uri = env.mongoUri) {
  mongoose.set('strictQuery', true);
  if (mongoose.connection.readyState === 1) return mongoose.connection;
  await mongoose.connect(uri, {
    autoIndex: true,
    serverSelectionTimeoutMS: 10_000,
    maxPoolSize: 10,
  });
  console.log('MongoDB connected');
  return mongoose.connection;
}
