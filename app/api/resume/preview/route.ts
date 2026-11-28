import { fetchCloudinaryResume, getCurrentResume } from "@/lib/resume";

const RESUME_FILENAME = "Sheikh-Hamim-Islam-Raju-Resume.pdf";

export async function GET(request: Request): Promise<Response> {
  const resume = await getCurrentResume().catch(() => null);
  if (!resume) {
    return Response.redirect(new URL("/resume.pdf", request.url));
  }

  try {
    const upstream = await fetchCloudinaryResume(
      resume,
      request.headers.get("range"),
    );

    if ((!upstream.ok && upstream.status !== 206) || !upstream.body) {
      return new Response("The resume is temporarily unavailable.", {
        status: 502,
        headers: { "Cache-Control": "no-store" },
      });
    }

    const headers = new Headers({
      "Cache-Control": "private, no-store",
      "Content-Disposition": `inline; filename="${RESUME_FILENAME}"`,
      "Content-Type": "application/pdf",
      "X-Content-Type-Options": "nosniff",
    });

    for (const name of ["accept-ranges", "content-length", "content-range"]) {
      const value = upstream.headers.get(name);
      if (value) headers.set(name, value);
    }

    return new Response(upstream.body, {
      status: upstream.status,
      headers,
    });
  } catch {
    return new Response("The resume is temporarily unavailable.", {
      status: 502,
      headers: { "Cache-Control": "no-store" },
    });
  }
}
