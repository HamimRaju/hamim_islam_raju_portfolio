/* Shared project shape + helpers for the `projects` MongoDB collection.
   Field names match the existing documents (imageUrl, sortOrder, …). */

export type ProjectDoc = {
  _id?: string;
  title: string;
  description: string;
  category: string;
  technologies: string[];
  imageUrl: string;
  imagePublicId?: string;
  liveUrl: string;
  githubUrl: string;
  featured?: boolean;
  sortOrder?: number;
  normalizedTitle?: string;
  createdAt?: Date | string;
  updatedAt?: Date | string;
};

export function serializeProject(doc: Record<string, unknown>) {
  return { ...doc, _id: String(doc._id) };
}

export function validateProject(body: Partial<ProjectDoc>) {
  if (!body.title?.trim()) return "Title is required";
  if (!body.description?.trim()) return "Description is required";
  if (!body.category?.trim()) return "Category is required";
  return null;
}

export function toProjectDoc(body: Partial<ProjectDoc>, createdAt?: Date) {
  const now = new Date();
  return {
    title: (body.title || "").trim(),
    description: (body.description || "").trim(),
    category: body.category || "Full-Stack",
    technologies: Array.isArray(body.technologies) ? body.technologies : [],
    imageUrl: body.imageUrl || "",
    imagePublicId: body.imagePublicId || "",
    liveUrl: body.liveUrl || "",
    githubUrl: body.githubUrl || "",
    featured: !!body.featured,
    sortOrder: typeof body.sortOrder === "number" ? body.sortOrder : 0,
    normalizedTitle: (body.title || "").trim().toLowerCase(),
    ...(createdAt ? { createdAt } : {}),
    updatedAt: now,
  };
}
