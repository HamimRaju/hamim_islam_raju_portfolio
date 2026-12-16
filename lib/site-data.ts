import { cacheLife, cacheTag } from "next/cache";
import { getDb } from "./mongodb";
import { defaultContent, sanitizeSiteContent } from "./content";
import type { SiteContent } from "./content";

/* Server-side data for the homepage. Each getter is
   - 'use cache' + tagged: DB is hit once, then served from cache (static,
     no per-request DB query, no client fetch) → homepage speed unchanged.
   - revalidated by admin mutations via revalidateTag(tag, { expire: 0 })
     (projects / site-content), plus an 'hours' cacheLife safety net.
   - failure-safe: any DB error returns the built-in defaults, so the
     site never breaks because MongoDB is unreachable. */

async function readSiteContentFresh(): Promise<SiteContent> {
  try {
    const db = await getDb();
    const doc = await db.collection("siteContent").findOne({ _id: "current" as never });
    return sanitizeSiteContent(doc?.content ?? defaultContent);
  } catch {
    return defaultContent;
  }
}

/* Uncached read for the admin editor (always shows the saved truth). */
export const getSiteContentFresh = readSiteContentFresh;

export async function getSiteContent(): Promise<SiteContent> {
  "use cache";
  cacheTag("site-content");
  cacheLife("hours");
  return readSiteContentFresh();
}

export type HomeProject = {
  id: string; title: string; description: string; category: string;
  technologies: string[]; image: string; liveUrl: string; githubUrl: string; featured: boolean;
};

async function readProjectsFresh(): Promise<HomeProject[]> {
  try {
    const db = await getDb();
    const docs = await db.collection("projects").find().sort({ sortOrder: 1, createdAt: 1 }).toArray();
    return docs.map((p: Record<string, unknown>) => ({
      id: String(p._id),
      title: String(p.title || ""),
      description: String(p.description || ""),
      category: String(p.category || "Full-Stack"),
      technologies: Array.isArray(p.technologies) ? p.technologies.map(String) : [],
      image: String(p.imageUrl || p.image || ""),
      liveUrl: String(p.liveUrl || ""),
      githubUrl: String(p.githubUrl || ""),
      featured: !!p.featured,
    }));
  } catch {
    return [];
  }
}

export async function getHomeProjects(): Promise<HomeProject[]> {
  "use cache";
  cacheTag("projects");
  cacheLife("hours");
  return readProjectsFresh();
}

async function readResumeFresh(): Promise<string> {
  try {
    const db = await getDb();
    const doc = await db.collection("siteSettings").findOne({ _id: "current" as never });
    return (doc?.url as string) || "/resume.pdf";
  } catch {
    return "/resume.pdf";
  }
}

export async function getResumeUrl(): Promise<string> {
  "use cache";
  cacheTag("site-content");
  cacheLife("hours");
  return readResumeFresh();
}
