import 'server-only';
import mongoose from 'mongoose';

/**
 * One cached Mongoose connection per serverless instance.
 * Vercel reuses warm instances, so the cache avoids opening a new
 * connection pool on every request.
 */
type Cache = { conn: typeof mongoose | null; promise: Promise<typeof mongoose> | null };
const g = globalThis as unknown as { __mongoose?: Cache };
const cache: Cache = g.__mongoose ?? (g.__mongoose = { conn: null, promise: null });

mongoose.set('strictQuery', true);

export async function connectDB() {
  if (cache.conn) return cache.conn;
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('MONGODB_URI is not set (see .env.example)');
  cache.promise ??= mongoose.connect(uri, { maxPoolSize: 10, serverSelectionTimeoutMS: 10000, bufferCommands: false });
  try {
    cache.conn = await cache.promise;
  } catch (e) {
    cache.promise = null;
    throw e;
  }
  return cache.conn;
}
