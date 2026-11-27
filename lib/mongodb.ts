import { MongoClient } from "mongodb";

type MongoGlobal = typeof globalThis & {
  portfolioMongoClient?: MongoClient;
  portfolioMongoUri?: string;
};

const mongoGlobal = globalThis as MongoGlobal;

export function getMongoClient(uri: string): MongoClient {
  if (mongoGlobal.portfolioMongoClient && mongoGlobal.portfolioMongoUri !== uri) {
    throw new Error("MongoDB configuration changed during this process.");
  }

  if (!mongoGlobal.portfolioMongoClient) {
    mongoGlobal.portfolioMongoUri = uri;
    mongoGlobal.portfolioMongoClient = new MongoClient(uri, {
      appName: "portfolio-auth",
      maxPoolSize: 10,
      minPoolSize: 0,
      maxIdleTimeMS: 60_000,
      serverSelectionTimeoutMS: 10_000,
    });
  }

  return mongoGlobal.portfolioMongoClient;
}

export async function closeMongoClient(): Promise<void> {
  if (!mongoGlobal.portfolioMongoClient) return;

  await mongoGlobal.portfolioMongoClient.close();
  delete mongoGlobal.portfolioMongoClient;
  delete mongoGlobal.portfolioMongoUri;
}
