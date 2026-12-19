"use client";

import { useEffect, useRef, useState } from "react";

/* ==========================================================================
   1. TYPES
   ========================================================================== */

type Category = "All" | "Full-Stack" | "Frontend";

export type Project = {
  id: string | number;
  title: string;
  description: string;
  category: Exclude<Category, "All">;
  technologies: string[];
  image: string;
  liveUrl: string;
  githubUrl: string;
  featured?: boolean; // gives the card a permanent emerald glow border
};

/* ==========================================================================
   2. DATA  (edit your projects and filters here)
   ========================================================================== */

const filters: Category[] = ["All", "Full-Stack", "Frontend"];

// How many cards form the 3D fanned showcase before "View More Projects"
const FEATURED_COUNT = 3;

/* Fallback shown until /api/projects (MongoDB, managed at /admin) loads,
   and kept if the database is unreachable. */
const fallbackProjects: Project[] = [
{
    id: 1,
    title: "Bazar-Dor",
    description:
     "Real-time market price tracker with secure login, live vegetable rate updates, and instant price comparisons.",
    category: "Full-Stack",
    technologies: ["Next.js", "Tailwind", "MongoDB"],
    image: "/Bazar-Dor.png",
    liveUrl: "https://ph-b14-a07.vercel.app",
    githubUrl: "https://github.com/HamimRaju/Bazar-Dor",
  },
  {
    id: 2,
    title: "Muscle Maker FITLOG",
    description:
      "Fitness tracking dashboard featuring custom workout logs, progress monitoring, and dynamic exercise insights for an optimal gym experience.",
    category: "Full-Stack",
    technologies: ["Next.js", "Typescript", "Tailwind CSS"],
    image:
      "/Muscle-Maker.png",
    liveUrl: "https://ph-b14-a06.vercel.app",
    githubUrl: "https://github.com/HamimRaju/Muscle-Maker",
    featured: true,
  },
  {
    id: 3,
    title: "Cyber3D Developer Hub",
    description:
      "Interactive 3D web experience with WebGL canvas shaders, dynamic lighting, and responsive UI interactions.",
    category: "Frontend",
    technologies: ["Three.js", "GSAP", "Tailwind"],
    image:
      "https://images.unsplash.com/photo-1510511459019-5dda7724fd87?auto=format&fit=crop&w=1000&q=85",
    liveUrl: "https://example.com",
    githubUrl: "https://github.com/",
  },
  {
    id: 4,
    title: "DevFlow Task Manager",
    description:
      "A productivity workspace for managing projects, tracking tasks, and collaborating through a clean, responsive interface.",
    category: "Full-Stack",
    technologies: ["Next.js", "TypeScript", "PostgreSQL"],
    image:
      "https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=1000&q=85",
    liveUrl: "https://example.com",
    githubUrl: "https://github.com/",
  },
  {
    id: 5,
    title: "Lumina Landing Page",
    description:
      "A modern product landing page featuring fluid transitions, bold typography, responsive layouts, and reusable UI components.",
    category: "Frontend",
    technologies: ["React", "Tailwind CSS", "Framer Motion"],
    image:
      "https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=1000&q=85",
    liveUrl: "https://example.com",
    githubUrl: "https://github.com/",
  },
  {
    id: 6,
    title: "CloudSync API Platform",
    description:
      "A backend service for managing application data with authentication, structured API endpoints, and database integration.",
    category: "Full-Stack",
    technologies: ["Node.js", "Express", "MongoDB"],
    image:
      "https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1000&q=85",
    liveUrl: "https://example.com",
    githubUrl: "https://github.com/",
  },
];

/* ==========================================================================
   3. ICONS
   ========================================================================== */

function GithubIcon({ className = "h-3.5 w-3.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12 .9a11.1 11.1 0 0 0-3.51 21.63c.56.1.76-.24.76-.54v-2.1c-3.1.68-3.76-1.32-3.76-1.32-.5-1.3-1.23-1.65-1.23-1.65-1.01-.69.08-.68.08-.68 1.12.08 1.71 1.15 1.71 1.15 1 1.7 2.62 1.2 3.26.92.1-.72.39-1.2.71-1.48-2.47-.28-5.07-1.24-5.07-5.5 0-1.21.43-2.2 1.15-2.98-.12-.28-.5-1.42.11-2.95 0 0 .94-.3 3.05 1.14a10.6 10.6 0 0 1 5.55 0c2.11-1.44 3.05-1.14 3.05-1.14.61 1.53.23 2.67.11 2.95.72.78 1.15 1.77 1.15 2.98 0 4.27-2.6 5.21-5.08 5.49.4.35.75 1.02.75 2.06v3.11c0 .3.2.65.77.54A11.1 11.1 0 0 0 12 .9Z" />
    </svg>
  );
}

/* Thin diagonal ↗ arrow used on the featured "View Live" buttons */
function DiagonalArrowIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-3 w-3 shrink-0"
      aria-hidden="true"
    >
      <path d="M7 17 17 7M8 7h9v9" />
    </svg>
  );
}

/* Live demo button (emerald→cyan gradient, like the rest of the site).
   `featured` swaps it for the red pill "View Live" style on featured cards. */
function LiveLink({
  href,
  className = "",
  featured = false,
  children,
}: {
  href: string;
  className?: string;
  featured?: boolean;
  children: React.ReactNode;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      onClick={(e) => e.stopPropagation()}
      className={`inline-flex items-center justify-center gap-1.5 font-bold transition-all duration-300 ${
        featured
          ? "bg-red-600 text-white shadow-[0_8px_24px_-6px_rgba(220,38,38,0.5)] hover:bg-red-500 hover:shadow-[0_10px_28px_-6px_rgba(239,68,68,0.65)]"
          : "bg-gradient-to-r from-emerald-400 to-cyan-400 text-slate-950 shadow-[0_0_16px_rgba(0,214,180,0.25)] hover:shadow-[0_0_24px_rgba(0,214,180,0.45)]"
      } ${className}`}
    >
      {children}
    </a>
  );
}

function GithubLink({
  href,
  className = "",
  label = "GitHub",
  featured = false,
}: {
  href: string;
  className?: string;
  label?: string;
  featured?: boolean;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      onClick={(e) => e.stopPropagation()}
      className={`inline-flex items-center justify-center gap-1.5 transition-all duration-300 ${
        featured
          ? "border border-neutral-700 bg-[#090909] font-bold text-white hover:border-neutral-500 hover:bg-black"
          : "border border-slate-700 bg-[#090909]/60 font-semibold text-slate-200 hover:border-cyan-400/60 hover:text-white"
      } ${className}`}
    >
      <GithubIcon className={featured ? "h-4 w-4" : "h-3.5 w-3.5"} />
      {label}
    </a>
  );
}

/* ==========================================================================
   4. HOOKS
   ========================================================================== */

// Returns `visible = true` once the element has scrolled into view
function useInView<T extends HTMLElement>(threshold = 0.08) {
  const ref = useRef<T>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold }
    );

    observer.observe(element);
    return () => observer.disconnect();
  }, [threshold]);

  return { ref, visible };
}

/* ==========================================================================
   5. FEATURED CARDS  (top-centre, left-fanned, right-fanned)
   ========================================================================== */

const cardShell =
  "project-card cursor-pointer overflow-hidden rounded-[28px] border-[1.5px] bg-[#0a1220] text-white shadow-2xl";

function TopFeaturedCard({
  project,
  isActive,
  onActivate,
}: {
  project: Project;
  isActive: boolean;
  onActivate: (id: string) => void;
}) {
  const key = String(project.id);
  return (
    <article
      onClick={() => onActivate(key)}
      className={`card-top ${cardShell} flex flex-col justify-between ${isActive ? "is-active" : ""} ${
        project.featured ? "border-emerald-400/50" : "border-slate-700/70"
      }`}
    >
      <div className="px-4 py-2.5 border-b border-slate-700/40 flex items-center justify-between text-[8px] text-slate-400">
        <span className="font-bold text-white tracking-wider text-[10px] truncate max-w-[55%]">
          {project.title.toUpperCase()}
        </span>
        <div className="flex shrink-0 items-center gap-2 font-semibold uppercase tracking-wider">
          <span className="rounded-full bg-emerald-400 px-2 py-0.5 text-[7px] font-bold text-slate-950">
            {project.category}
          </span>
          <a
            href={project.liveUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="transition-colors hover:text-white"
          >
            Live Site
          </a>
        </div>
      </div>

      <div className="grid grid-cols-12 gap-2 px-5 py-4 items-center bg-[#0a1220] flex-1">
        <div className="col-span-7 space-y-2">
          <h3 className="text-[20px] leading-[1.1] font-bold text-slate-100">{project.title}</h3>
          <p className="italic text-[10px] text-emerald-300">
            {project.technologies.join(" · ")}
          </p>
          <p className="text-[9px] leading-snug text-slate-400">{project.description}</p>
          <div className="flex items-center gap-2 pt-1.5">
            <LiveLink href={project.liveUrl} featured className="whitespace-nowrap rounded-full px-4 py-2 text-[10px] font-extrabold">
              View Live <DiagonalArrowIcon />
            </LiveLink>
            <GithubLink href={project.githubUrl} featured className="whitespace-nowrap rounded-full px-4 py-2 text-[10px] font-extrabold" />
          </div>
        </div>
        <div className="col-span-5">
          {/* eslint-disable-next-line @next/next/no-img-element -- remote/DB images, same as before */}
          <img
            src={project.image}
            alt={`${project.title} preview`}
            loading="lazy"
            className="w-full h-36 object-cover rounded-xl"
          />
        </div>
      </div>
    </article>
  );
}

function LeftFeaturedCard({
  project,
  isActive,
  onActivate,
}: {
  project: Project;
  isActive: boolean;
  onActivate: (id: string) => void;
}) {
  const key = String(project.id);
  return (
    <article
      onClick={() => onActivate(key)}
      className={`card-left ${cardShell} flex flex-col justify-between ${isActive ? "is-active" : ""} ${
        project.featured ? "border-emerald-400/50" : "border-slate-700/70"
      }`}
    >
      <div className="px-4 py-2.5 border-b border-slate-700/40 flex items-center justify-between text-[8px] text-slate-400">
        <span className="font-bold text-white tracking-wider text-[10px] truncate max-w-[55%]">
          {project.title.toUpperCase()}
        </span>
        <div className="flex shrink-0 items-center gap-2 font-semibold uppercase tracking-wider">
          <span className="rounded-full bg-emerald-400 px-2 py-0.5 text-[7px] font-bold text-slate-950">
            {project.category}
          </span>
          <span>STACK</span>
        </div>
      </div>
      <div className="grid grid-cols-12 gap-2 px-5 py-4 items-center bg-[#0a1220] flex-1">
        <div className="col-span-7 space-y-2">
          <h3 className="text-[20px] leading-[1.1] font-bold text-slate-100">{project.title}</h3>
          <p className="italic text-[10px] text-emerald-300">
            {project.technologies.slice(0, 2).join(" · ")}
          </p>
          <p className="text-[9px] leading-snug text-slate-400">{project.description}</p>
          <div className="flex items-center gap-2 pt-1.5">
            <LiveLink href={project.liveUrl} featured className="whitespace-nowrap rounded-full px-4 py-2 text-[10px] font-extrabold">
              View Live <DiagonalArrowIcon />
            </LiveLink>
            <GithubLink href={project.githubUrl} featured className="whitespace-nowrap rounded-full px-4 py-2 text-[10px] font-extrabold" />
          </div>
        </div>
        <div className="col-span-5">
          {/* eslint-disable-next-line @next/next/no-img-element -- remote/DB images, same as before */}
          <img
            src={project.image}
            alt={`${project.title} preview`}
            loading="lazy"
            className="w-full h-36 object-cover rounded-xl"
          />
        </div>
      </div>
    </article>
  );
}

function RightFeaturedCard({
  project,
  isActive,
  onActivate,
}: {
  project: Project;
  isActive: boolean;
  onActivate: (id: string) => void;
}) {
  const key = String(project.id);
  return (
    <article
      onClick={() => onActivate(key)}
      className={`card-right ${cardShell} flex flex-col justify-between ${isActive ? "is-active" : ""} ${
        project.featured ? "border-emerald-400/50" : "border-slate-700/70"
      }`}
    >
      <div className="px-4 py-2.5 border-b border-slate-700/40 flex items-center justify-between text-[8px] text-slate-400">
        <span className="font-bold text-white tracking-wider text-[10px] truncate max-w-[55%]">
          {project.title.toUpperCase()}
        </span>
        <div className="flex shrink-0 items-center gap-2 font-semibold uppercase tracking-wider">
          <span className="rounded-full bg-emerald-400 px-2 py-0.5 text-[7px] font-bold text-slate-950">
            {project.category}
          </span>
          <a
            href={project.liveUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="transition-colors hover:text-white"
          >
            Live App
          </a>
        </div>
      </div>
      <div className="grid grid-cols-12 gap-2 px-5 py-4 items-center bg-[#0a1220] flex-1">
        <div className="col-span-7 space-y-2">
          <h3 className="text-[20px] leading-[1.1] font-bold text-slate-100">{project.title}</h3>
          <p className="italic text-[10px] text-emerald-300">
            {project.technologies.slice(0, 2).join(" · ")}
          </p>
          <p className="text-[9px] leading-snug text-slate-400">{project.description}</p>
          <div className="flex items-center gap-2 pt-1.5">
            <LiveLink href={project.liveUrl} featured className="whitespace-nowrap rounded-full px-4 py-2 text-[10px] font-extrabold">
              View Live <DiagonalArrowIcon />
            </LiveLink>
            <GithubLink href={project.githubUrl} featured className="whitespace-nowrap rounded-full px-4 py-2 text-[10px] font-extrabold" />
          </div>
        </div>
        <div className="col-span-5">
          {/* eslint-disable-next-line @next/next/no-img-element -- remote/DB images, same as before */}
          <img
            src={project.image}
            alt={`${project.title} preview`}
            loading="lazy"
            className="w-full h-36 object-cover rounded-xl"
          />
        </div>
      </div>
    </article>
  );
}

/* ==========================================================================
   6. PROJECT GALLERY  (the expandable "View More Projects" slider —
      full-bleed active image, big title left, portrait thumbs right,
      prev/next + progress bar + counter below, like the reference)
   ========================================================================== */

function ProjectGallery({
  projects,
  index,
  onSelect,
  onPrev,
  onNext,
}: {
  projects: Project[];
  index: number;
  onSelect: (index: number) => void;
  onPrev: () => void;
  onNext: () => void;
}) {
  const [descExpanded, setDescExpanded] = useState(false);
  const thumbsRef = useRef<HTMLDivElement>(null);
  const thumbRefs = useRef<Array<HTMLButtonElement | null>>([]);
  useEffect(() => {
    setDescExpanded(false);
  }, [index]);
  /* Keep the active thumb inside the scrollable row (centered) */
  useEffect(() => {
    const container = thumbsRef.current;
    const el = thumbRefs.current[index];
    if (!container || !el) return;
    const left =
      el.getBoundingClientRect().left -
      container.getBoundingClientRect().left +
      container.scrollLeft -
      (container.clientWidth - el.clientWidth) / 2;
    container.scrollTo({ left: Math.max(0, left), behavior: "smooth" });
  }, [index]);

  const active = projects[index];
  if (!active) return null;
  const total = projects.length;
  const counter = String(index + 1).padStart(2, "0");
  const hasLongDesc = active.description.length > 160;

  return (
    <div className="relative isolate h-[700px] overflow-hidden rounded-[28px] border border-white/15 bg-[#07111f] shadow-2xl lg:h-[600px]">
      {/* Full-bleed background: the active project's image */}
      {/* eslint-disable-next-line @next/next/no-img-element -- remote/DB images, same as before */}
      <img
        key={active.id}
        src={active.image}
        alt=""
        aria-hidden="true"
        className="absolute inset-0 h-full w-full animate-hero-in object-cover"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-[#030710]/92 via-[#030710]/55 to-[#030710]/10" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#030710]/80 via-transparent to-[#030710]/30" />

      <div className="relative z-10 flex h-full flex-col p-6 sm:p-10">
        <div className="grid flex-1 items-end gap-6 lg:grid-cols-[1.05fr_1fr] lg:gap-10">
          {/* Left: category label, huge title, description, buttons */}
          <div key={`text-${active.id}`} className="animate-hero-in">
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-cyan-300 sm:text-sm">
              {active.category}
            </p>
            <h3 className="mt-3 line-clamp-3 text-4xl font-black uppercase leading-[0.95] tracking-tight text-white sm:text-6xl lg:text-7xl">
              {active.title}
            </h3>
            <p className="mt-4 text-sm font-medium italic text-emerald-300">
              {active.technologies.join(" · ")}
            </p>
            <p
              className={`mt-2 max-w-md text-sm leading-relaxed text-white/80 sm:text-base ${
                descExpanded ? "max-h-36 overflow-y-auto pr-2" : "line-clamp-3"
              }`}
            >
              {active.description}
            </p>
            {hasLongDesc && (
              <button
                type="button"
                onClick={() => setDescExpanded((v) => !v)}
                aria-expanded={descExpanded}
                className="mt-2 cursor-pointer text-xs font-bold uppercase tracking-wider text-cyan-300 transition-colors hover:text-white"
              >
                {descExpanded ? "Read less" : "Read more"}
              </button>
            )}
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <LiveLink
                href={active.liveUrl}
                featured
                className="rounded-full px-5 py-2.5 text-xs font-extrabold"
              >
                View Live <DiagonalArrowIcon />
              </LiveLink>
              <GithubLink
                href={active.githubUrl}
                featured
                className="rounded-full px-5 py-2.5 text-xs font-extrabold"
              />
            </div>
          </div>

          {/* Right: portrait thumbnail cards (click to switch) */}
          <div
            ref={thumbsRef}
            className="flex gap-4 overflow-x-auto px-1 py-2 lg:[justify-content:safe_flex-end]"
          >
            {projects.map((project, i) => (
              <button
                key={project.id}
                ref={(el) => {
                  thumbRefs.current[i] = el;
                }}
                type="button"
                onClick={() => onSelect(i)}
                aria-label={`Show ${project.title}`}
                aria-current={i === index}
                className={`group relative h-52 w-36 shrink-0 cursor-pointer overflow-hidden rounded-2xl text-left shadow-xl transition-all duration-300 sm:h-64 sm:w-44 ${
                  i === index
                    ? "ring-2 ring-white ring-offset-2 ring-offset-[#030710]/40"
                    : "opacity-75 hover:opacity-100"
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- remote/DB images, same as before */}
                <img
                  src={project.image}
                  alt={`${project.title} preview`}
                  loading="lazy"
                  className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-4">
                  <p className="text-[10px] font-medium uppercase tracking-wider text-white/80">
                    {project.category}
                  </p>
                  <p className="mt-1 line-clamp-2 text-base font-extrabold uppercase leading-tight text-white sm:text-lg">
                    {project.title}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Bottom controls: prev/next, progress bar, counter */}
        <div className="mt-6 flex items-center gap-4 sm:gap-6 lg:mt-10">
          <button
            type="button"
            onClick={onPrev}
            aria-label="Previous project"
            className="grid h-11 w-11 shrink-0 cursor-pointer place-items-center rounded-full border border-white/40 text-white backdrop-blur-sm transition-colors hover:bg-white/15"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4" aria-hidden="true">
              <path d="m14 6-6 6 6 6" />
            </svg>
          </button>
          <button
            type="button"
            onClick={onNext}
            aria-label="Next project"
            className="grid h-11 w-11 shrink-0 cursor-pointer place-items-center rounded-full border border-white/40 text-white backdrop-blur-sm transition-colors hover:bg-white/15"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4" aria-hidden="true">
              <path d="m10 6 6 6-6 6" />
            </svg>
          </button>

          <div className="h-0.5 flex-1 overflow-hidden rounded-full bg-white/30">
            <div
              className="h-full rounded-full bg-sky-400 transition-all duration-500"
              style={{ width: `${((index + 1) / total) * 100}%` }}
            />
          </div>

          <p className="shrink-0 text-xl font-black tabular-nums text-white sm:text-2xl">
            {counter}
            <span className="ml-1 text-xs font-semibold text-white/60">
              / {String(total).padStart(2, "0")}
            </span>
          </p>
        </div>
      </div>
    </div>
  );
}

/* ==========================================================================
   7. PROJECTS SECTION  (dark showcase canvas + fanned featured cards)
   ========================================================================== */

export default function Projects({ initialProjects }: { initialProjects?: Project[] | null }) {
  const [activeFilter, setActiveFilter] = useState<Category>("All");
  const [activeProject, setActiveProject] = useState<string | null>(null);
  const [showMore, setShowMore] = useState(false);
  const [galleryIndex, setGalleryIndex] = useState(0);
  const { ref, visible } = useInView<HTMLElement>();

  /* Projects arrive server-side from MongoDB (cached, managed at /admin) —
     no client fetch, so no loading flash. Fallback list only if DB empty. */
  const projectList: Project[] = initialProjects && initialProjects.length ? initialProjects : fallbackProjects;

  const filteredProjects = projectList.filter(
    (project) => activeFilter === "All" || project.category === activeFilter
  );

  const featuredProjects = filteredProjects.slice(0, FEATURED_COUNT);
  const archiveProjects = filteredProjects.slice(FEATURED_COUNT);
  const [topProject, leftProject, rightProject] = featuredProjects;

  /* Clicking a fanned card straightens/lifts it; clicking again resets it */
  function toggleActive(id: string) {
    setActiveProject((previous) => (previous === id ? null : id));
  }

  function changeFilter(filter: Category) {
    setActiveFilter(filter);
    setShowMore(false);
    setActiveProject(null);
    setGalleryIndex(0);
  }

  /* Gallery slider (clamped in case the filtered list shrinks) */
  const gallerySafeIndex = archiveProjects.length
    ? Math.min(galleryIndex, archiveProjects.length - 1)
    : 0;
  function galleryPrev() {
    if (!archiveProjects.length) return;
    setGalleryIndex((i) => (i - 1 + archiveProjects.length) % archiveProjects.length);
  }
  function galleryNext() {
    if (!archiveProjects.length) return;
    setGalleryIndex((i) => (i + 1) % archiveProjects.length);
  }

  return (
    <section
      id="projects"
      ref={ref}
      className="relative isolate overflow-hidden bg-[#030710] px-4 py-16 text-white sm:px-8 sm:py-20 lg:px-[3.8%] lg:py-24"
    >
      {/* Background effects (same as the other sections) */}
      <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_72%_45%,rgba(0,94,83,0.18),transparent_42%),linear-gradient(120deg,#030710,#041019_60%,#03151b)]" />
      <div className="pointer-events-none absolute inset-0 -z-10 opacity-35 [background-image:radial-gradient(circle,#d8f2ff_1px,transparent_1.5px)] [background-position:15px_25px] [background-size:181px_163px]" />
      <div className="pointer-events-none absolute -left-24 top-1/4 -z-10 h-72 w-72 rounded-full bg-cyan-500/10 blur-[110px]" />
      <div className="pointer-events-none absolute -right-24 bottom-1/4 -z-10 h-80 w-80 rounded-full bg-emerald-500/10 blur-[120px]" />

      {/* ---------- Showcase canvas ---------- */}
      <div
        className={`showcase-canvas relative mx-auto w-full max-w-[1400px] overflow-hidden rounded-3xl border border-emerald-400/15 px-6 pt-10 pb-10 sm:px-10 sm:pt-12 sm:pb-12 select-none transition-all duration-700 ${
          visible ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0"
        }`}
      >
        <div className="subtle-grid pointer-events-none absolute inset-0" />

        {/* Decorative sweeping emerald ribbon (top-left) */}
        <svg
          className="pointer-events-none absolute -top-6 -left-10 w-64 h-64 sm:w-80 sm:h-80 opacity-50"
          viewBox="0 0 320 320"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M-20 42 C 65 20, 125 65, 95 112 C 65 158, -5 135, 22 88 C 48 42, 132 105, 118 225"
            stroke="#2dd4bf"
            strokeWidth="26"
            strokeLinecap="round"
          />
        </svg>

        {/* Header lockup */}
        <header className="relative z-10 mx-auto max-w-2xl text-center">
          <p className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#0d1626]/90 border border-emerald-400/20 px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.2em] text-emerald-400 shadow-sm mb-3">
            PORTFOLIO
          </p>
          <h2 className="text-3xl sm:text-[42px] font-extrabold tracking-tight leading-tight text-white">
            Featured Projects
          </h2>
          <p className="mt-2.5 text-sm sm:text-base font-medium text-slate-400 max-w-xl mx-auto text-pretty">
            A selection of full-stack and frontend work, built with clean architecture and a focus on real-world use.
          </p>

          {/* Filter tabs (counts are computed from the live project list) */}
          <div
            className="mt-5 inline-flex flex-wrap items-center justify-center gap-1 rounded-2xl bg-[#0d1626]/90 p-1.5 shadow-[0_0_30px_rgba(0,214,200,0.05)] border border-slate-700/50"
            role="group"
            aria-label="Filter projects by category"
          >
            {filters.map((filter) => {
              const count =
                filter === "All"
                  ? projectList.length
                  : projectList.filter((p) => p.category === filter).length;
              const isActive = activeFilter === filter;
              return (
                <button
                  key={filter}
                  type="button"
                  onClick={() => changeFilter(filter)}
                  aria-pressed={isActive}
                  className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-1.5 text-xs font-bold transition-all duration-300 cursor-pointer ${
                    isActive
                      ? "bg-gradient-to-r from-emerald-400 to-cyan-400 text-slate-950 shadow-[0_0_20px_rgba(0,214,180,0.35)]"
                      : "text-slate-400 hover:bg-slate-800 hover:text-white"
                  }`}
                >
                  <span>{filter}</span>
                  <span
                    className={`rounded-md px-1.5 py-0.5 text-[11px] tabular-nums ${
                      isActive ? "bg-slate-950/20 text-slate-950" : "bg-slate-800 text-slate-400"
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </header>

        {/* Main 3-card fanned showcase with studio backdrop */}
        {featuredProjects.length ? (
          <div className="relative z-10 mx-auto mt-8 max-w-[900px] md:pb-4">
            {topProject && (
              <div className="relative z-20 mx-auto w-full max-w-[480px]">
                <TopFeaturedCard
                  project={topProject}
                  isActive={activeProject === String(topProject.id)}
                  onActivate={toggleActive}
                />
              </div>
            )}

            {(leftProject || rightProject) && (
              <div className="relative z-30 mt-4 grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-12 items-stretch">
                {leftProject && (
                  <LeftFeaturedCard
                    project={leftProject}
                    isActive={activeProject === String(leftProject.id)}
                    onActivate={toggleActive}
                  />
                )}
                {rightProject && (
                  <RightFeaturedCard
                    project={rightProject}
                    isActive={activeProject === String(rightProject.id)}
                    onActivate={toggleActive}
                  />
                )}
              </div>
            )}

            {/* Aesthetic studio backdrop */}
            <div
              className="pointer-events-none hidden md:flex items-center justify-center absolute inset-x-0 top-10 bottom-0 z-10"
              aria-hidden="true"
            >
              <div className="absolute w-[640px] h-[360px] rounded-full bg-gradient-to-tr from-emerald-400/20 via-cyan-300/15 to-teal-300/15 blur-3xl" />
              <div className="absolute w-[560px] h-[560px] rounded-full border border-dashed border-emerald-300/25" />
              <div className="absolute w-[400px] h-[400px] rounded-full border border-cyan-200/15 bg-white/[0.03] backdrop-blur-[2px]" />
              <div className="absolute w-[740px] h-[340px] rounded-[40px] border border-white/10 bg-white/[0.04] backdrop-blur-md shadow-[0_24px_80px_-24px_rgba(0,214,200,0.18)]" />
            </div>
          </div>
        ) : (
          <p className="relative z-10 mx-auto mt-10 max-w-md text-center text-sm text-slate-400">
            No projects in this category yet.
          </p>
        )}

        {/* View more / hide more */}
        {archiveProjects.length > 0 && (
          <>
            <div className="relative z-20 mt-7 flex justify-center">
              <button
                type="button"
                onClick={() => {
                  setGalleryIndex(0);
                  setShowMore((prev) => !prev);
                }}
                aria-expanded={showMore}
                className="group relative cursor-pointer rounded-full bg-gradient-to-r from-emerald-400/60 via-cyan-400/60 to-emerald-400/60 p-px transition-all duration-300 hover:shadow-[0_0_30px_rgba(0,214,200,0.3)]"
              >
                <span className="inline-flex items-center gap-3 rounded-full bg-[#0b1322] px-6 py-3 text-xs font-bold text-slate-100 transition-colors duration-300 group-hover:bg-[#0f1d2e] group-hover:text-emerald-300">
                  {showMore ? "Hide More Projects" : `View More Projects (${archiveProjects.length})`}
                  <svg
                    className={`w-4 h-4 transition-transform duration-200 ${showMore ? "rotate-180" : ""}`}
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    aria-hidden="true"
                  >
                    <path d="m6 9 6 6 6-6" />
                  </svg>
                </span>
              </button>
            </div>

            {showMore && (
              <div key={activeFilter} className="relative z-20 mx-auto mt-8 w-full max-w-[1200px]">
                <ProjectGallery
                  projects={archiveProjects}
                  index={gallerySafeIndex}
                  onSelect={setGalleryIndex}
                  onPrev={galleryPrev}
                  onNext={galleryNext}
                />
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
