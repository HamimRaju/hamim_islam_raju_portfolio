import { MongoClient } from "mongodb";
import type { Db } from "mongodb";

/* Shared MongoDB connection (MONGODB_URI / MONGODB_DB from .env).
   Cached on globalthis so dev hot-reloads / serverless invocations
   reuse one client instead of opening a new pool per request. */

const uri = process.env.MONGODB_URI;
const dbName = process.env.MONGODB_DB || "my-portfolio";

type GlobalWithMongo = typeof globalThis & {
  _mongoClient?: Promise<MongoClient>;
};

const globalWithMongo = globalThis as GlobalWithMongo;

export function getMongoClient(): Promise<MongoClient> {
  if (!uri) {
    return Promise.reject(
      new Error("MONGODB_URI is not set. Add it to .env locally and to Vercel env vars in production.")
    );
  }
  if (!globalWithMongo._mongoClient) {
    const client = new MongoClient(uri);
    globalWithMongo._mongoClient = client.connect();
  }
  return globalWithMongo._mongoClient;
}

export async function getDb(): Promise<Db> {
  const client = await getMongoClient();
  return client.db(dbName);
}
