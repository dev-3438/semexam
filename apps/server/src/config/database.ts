import mongoose from 'mongoose';
import { env } from './env.js';

export async function connectDatabase(): Promise<void> {
  mongoose.set('strictQuery', true);
  await mongoose.connect(env.MONGO_URI, {
    serverSelectionTimeoutMS: 10_000
  });

  console.info(`MongoDB connected (database=${mongoose.connection.name}; NODE_ENV=${env.NODE_ENV}).`);
  if (env.NODE_ENV !== 'test' && mongoose.connection.name === 'test') {
    console.warn('The MongoDB database is named "test". The database name comes from MONGO_URI, not NODE_ENV; confirm that this is the intended database.');
  }
}
