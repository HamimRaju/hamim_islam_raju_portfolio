import { NextResponse } from "next/server";
import { getDb } from "@/lib/mongodb";

/* Public site settings from the `siteSettings` collection (document
   _id: "current"). The homepage reads resumeUrl for the Resume button,
   falling back to /resume.pdf when unset. */
export async function GET() {
  try {
    const db = await getDb();
    const doc = await db.collection("siteSettings").findOne({ _id: "current" as never });
    return NextResponse.json({
      resumeUrl: (doc?.url as string) || null,
      resumePublicId: (doc?.publicId as string) || null,
    });
  } catch {
    return NextResponse.json({ resumeUrl: null, resumePublicId: null });
  }
}
