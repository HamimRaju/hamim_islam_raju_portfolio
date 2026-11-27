import { cleanupPendingProjectImage } from "@/lib/cloudinary";
import { requireAdmin } from "@/lib/require-admin";

function isSameOriginRequest(request: Request): boolean {
  const origin = request.headers.get("origin");
  return origin !== null && origin === new URL(request.url).origin;
}

export async function POST(request: Request): Promise<Response> {
  const session = await requireAdmin();

  if (!isSameOriginRequest(request)) {
    return Response.json(
      { error: "This image cleanup request is not allowed." },
      { status: 403, headers: { "Cache-Control": "no-store" } },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json(
      { error: "The cleanup request is invalid." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  if (
    typeof body !== "object" ||
    body === null ||
    !("publicId" in body) ||
    typeof body.publicId !== "string"
  ) {
    return Response.json(
      { error: "The cleanup request is invalid." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  try {
    const result = await cleanupPendingProjectImage(
      body.publicId,
      session.user.id,
    );
    return Response.json(
      { cleaned: result === "deleted" || result === "missing" },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return Response.json(
      { error: "The temporary image could not be cleaned up yet." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
