import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { getDb } from "@/lib/mongodb";
import { requireAdmin } from "@/lib/admin";
import { getSiteContentFresh } from "@/lib/site-data";
import { sanitizeSiteContent } from "@/lib/content";

/* Site content (all homepage text/lists) in MongoDB `siteContent` {_id:"current"}.
   GET    — admin only (dashboard editor). Returns merged content (DB over defaults).
   PUT    — admin only. { content } → sanitized, saved, homepage cache revalidated.
   DELETE — admin only. Clears the saved document (site falls back to defaults). */

export async function GET() {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return NextResponse.json(await getSiteContentFresh());
}

export async function PUT(request: Request) {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = await request.json().catch(() => null);
  const content = sanitizeSiteContent(body?.content ?? body);
  const db = await getDb();
  await db.collection("siteContent").updateOne(
    { _id: "current" as never },
    { $set: { content, updatedAt: new Date() } },
    { upsert: true }
  );
  revalidateTag("site-content", { expire: 0 });
  return NextResponse.json(content);
}

export async function DELETE() {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const db = await getDb();
  await db.collection("siteContent").deleteOne({ _id: "current" as never });
  revalidateTag("site-content", { expire: 0 });
  return NextResponse.json({ ok: true });
}
