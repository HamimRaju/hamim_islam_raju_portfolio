import type { Metadata } from "next";
import HomeClient from "./components/HomeClient";
import { getHomeProjects, getResumeUrl, getSiteContent } from "@/lib/site-data";
import type { Project } from "./components/Projects";

/* Server Component: all homepage content (text, lists, projects, resume)
   is fetched here from MongoDB through tagged 'use cache' getters, then
   passed as props to the interactive client shell. Visitors get a static,
   cache-served page — no client-side fetching, no content flash — while
   admin edits at /admin revalidate the tags for instant updates. */

export async function generateMetadata(): Promise<Metadata> {
  const content = await getSiteContent();
  return {
    title: content.site.title,
    description: content.site.description,
  };
}

export default async function Home() {
  const [content, projects, resumeUrl] = await Promise.all([
    getSiteContent(),
    getHomeProjects(),
    getResumeUrl(),
  ]);

  const mappedProjects: Project[] = projects.map((p) => ({
    ...p,
    category: (["Full-Stack", "Frontend"].includes(p.category) ? p.category : "Full-Stack") as Project["category"],
  }));

  return (
    <HomeClient
      content={content}
      projects={mappedProjects.length ? mappedProjects : null}
      resumeUrl={resumeUrl}
    />
  );
}
