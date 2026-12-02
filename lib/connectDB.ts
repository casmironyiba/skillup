import mongoose from "mongoose";

interface MongooseCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
}

declare global {
  // eslint-disable-next-line no-var
  var mongoose: MongooseCache;
}

const cached: MongooseCache = global.mongoose ?? { conn: null, promise: null };
global.mongoose = cached;

async function connectDB(): Promise<typeof mongoose> {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error("Please define the MONGODB_URI environment variable");
  }

  if (cached.conn) return cached.conn;

  cached.promise ??= mongoose.connect(uri, {
    bufferCommands: false,
    serverSelectionTimeoutMS: 5000, // fail in 5s instead of 30s
  });

  try {
    cached.conn = await cached.promise;
  } catch (error) {
    cached.promise = null; // don't cache a failed attempt
    throw error;
  }
  return cached.conn;
}

export default connectDB;
export { connectDB }; // also works with `import { connectDB } from "@/lib/connectDB"`
// import mongoose from "mongoose";
//
// const MONGODB_URI = process.env.MONGODB_URI;
//
// if (!MONGODB_URI) {
//   throw new Error("Please define the MONGODB_URI environment variable in .env.local");
// }
//
// interface MongooseCache {
//   conn: typeof mongoose | null;
//   promise: Promise<typeof mongoose> | null;
// }
//
// declare global {
//   // eslint-disable-next-line no-var
//   var mongoose: MongooseCache;
// }
//
// const cached: MongooseCache = global.mongoose ?? { conn: null, promise: null };
// global.mongoose = cached;
//
// async function connectDB(): Promise<typeof mongoose> {
//   if (cached.conn) return cached.conn;
//
//   cached.promise ??= mongoose.connect(MONGODB_URI as string, {
//     bufferCommands: false,
//     serverSelectionTimeoutMS: 5000, // fail in 5s instead of 30s
//   });
//
//   try {
//     cached.conn = await cached.promise;
//   } catch (error) {
//     cached.promise = null; // don't cache a failed attempt
//     throw error;
//   }
//   return cached.conn;
// }
//
// export default connectDB;
// export { connectDB }; // also works with `import { connectDB } from "@/lib/connectDB"`
//
