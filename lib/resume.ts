import "server-only";

import { randomUUID } from "node:crypto";
import { v2 as cloudinary } from "cloudinary";
import type { Collection } from "mongodb";
import { getMongoClient } from "./mongodb";
import { getCloudinaryEnvironment, getDatabaseEnvironment } from "./server-env";
import { MAX_RESUME_BYTES } from "./resume-constraints";

const RESUME_PUBLIC_ID_PREFIX = "portfolio-resume-";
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
  updatedAt: Date;
};

export type ResumeDTO = {
  publicId: string;
  url: string;
  updatedAt: string;
};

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

export async function createResumeUploadSignature(ownerId: string) {
  const environment = configureCloudinary();
  const timestamp = Math.floor(Date.now() / 1000);
  const publicId = `${RESUME_PUBLIC_ID_PREFIX}${randomUUID()}`;
  const paramsToSign = {
    allowed_formats: "pdf",
    overwrite: false,
    public_id: publicId,
    timestamp,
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
  };
}

async function getVerifiedCloudinaryResume(
  publicId: string,
): Promise<{ publicId: string; url: string }> {
  const environment = configureCloudinary();
  const resource = await cloudinary.api.resource(publicId, {
    resource_type: "image",
    type: "upload",
  });

  if (
    resource.public_id !== publicId ||
    resource.resource_type !== "image" ||
    typeof resource.bytes !== "number" ||
    resource.bytes <= 0 ||
    resource.bytes > MAX_RESUME_BYTES ||
    typeof resource.format !== "string" ||
    resource.format.toLowerCase() !== "pdf" ||
    !isValidResumeUrl(resource.secure_url, publicId, environment.cloudName)
  ) {
    throw new ResumeValidationError();
  }

  return { publicId, url: resource.secure_url };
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
    !(document.updatedAt instanceof Date)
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
    updatedAt: document.updatedAt.toISOString(),
  };
}
