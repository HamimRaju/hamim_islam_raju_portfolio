import {
  finalizePendingResume,
  ResumeValidationError,
} from "@/lib/resume";
import { requireAdmin } from "@/lib/require-admin";

function isSameOriginRequest(request: Request): boolean {
  const origin = request.headers.get("origin");
  return origin !== null && origin === new URL(request.url).origin;
}

export async function POST(request: Request): Promise<Response> {
  const session = await requireAdmin();

  if (!isSameOriginRequest(request)) {
    return Response.json(
      { error: "This upload request is not allowed." },
      { status: 403, headers: { "Cache-Control": "no-store" } },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json(
      { error: "The uploaded resume could not be verified." },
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
      { error: "The uploaded resume could not be verified." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  try {
    const result = await finalizePendingResume(
      body.publicId,
      session.user.id,
    );
    if (!result) {
      return Response.json(
        { error: "Upload a new resume before saving it." },
        { status: 400, headers: { "Cache-Control": "no-store" } },
      );
    }

    return Response.json(result, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return Response.json(
      {
        error:
          error instanceof ResumeValidationError
            ? error.message
            : "The resume could not be saved. Please try again.",
      },
      {
        status: error instanceof ResumeValidationError ? 400 : 503,
        headers: { "Cache-Control": "no-store" },
      },
    );
  }
}
