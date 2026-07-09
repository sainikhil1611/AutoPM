import mongoose from 'mongoose';

// MONGODB_URI is validated lazily (inside connectDB, not at module scope).
// This module is imported by ~14 route handlers, and Next.js imports every
// route module during `next build` to collect page data; a module-scope
// throw here would fail the build whenever MONGODB_URI isn't set (e.g. CI,
// a fresh clone, or the Docker build stage). The connection is only ever
// attempted at request time, so validating at request time is both correct
// and keeps the build green without requiring a live database.
interface MongooseCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
}
declare global {
  var mongoose: MongooseCache | undefined;
}
let cached: MongooseCache = global.mongoose || { conn: null, promise: null };
if (!global.mongoose) {
  global.mongoose = cached;
}

async function connectDB() {
  if (cached.conn) {
    return cached.conn;
  }

  const MONGODB_URI = process.env.MONGODB_URI;
  if (!MONGODB_URI) {
    throw new Error(
      'Missing required environment variable: MONGODB_URI\n' +
        'Copy .env.example to .env and fill in the values.'
    );
  }

  if (!cached.promise) {
    const opts = {
      bufferCommands: false,
    };

    cached.promise = mongoose.connect(MONGODB_URI, opts).then((mongoose) => {
      console.log('MongoDB connected');
      return mongoose;
    });
  }
  try {
    cached.conn = await cached.promise;
  } catch (e) {
    cached.promise = null;
    throw e;
  }
  return cached.conn;
}

export default connectDB;