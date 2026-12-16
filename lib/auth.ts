import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { getDb } from "./mongodb";

/* Better Auth configured from .env (BETTER_AUTH_SECRET, BETTER_AUTH_URL,
   MONGODB_URI, MONGODB_DB). The admin account already exists in the
   `user` collection (rajumcsk@gmail.com, role "admin") with a credential
   password — sign-in only, no public sign-up.
   Default singular collection names (user/session/account/verification)
   match the existing database. */

let authInstance: ReturnType<typeof createAuth> | undefined;

function createAuth(db: Awaited<ReturnType<typeof getDb>>) {
  return betterAuth({
    database: mongodbAdapter(db),
    secret: process.env.BETTER_AUTH_SECRET,
    baseURL: process.env.BETTER_AUTH_URL,
    /* BETTER_AUTH_URL points at production (Vercel), so without this the
       browser Origin http://localhost:3000 is rejected ("Invalid origin")
       when running locally. Trust localhost + the configured URL (and any
       BETTER_AUTH_TRUSTED_ORIGINS entries) so local and prod both work. */
    trustedOrigins: [
      "http://localhost:3000",
      "http://127.0.0.1:3000",
      ...(process.env.BETTER_AUTH_URL ? [process.env.BETTER_AUTH_URL] : []),
      ...(process.env.BETTER_AUTH_TRUSTED_ORIGINS?.split(",").map((s) => s.trim()).filter(Boolean) ?? []),
    ],
    emailAndPassword: {
      enabled: true,
      disableSignUp: true,
    },
  });
}

export async function getAuth() {
  if (!authInstance) {
    authInstance = createAuth(await getDb());
  }
  return authInstance;
}

/* Route handlers await getAuth() (cheap after the first call). */
