import { headers } from "next/headers";
import { getAuth } from "./auth";
import { getDb } from "./mongodb";

/* Admin gate for API routes. A signed-in user counts as admin when:
   - their email matches ADMIN_EMAIL from .env, OR
   - their user document in MongoDB has role === "admin"
     (the pre-seeded admin account qualifies on both). */
export async function requireAdmin() {
  const auth = await getAuth();
  const session = await auth.api.getSession({ headers: await headers() });
  const user = session?.user;
  if (!user) return null;

  const adminEmail = (process.env.ADMIN_EMAIL || "").toLowerCase();
  if (adminEmail && user.email?.toLowerCase() === adminEmail) return user;

  try {
    const db = await getDb();
    const doc = await db.collection("user").findOne({ email: user.email });
    if (doc?.role === "admin") return user;
  } catch {
    /* DB lookup failed — email check above already failed, so deny. */
  }
  return null;
}

export function isAdminEmail(email: string | null | undefined): boolean {
  const adminEmail = (process.env.ADMIN_EMAIL || "").toLowerCase();
  return !!adminEmail && !!email && email.toLowerCase() === adminEmail;
}
