import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { randomUUID } from "crypto";
import { cloudinary } from "@/lib/cloudinary";
import { getDb } from "@/lib/mongodb";
import { requireAdmin } from "@/lib/admin";

/* Admin-only Cloudinary upload (server-side, using .env credentials).
   POST multipart form field "file":
     ?kind=image  -> project image, returns { url, publicId }
     ?kind=resume -> PDF resume, updates siteSettings { _id: "current" }
                     and returns { url, publicId }                       */

const MAX_BYTES = 10 * 1024 * 1024; // 10 MB

function uploadBuffer(
  buffer: Buffer,
  options: Record<string, unknown>
): Promise<{ secure_url: string; public_id: string; asset_id?: string; format?: string; bytes?: number }> {
  return new Promise((resolve, reject) => {
    cloudinary.uploader
      .upload_stream(options, (error, result) => {
        if (error || !result) {
          reject(error ?? new Error("Cloudinary upload failed"));
        } else {
          resolve(result);
        }
      })
      .end(buffer);
  });
}

export async function POST(request: Request) {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const kind = new URL(request.url).searchParams.get("kind") === "resume" ? "resume" : "image";

  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No file provided" }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: "File is larger than 10 MB" }, { status: 400 });
  }
  if (kind === "resume" && !/pdf$/i.test(file.type) && !file.name.toLowerCase().endsWith(".pdf")) {
    return NextResponse.json({ error: "Resume must be a PDF file" }, { status: 400 });
  }

  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    const prefix = kind === "resume" ? "portfolio-resume" : "portfolio-project";
    const result = await uploadBuffer(buffer, {
      public_id: `${prefix}-${randomUUID()}`,
      resource_type: kind === "resume" ? "raw" : "image",
      format: kind === "resume" ? "pdf" : undefined,
    });

    if (kind === "resume") {
      const db = await getDb();
      await db.collection("siteSettings").updateOne(
        { _id: "current" as never },
        {
          $set: {
            publicId: result.public_id,
            url: result.secure_url,
            assetId: result.asset_id || "",
            bytes: result.bytes || file.size,
            deliveryType: "upload",
            format: result.format || "pdf",
            updatedAt: new Date(),
          },
        },
        { upsert: true }
      );
      revalidateTag("site-content", { expire: 0 });
    }

    return NextResponse.json(
      { url: result.secure_url, publicId: result.public_id },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Upload failed" },
      { status: 500 }
    );
  }
}
