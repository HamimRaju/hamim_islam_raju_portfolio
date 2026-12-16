import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { getAuth } from "@/lib/auth";
import { requireAdmin } from "@/lib/admin";

/* GET /api/admin/me -> { signedIn, admin, email }
   Lets the /admin page decide between login form, access-denied, dashboard. */
export async function GET() {
  try {
    const auth = await getAuth();
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session?.user) {
      return NextResponse.json({ signedIn: false, admin: false, email: null });
    }
    const admin = await requireAdmin();
    return NextResponse.json({
      signedIn: true,
      admin: !!admin,
      email: session.user.email,
      name: session.user.name,
    });
  } catch (err) {
    return NextResponse.json(
      { signedIn: false, admin: false, email: null, error: err instanceof Error ? err.message : "Session check failed" },
      { status: 500 }
    );
  }
}
