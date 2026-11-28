import "server-only";

import { randomUUID } from "node:crypto";
import { v2 as cloudinary } from "cloudinary";
import type { Collection } from "mongodb";
import { getMongoClient } from "./mongodb";
import { getCloudinaryEnvironment, getDatabaseEnvironment } from "./server-env";
import { MAX_RESUME_BYTES } from "./resume-constraints";

const RESUME_PUBLIC_ID_PREFIX = "portfolio-resume-";
const RESUME_DELIVERY_TYPE = "upload";
const UPLOAD_INTENT_LIFETIME_MS = 24 * 60 * 60 * 1000;

type ResumeUploadIntent = {
  publicId: string;
  ownerId: string;
  status: "pending" | "saving" | "cleaning" | "consumed";
  createdAt: Date;
  expiresAt: Date;
};

type ResumeDocument = {
  _id: "current";
  publicId: string;
  url: string;
  assetId?: string;
  bytes?: number;
  format?: string;
  deliveryType?: "upload";
  updatedAt: Date;
};

export type ResumeDTO = {
  publicId: string;
  url: string;
  assetId?: string;
  bytes?: number;
  format?: string;
  deliveryType?: "upload";
  updatedAt: string;
};

export async function fetchCloudinaryResume(
  resume: ResumeDTO,
  range?: string | null,
): Promise<Response> {
  const environment = configureCloudinary();
  if (!isValidResumeUrl(resume.url, resume.publicId, environment.cloudName)) {
    throw new Error("Invalid resume URL.");
  }

  // Keep this signed API URL server-side; the product's public PDF delivery
  // policy blocks the otherwise-valid CDN URL for this asset.
  const downloadUrl = cloudinary.utils.private_download_url(
    resume.publicId,
    "pdf",
    {
      resource_type: "image",
      type: RESUME_DELIVERY_TYPE,
      expires_at: Math.floor(Date.now() / 1000) + 5 * 60,
      attachment: false,
    },
  );
  if (!isValidResumeDownloadUrl(downloadUrl, resume.publicId, environment)) {
    throw new Error("Could not create a secure resume download URL.");
  }

  const upstream = await fetch(downloadUrl, {
    cache: "no-store",
    redirect: "error",
    headers: range ? { Range: range } : undefined,
  });

  if (
    !isValidResumeDownloadUrl(upstream.url, resume.publicId, environment)
  ) {
    await upstream.body?.cancel().catch(() => {});
    throw new Error("Unexpected resume redirect.");
  }

  return upstream;
}

export class ResumeValidationError extends Error {
  constructor() {
    super("Upload a valid PDF that is 10 MB or smaller.");
    this.name = "ResumeValidationError";
  }
}

function getUploadIntentsCollection(): Collection<ResumeUploadIntent> {
  const environment = getDatabaseEnvironment();
  return getMongoClient(environment.mongodbUri)
    .db(environment.mongodbDb)
    .collection<ResumeUploadIntent>("resumeUploadIntents");
}

function getResumeCollection(): Collection<ResumeDocument> {
  const environment = getDatabaseEnvironment();
  return getMongoClient(environment.mongodbUri)
    .db(environment.mongodbDb)
    .collection<ResumeDocument>("siteSettings");
}

function configureCloudinary() {
  const environment = getCloudinaryEnvironment();
  cloudinary.config({
    cloud_name: environment.cloudName,
    api_key: environment.apiKey,
    api_secret: environment.apiSecret,
    secure: true,
  });
  return environment;
}

function isResumePublicId(value: unknown): value is string {
  return (
    typeof value === "string" &&
    new RegExp(`^${RESUME_PUBLIC_ID_PREFIX}[0-9a-f-]{36}$`, "i").test(value)
  );
}

function isValidResumeUrl(
  value: unknown,
  publicId: string,
  cloudName: string,
): value is string {
  if (typeof value !== "string") return false;

  try {
    const url = new URL(value);
    const finalPathSegment = decodeURIComponent(
      url.pathname.split("/").at(-1) ?? "",
    );
    return (
      url.protocol === "https:" &&
      url.hostname === "res.cloudinary.com" &&
      url.pathname.startsWith(
        `/${encodeURIComponent(cloudName)}/image/upload/`,
      ) &&
      finalPathSegment === `${publicId}.pdf`
    );
  } catch {
    return false;
  }
}

function isValidResumeDownloadUrl(
  value: unknown,
  publicId: string,
  environment: ReturnType<typeof getCloudinaryEnvironment>,
): value is string {
  if (typeof value !== "string") return false;

  try {
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      url.hostname === "api.cloudinary.com" &&
      url.pathname ===
        `/v1_1/${encodeURIComponent(environment.cloudName)}/image/download` &&
      url.searchParams.get("public_id") === publicId &&
      url.searchParams.get("format") === "pdf" &&
      url.searchParams.get("type") === RESUME_DELIVERY_TYPE &&
      url.searchParams.get("api_key") === environment.apiKey &&
      url.searchParams.has("signature") &&
      url.searchParams.has("timestamp")
    );
  } catch {
    return false;
  }
}

export async function createResumeUploadSignature(ownerId: string) {
  const environment = configureCloudinary();
  const timestamp = Math.floor(Date.now() / 1000);
  const publicId = `${RESUME_PUBLIC_ID_PREFIX}${randomUUID()}`;
  const paramsToSign = {
    allowed_formats: "pdf",
    overwrite: false,
    public_id: publicId,
    timestamp,
    type: RESUME_DELIVERY_TYPE,
  };

  await getUploadIntentsCollection().insertOne({
    publicId,
    ownerId,
    status: "pending",
    createdAt: new Date(),
    expiresAt: new Date(Date.now() + UPLOAD_INTENT_LIFETIME_MS),
  });

  return {
    apiKey: environment.apiKey,
    cloudName: environment.cloudName,
    publicId,
    signature: cloudinary.utils.api_sign_request(
      paramsToSign,
      environment.apiSecret,
    ),
    timestamp,
    allowedFormats: "pdf",
    deliveryType: RESUME_DELIVERY_TYPE,
  };
}

async function getVerifiedCloudinaryResume(
  publicId: string,
): Promise<{
  publicId: string;
  url: string;
  assetId: string;
  bytes: number;
  format: string;
  deliveryType: "upload";
}> {
  const environment = configureCloudinary();
  const resource = await cloudinary.api.resource(publicId, {
    resource_type: "image",
    type: "upload",
  });

  if (
    resource.public_id !== publicId ||
    typeof resource.asset_id !== "string" ||
    resource.resource_type !== "image" ||
    resource.type !== RESUME_DELIVERY_TYPE ||
    typeof resource.bytes !== "number" ||
    resource.bytes <= 0 ||
    resource.bytes > MAX_RESUME_BYTES ||
    typeof resource.format !== "string" ||
    resource.format.toLowerCase() !== "pdf" ||
    !isValidResumeUrl(resource.secure_url, publicId, environment.cloudName)
  ) {
    throw new ResumeValidationError();
  }

  return {
    publicId,
    url: resource.secure_url,
    assetId: resource.asset_id,
    bytes: resource.bytes,
    format: resource.format.toLowerCase(),
    deliveryType: RESUME_DELIVERY_TYPE,
  };
}

async function deleteCloudinaryResume(publicId: string): Promise<void> {
  if (!isResumePublicId(publicId)) return;

  configureCloudinary();
  const result = await cloudinary.uploader.destroy(publicId, {
    resource_type: "image",
    type: "upload",
    invalidate: true,
  });

  if (result.result !== "ok" && result.result !== "not found") {
    throw new Error("Resume cleanup failed.");
  }
}

export async function finalizePendingResume(
  publicId: string,
  ownerId: string,
): Promise<{ resume: ResumeDTO; cleanupWarning: boolean } | null> {
  if (!isResumePublicId(publicId)) return null;

  const intents = getUploadIntentsCollection();
  const intent = await intents.findOneAndUpdate(
    {
      publicId,
      ownerId,
      status: "pending",
      expiresAt: { $gt: new Date() },
    },
    { $set: { status: "saving" } },
    { returnDocument: "after" },
  );
  if (!intent) return null;

  try {
    const verified = await getVerifiedCloudinaryResume(intent.publicId);
    const updatedAt = new Date();
    const previous = await getResumeCollection().findOneAndUpdate(
      { _id: "current" },
      {
        $set: {
          publicId: verified.publicId,
          url: verified.url,
          assetId: verified.assetId,
          bytes: verified.bytes,
          format: verified.format,
          deliveryType: verified.deliveryType,
          updatedAt,
        },
      },
      { upsert: true, returnDocument: "before" },
    );

    await intents.updateOne(
      { _id: intent._id, status: "saving" },
      { $set: { status: "consumed" } },
    );

    let cleanupWarning = false;
    if (
      previous &&
      typeof previous.publicId === "string" &&
      previous.publicId !== verified.publicId
    ) {
      try {
        await deleteCloudinaryResume(previous.publicId);
      } catch {
        cleanupWarning = true;
      }
    }

    return {
      resume: {
        ...verified,
        updatedAt: updatedAt.toISOString(),
      },
      cleanupWarning,
    };
  } catch (error) {
    await intents
      .updateOne(
        { _id: intent._id, status: "saving" },
        { $set: { status: "pending" } },
      )
      .catch(() => {});
    throw error;
  }
}

export type ResumeCleanupResult = "deleted" | "missing" | "referenced";

export async function cleanupPendingResume(
  publicId: string,
  ownerId: string,
): Promise<ResumeCleanupResult> {
  if (!isResumePublicId(publicId)) return "missing";

  const intents = getUploadIntentsCollection();
  const intent = await intents.findOneAndUpdate(
    { publicId, ownerId, status: "pending" },
    { $set: { status: "cleaning" } },
    { returnDocument: "after" },
  );
  if (!intent) return "missing";

  try {
    const current = await getResumeCollection().findOne({
      _id: "current",
      publicId: intent.publicId,
    });
    if (current) {
      await intents.updateOne(
        { _id: intent._id, status: "cleaning" },
        { $set: { status: "pending" } },
      );
      return "referenced";
    }

    await deleteCloudinaryResume(intent.publicId);
    await intents.deleteOne({ _id: intent._id, status: "cleaning" });
    return "deleted";
  } catch (error) {
    await intents
      .updateOne(
        { _id: intent._id, status: "cleaning" },
        { $set: { status: "pending" } },
      )
      .catch(() => {});
    throw error;
  }
}

export async function getCurrentResume(): Promise<ResumeDTO | null> {
  const document = await getResumeCollection().findOne({ _id: "current" });
  if (
    !document ||
    !isResumePublicId(document.publicId) ||
    !(document.updatedAt instanceof Date) ||
    (document.assetId !== undefined &&
      typeof document.assetId !== "string") ||
    (document.deliveryType !== undefined &&
      document.deliveryType !== RESUME_DELIVERY_TYPE) ||
    (document.bytes !== undefined &&
      (!Number.isSafeInteger(document.bytes) ||
        document.bytes <= 0 ||
        document.bytes > MAX_RESUME_BYTES)) ||
    (document.format !== undefined &&
      (typeof document.format !== "string" ||
        document.format.toLowerCase() !== "pdf"))
  ) {
    return null;
  }

  let environment: ReturnType<typeof getCloudinaryEnvironment>;
  try {
    environment = getCloudinaryEnvironment();
  } catch {
    return null;
  }

  if (!isValidResumeUrl(document.url, document.publicId, environment.cloudName)) {
    return null;
  }

  return {
    publicId: document.publicId,
    url: document.url,
    ...(typeof document.assetId === "string"
      ? { assetId: document.assetId }
      : {}),
    ...(typeof document.bytes === "number" ? { bytes: document.bytes } : {}),
    ...(typeof document.format === "string" ? { format: document.format } : {}),
    ...(document.deliveryType === RESUME_DELIVERY_TYPE
      ? { deliveryType: document.deliveryType }
      : {}),
    updatedAt: document.updatedAt.toISOString(),
  };
}
