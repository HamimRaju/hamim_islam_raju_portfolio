import { getCurrentResume } from "@/lib/resume";

export async function GET(request: Request): Promise<Response> {
  const resume = await getCurrentResume().catch(() => null);
  if (!resume) {
    return Response.redirect(new URL("/resume.pdf", request.url));
  }

  try {
    const upstream = await fetch(resume.url, {
      cache: "no-store",
      redirect: "error",
    });
    if (!upstream.ok || !upstream.body) {
      return new Response("The resume is temporarily unavailable.", {
        status: 502,
        headers: { "Cache-Control": "no-store" },
      });
    }

    return new Response(upstream.body, {
      headers: {
        "Cache-Control": "private, no-store",
        "Content-Disposition":
          'attachment; filename="Sheikh-Hamim-Islam-Raju-Resume.pdf"',
        "Content-Type": "application/pdf",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response("The resume is temporarily unavailable.", {
      status: 502,
      headers: { "Cache-Control": "no-store" },
    });
  }
}
