import { toNextJsHandler } from "better-auth/next-js";
import { getAuth } from "@/lib/auth";

/* Better Auth catch-all: /api/auth/sign-in/email, /api/auth/get-session, … */
export async function GET(request: Request) {
  const { GET } = toNextJsHandler((await getAuth()).handler);
  return GET(request);
}

export async function POST(request: Request) {
  const { POST } = toNextJsHandler((await getAuth()).handler);
  return POST(request);
}
