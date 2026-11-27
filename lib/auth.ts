import { admin } from "better-auth/plugins";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { betterAuth } from "better-auth";
import { getMongoClient } from "./mongodb.ts";
import { getServerEnvironment } from "./server-env.ts";

function createAuth(includeProvisioningApi = false) {
  const environment = getServerEnvironment();
  const client = getMongoClient(environment.mongodbUri);
  const isProduction = process.env.NODE_ENV === "production";

  return betterAuth({
    appName: "Portfolio Admin",
    baseURL: environment.betterAuthUrl,
    basePath: "/api/auth",
    secret: environment.betterAuthSecret,
    database: mongodbAdapter(client.db(environment.mongodbDb), { client }),
    trustedOrigins: [environment.betterAuthOrigin],
    emailAndPassword: {
      enabled: true,
      disableSignUp: true,
      minPasswordLength: 12,
      maxPasswordLength: 128,
    },
    plugins: includeProvisioningApi
      ? [
          admin({
            defaultRole: "user",
            adminRoles: ["admin"],
          }),
        ]
      : [],
    rateLimit: {
      enabled: true,
      storage: "database",
      customRules: {
        "/sign-in/email": { window: 60, max: 10 },
      },
    },
    advanced: {
      useSecureCookies: isProduction,
      defaultCookieAttributes: {
        httpOnly: true,
        sameSite: "lax",
        secure: isProduction,
      },
    },
    logger: {
      disabled: true,
    },
  });
}

type AuthInstance = ReturnType<typeof createAuth>;

let authInstance: AuthInstance | undefined;
let provisioningAuthInstance: AuthInstance | undefined;

export function getAuth(): AuthInstance {
  authInstance ??= createAuth();
  return authInstance;
}

export function getProvisioningAuth(): AuthInstance {
  provisioningAuthInstance ??= createAuth(true);
  return provisioningAuthInstance;
}
