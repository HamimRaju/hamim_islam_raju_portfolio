import {
  ObjectId,
  type Collection,
  type WithId,
} from "mongodb";
import { getMongoClient } from "../mongodb.ts";
import { getDatabaseEnvironment } from "../server-env.ts";
import { normalizeProjectTitle } from "./validation";
import type {
  ProjectDTO,
  ProjectInput,
  PublicProjectDTO,
} from "./types";

type ProjectDocument = ProjectInput & {
  normalizedTitle: string;
  createdAt: Date;
  updatedAt: Date;
};

let titleIndexPromise: Promise<string> | undefined;

function getProjectsCollection(): Collection<ProjectDocument> {
  const environment = getDatabaseEnvironment();
  return getMongoClient(environment.mongodbUri)
    .db(environment.mongodbDb)
    .collection<ProjectDocument>("projects");
}

async function ensureTitleIndex(
  collection: Collection<ProjectDocument>,
): Promise<void> {
  titleIndexPromise ??= collection
    .createIndex(
      { normalizedTitle: 1 },
      {
        name: "projects_normalized_title_unique",
        unique: true,
        partialFilterExpression: {
          normalizedTitle: { $type: "string" },
        },
      },
    )
    .catch((error: unknown) => {
      titleIndexPromise = undefined;
      throw error;
    });

  await titleIndexPromise;
}

function toProjectDTO(document: WithId<ProjectDocument>): ProjectDTO {
  return {
    id: document._id.toHexString(),
    title: document.title,
    description: document.description,
    category: document.category,
    technologies: document.technologies,
    imageUrl: document.imageUrl,
    imagePublicId:
      typeof document.imagePublicId === "string" ? document.imagePublicId : null,
    liveUrl: document.liveUrl,
    githubUrl: document.githubUrl,
    featured: document.featured,
    sortOrder: document.sortOrder,
    createdAt: document.createdAt.toISOString(),
    updatedAt: document.updatedAt.toISOString(),
  };
}

function safeExternalUrl(value: unknown): string {
  if (typeof value !== "string" || !value.trim()) return "";

  const candidate = value.trim();
  try {
    const url = new URL(candidate);
    return (url.protocol === "https:" || url.protocol === "http:") &&
      !url.username &&
      !url.password
      ? candidate
      : "";
  } catch {
    return "";
  }
}

function safeImageReference(value: unknown): string {
  if (typeof value !== "string" || !value.trim()) return "";

  const candidate = value.trim();
  if (
    candidate.startsWith("/") &&
    !candidate.startsWith("//") &&
    !candidate.includes("\\") &&
    !/[\u0000-\u001f]/.test(candidate)
  ) {
    return candidate;
  }

  return safeExternalUrl(candidate);
}

export async function listProjects(): Promise<ProjectDTO[]> {
  const collection = getProjectsCollection();
  const documents = await collection
    .find({})
    .sort({ sortOrder: 1, updatedAt: -1, _id: 1 })
    .toArray();

  return documents.map(toProjectDTO);
}

export async function getProjectById(id: string): Promise<ProjectDTO | null> {
  const document = await getProjectsCollection().findOne({
    _id: new ObjectId(id),
  });

  return document ? toProjectDTO(document) : null;
}

export async function listPublicProjects(): Promise<PublicProjectDTO[]> {
  const collection = getProjectsCollection();
  const documents = await collection
    .find(
      {},
      {
        projection: {
          _id: 1,
          title: 1,
          description: 1,
          category: 1,
          technologies: 1,
          imageUrl: 1,
          liveUrl: 1,
          githubUrl: 1,
          featured: 1,
          sortOrder: 1,
        },
      },
    )
    .sort({ sortOrder: 1, _id: 1 })
    .toArray();

  return documents.flatMap((document) => {
    if (
      typeof document.title !== "string" ||
      typeof document.description !== "string" ||
      (document.category !== "Full-Stack" && document.category !== "Frontend")
    ) {
      return [];
    }

    return [
      {
        id: document._id.toHexString(),
        title: document.title,
        description: document.description,
        category: document.category,
        technologies: Array.isArray(document.technologies)
          ? document.technologies.filter(
              (technology): technology is string =>
                typeof technology === "string" && technology.trim().length > 0,
            )
          : [],
        image: safeImageReference(document.imageUrl),
        liveUrl: safeExternalUrl(document.liveUrl),
        githubUrl: safeExternalUrl(document.githubUrl),
        featured: document.featured === true,
      },
    ];
  });
}

export async function createProject(input: ProjectInput): Promise<ProjectDTO> {
  const collection = getProjectsCollection();
  await ensureTitleIndex(collection);
  const now = new Date();
  const document: ProjectDocument = {
    ...input,
    normalizedTitle: normalizeProjectTitle(input.title),
    createdAt: now,
    updatedAt: now,
  };
  const result = await collection.insertOne(document);

  return toProjectDTO({ ...document, _id: result.insertedId });
}

export async function updateProject(
  id: string,
  input: ProjectInput,
): Promise<{ project: ProjectDTO; previousImagePublicId: string | null } | null> {
  const collection = getProjectsCollection();
  await ensureTitleIndex(collection);
  const objectId = new ObjectId(id);
  const previousDocument = await collection.findOneAndUpdate(
    { _id: objectId },
    {
      $set: {
        ...input,
        normalizedTitle: normalizeProjectTitle(input.title),
        updatedAt: new Date(),
      },
    },
    { returnDocument: "before" },
  );

  if (!previousDocument) return null;

  const updatedDocument = await collection.findOne({ _id: objectId });
  if (!updatedDocument) return null;

  return {
    project: toProjectDTO(updatedDocument),
    previousImagePublicId:
      typeof previousDocument.imagePublicId === "string"
        ? previousDocument.imagePublicId
        : null,
  };
}

export async function deleteProject(
  id: string,
): Promise<{ deleted: boolean; imagePublicId: string | null }> {
  const collection = getProjectsCollection();
  const deletedDocument = await collection.findOneAndDelete({
    _id: new ObjectId(id),
  });

  return {
    deleted: deletedDocument !== null,
    imagePublicId:
      typeof deletedDocument?.imagePublicId === "string"
        ? deletedDocument.imagePublicId
        : null,
  };
}

export function isDuplicateProjectTitleError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === 11000
  );
}
