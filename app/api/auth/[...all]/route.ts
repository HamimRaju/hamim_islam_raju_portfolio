import { toNextJsHandler } from "better-auth/next-js";
import { getAuth } from "@/lib/auth";

async function handleAuthRequest(request: Request): Promise<Response> {
  try {
    return await getAuth().handler(request);
  } catch {
    return Response.json(
      { message: "Authentication service is unavailable." },
      { status: 503 },
    );
  }
}

export const { GET, POST, PATCH, PUT, DELETE } =
  toNextJsHandler(handleAuthRequest);
