import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { getDb } from "@/lib/mongodb";
import { requireAdmin } from "@/lib/admin";
import {
  serializeProject,
  validateProject,
  toProjectDoc,
  type ProjectDoc,
} from "@/lib/projects";

/* Projects live in MongoDB (`projects` collection) and are managed from
   /admin. GET is public (the portfolio homepage reads it); POST is admin-only. */

export async function GET() {
  try {
    const db = await getDb();
    const projects = await db
      .collection("projects")
      .find()
      .sort({ sortOrder: 1, createdAt: 1 })
      .toArray();
    return NextResponse.json(projects.map(serializeProject));
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load projects" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = (await request.json().catch(() => null)) as ProjectDoc | null;
  if (!body) return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  const error = validateProject(body);
  if (error) return NextResponse.json({ error }, { status: 400 });

  const doc = toProjectDoc(body, new Date());
  const db = await getDb();
  const result = await db.collection("projects").insertOne(doc as never);
  revalidateTag("projects", { expire: 0 });
  return NextResponse.json({ ...doc, _id: String(result.insertedId) }, { status: 201 });
}
