import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/mongodb";
import { requireAdmin } from "@/lib/admin";
import {
  serializeProject,
  validateProject,
  toProjectDoc,
  type ProjectDoc,
} from "@/lib/projects";

type Params = { params: Promise<{ id: string }> };

function toObjectId(id: string) {
  return ObjectId.isValid(id) ? new ObjectId(id) : null;
}

export async function GET(_request: Request, { params }: Params) {
  const { id } = await params;
  const oid = toObjectId(id);
  if (!oid) return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  const db = await getDb();
  const doc = await db.collection("projects").findOne({ _id: oid });
  if (!doc) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(serializeProject(doc));
}

export async function PUT(request: Request, { params }: Params) {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await params;
  const oid = toObjectId(id);
  if (!oid) return NextResponse.json({ error: "Invalid id" }, { status: 400 });

  const body = (await request.json().catch(() => null)) as ProjectDoc | null;
  if (!body) return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  const error = validateProject(body);
  if (error) return NextResponse.json({ error }, { status: 400 });

  const db = await getDb();
  const result = await db
    .collection("projects")
    .findOneAndUpdate({ _id: oid }, { $set: toProjectDoc(body) }, { returnDocument: "after" });
  if (!result) return NextResponse.json({ error: "Not found" }, { status: 404 });
  revalidateTag("projects", { expire: 0 });
  return NextResponse.json(serializeProject(result));
}

export async function DELETE(_request: Request, { params }: Params) {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await params;
  const oid = toObjectId(id);
  if (!oid) return NextResponse.json({ error: "Invalid id" }, { status: 400 });

  const db = await getDb();
  const result = await db.collection("projects").deleteOne({ _id: oid });
  if (result.deletedCount === 0) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  revalidateTag("projects", { expire: 0 });
  return NextResponse.json({ ok: true });
}
