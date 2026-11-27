import { createProjectImageUploadSignature } from "@/lib/cloudinary";
import { isValidProjectImageMetadata } from "@/lib/projects/image-constraints";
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

  let metadata: unknown;
  try {
    metadata = await request.json();
  } catch {
    return Response.json(
      { error: "Choose a valid image file." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  if (!isValidProjectImageMetadata(metadata)) {
    return Response.json(
      { error: "Choose a supported image file that is 5 MB or smaller." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  try {
    const signature = await createProjectImageUploadSignature(session.user.id);
    return Response.json(signature, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return Response.json(
      { error: "Image uploads are temporarily unavailable. Try again later." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
