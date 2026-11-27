export type ServerEnvironment = {
  mongodbUri: string;
  mongodbDb: string;
  betterAuthSecret: string;
  betterAuthUrl: string;
  betterAuthOrigin: string;
  adminEmail: string;
};

export type DatabaseEnvironment = Pick<
  ServerEnvironment,
  "mongodbUri" | "mongodbDb"
>;

export type CloudinaryEnvironment = {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function getCloudinaryEnvironment(): CloudinaryEnvironment {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();

  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error("Cloudinary is not configured.");
  }

  return { cloudName, apiKey, apiSecret };
}

export function getDatabaseEnvironment(): DatabaseEnvironment {
  const mongodbUri = process.env.MONGODB_URI?.trim();
  const mongodbDb = process.env.MONGODB_DB?.trim();

  if (!mongodbUri || !mongodbDb) {
    throw new Error("Server database is not configured.");
  }

  return { mongodbUri, mongodbDb };
}

export function getServerEnvironment(): ServerEnvironment {
  const database = getDatabaseEnvironment();
  const betterAuthSecret = process.env.BETTER_AUTH_SECRET;
  const configuredUrl = process.env.BETTER_AUTH_URL?.trim();
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();

  if (!betterAuthSecret || !configuredUrl || !adminEmail) {
    throw new Error("Server authentication is not configured.");
  }

  if (betterAuthSecret.length < 32 || !EMAIL_PATTERN.test(adminEmail)) {
    throw new Error("Server authentication is not configured.");
  }

  let authUrl: URL;

  try {
    authUrl = new URL(configuredUrl);
  } catch {
    throw new Error("Server authentication is not configured.");
  }

  if (
    !["http:", "https:"].includes(authUrl.protocol) ||
    authUrl.username ||
    authUrl.password ||
    authUrl.pathname !== "/" ||
    authUrl.search ||
    authUrl.hash ||
    (process.env.NODE_ENV === "production" && authUrl.protocol !== "https:")
  ) {
    throw new Error("Server authentication is not configured.");
  }

  return {
    ...database,
    betterAuthSecret,
    betterAuthUrl: authUrl.origin,
    betterAuthOrigin: authUrl.origin,
    adminEmail,
  };
}
