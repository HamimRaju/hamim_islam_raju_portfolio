import "server-only";

import { v2 as cloudinary } from "cloudinary";
import { randomUUID } from "node:crypto";
import type { Collection } from "mongodb";
import { getMongoClient } from "./mongodb";
import {
  MAX_PROJECT_IMAGE_BYTES,
  PROJECT_IMAGE_FORMATS,
} from "./projects/image-constraints";
import {
  getCloudinaryEnvironment,
  getDatabaseEnvironment,
} from "./server-env";

const PROJECT_IMAGE_PUBLIC_ID_PREFIX = "portfolio-project-";
const UPLOAD_INTENT_LIFETIME_MS = 24 * 60 * 60 * 1000;

type UploadIntent = {
  publicId: string;
  ownerId: string;
  status: "pending" | "saving" | "cleaning" | "consumed";
  createdAt: Date;
  expiresAt: Date;
  projectId?: string;
  consumedAt?: Date;
};

type VerifiedProjectImage = {
  imageUrl: string;
  imagePublicId: string;
};

export type ProjectImageCleanupResult = "deleted" | "missing" | "referenced";

export class ProjectImageValidationError extends Error {
  constructor() {
    super("Upload a valid image file that is 5 MB or smaller.");
    this.name = "ProjectImageValidationError";
  }
}

function getUploadIntentsCollection(): Collection<UploadIntent> {
  const environment = getDatabaseEnvironment();
  return getMongoClient(environment.mongodbUri)
    .db(environment.mongodbDb)
    .collection<UploadIntent>("cloudinaryUploadIntents");
}

function getProjectsCollection(): Collection<{ imagePublicId?: string | null }> {
  const environment = getDatabaseEnvironment();
  return getMongoClient(environment.mongodbUri)
    .db(environment.mongodbDb)
    .collection("projects");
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

export async function createProjectImageUploadSignature(ownerId: string) {
  const environment = configureCloudinary();
  const timestamp = Math.floor(Date.now() / 1000);
  const publicId = `${PROJECT_IMAGE_PUBLIC_ID_PREFIX}${randomUUID()}`;
  const paramsToSign = {
    allowed_formats: PROJECT_IMAGE_FORMATS.join(","),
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
    allowedFormats: PROJECT_IMAGE_FORMATS.join(","),
  };
}

function isProjectImagePublicId(value: unknown): value is string {
  return (
    typeof value === "string" &&
    new RegExp(
      `^${PROJECT_IMAGE_PUBLIC_ID_PREFIX}[0-9a-f-]{36}$`,
      "i",
    ).test(value)
  );
}

async function getVerifiedCloudinaryImage(
  publicId: string,
): Promise<VerifiedProjectImage> {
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
    resource.bytes > MAX_PROJECT_IMAGE_BYTES ||
    typeof resource.format !== "string" ||
    !PROJECT_IMAGE_FORMATS.includes(
      resource.format.toLowerCase() as (typeof PROJECT_IMAGE_FORMATS)[number],
    ) ||
    typeof resource.secure_url !== "string"
  ) {
    throw new ProjectImageValidationError();
  }

  let secureUrl: URL;
  try {
    secureUrl = new URL(resource.secure_url);
  } catch {
    throw new ProjectImageValidationError();
  }

  if (
    secureUrl.protocol !== "https:" ||
    secureUrl.hostname !== "res.cloudinary.com" ||
    !secureUrl.pathname.startsWith(
      `/${encodeURIComponent(environment.cloudName)}/image/upload/`,
    )
  ) {
    throw new ProjectImageValidationError();
  }

  return { imageUrl: secureUrl.toString(), imagePublicId: publicId };
}

export async function claimPendingProjectImage(
  publicId: string,
  ownerId: string,
): Promise<VerifiedProjectImage | null> {
  if (!isProjectImagePublicId(publicId)) return null;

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
    return await getVerifiedCloudinaryImage(intent.publicId);
  } catch (error) {
    if (error instanceof ProjectImageValidationError) {
      try {
        const cleanupResult = await deleteProjectImageIfUnreferenced(
          intent.publicId,
        );
        if (cleanupResult !== "referenced") {
          await intents.deleteOne({ _id: intent._id, status: "saving" });
        } else {
          await releasePendingProjectImage(intent.publicId, ownerId);
        }
      } catch {
        await releasePendingProjectImage(intent.publicId, ownerId);
      }
    } else {
      await releasePendingProjectImage(intent.publicId, ownerId);
    }
    throw error;
  }
}

export async function completePendingProjectImage(
  publicId: string,
  ownerId: string,
  projectId: string,
): Promise<void> {
  await getUploadIntentsCollection().updateOne(
    { publicId, ownerId, status: "saving" },
    {
      $set: {
        status: "consumed",
        projectId,
        consumedAt: new Date(),
      },
    },
  );
}

export async function releasePendingProjectImage(
  publicId: string,
  ownerId: string,
): Promise<void> {
  await getUploadIntentsCollection().updateOne(
    { publicId, ownerId, status: "saving" },
    { $set: { status: "pending" } },
  );
}

export async function cleanupPendingProjectImage(
  publicId: string,
  ownerId: string,
): Promise<ProjectImageCleanupResult> {
  if (!isProjectImagePublicId(publicId)) return "missing";

  const intents = getUploadIntentsCollection();
  const intent = await intents.findOneAndUpdate(
    { publicId, ownerId, status: "pending" },
    { $set: { status: "cleaning" } },
    { returnDocument: "after" },
  );
  if (!intent) return "missing";

  try {
    const result = await deleteProjectImageIfUnreferenced(intent.publicId);
    if (result === "referenced") {
      await intents.updateOne(
        { _id: intent._id, status: "cleaning" },
        { $set: { status: "pending" } },
      );
      return result;
    }

    await intents.deleteOne({ _id: intent._id, status: "cleaning" });
    return result;
  } catch (error) {
    await intents.updateOne(
      { _id: intent._id, status: "cleaning" },
      { $set: { status: "pending" } },
    );
    throw error;
  }
}

export async function deleteProjectImageIfUnreferenced(
  publicId: string,
): Promise<ProjectImageCleanupResult> {
  if (!isProjectImagePublicId(publicId)) return "missing";

  const referenceCount = await getProjectsCollection().countDocuments({
    imagePublicId: publicId,
  });
  if (referenceCount > 0) return "referenced";

  configureCloudinary();
  const result = await cloudinary.uploader.destroy(publicId, {
    resource_type: "image",
    type: "upload",
    invalidate: true,
  });

  if (result.result === "ok") return "deleted";
  if (result.result === "not found") return "missing";

  throw new Error("Cloudinary image cleanup failed.");
}
