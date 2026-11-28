"use client";

import {
  ArrowUpRight,
  Code2,
  ExternalLink,
  FolderKanban,
  Layers3,
  LogOut,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { deleteProjectAction } from "./actions";
import ProjectForm from "./project-form";
import ResumeManager from "./resume-manager";
import type { ResumeDTO } from "@/lib/resume";
import type { ProjectDTO } from "@/lib/projects/types";

type ProjectManagerProps = {
  adminName: string;
  adminEmail: string;
  initialResume: ResumeDTO | null;
  initialProjects: ProjectDTO[];
  loadError: string | null;
};

type Notice = {
  tone: "success" | "error";
  message: string;
};

function StatCard({
  label,
  value,
  detail,
  icon: Icon,
  accent,
}: {
  label: string;
  value: number;
  detail: string;
  icon: typeof FolderKanban;
  accent: string;
}) {
  return (
    <article className="rounded-2xl border border-white/[0.07] bg-[#0a1420] p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm text-slate-400">{label}</p>
          <p className="mt-3 text-3xl font-semibold tracking-tight text-white">
            {value}
          </p>
          <p className="mt-1 text-xs text-slate-500">{detail}</p>
        </div>
        <span className={`rounded-xl p-2.5 ${accent}`}>
          <Icon aria-hidden="true" className="size-5" />
        </span>
      </div>
    </article>
  );
}

function sortProjects(projects: ProjectDTO[]): ProjectDTO[] {
  return [...projects].sort(
    (first, second) =>
      first.sortOrder - second.sortOrder ||
      second.updatedAt.localeCompare(first.updatedAt),
  );
}

function formatUpdatedDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "recently";

  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeZone: "UTC",
  }).format(date);
}

function SignOutButton() {
  const router = useRouter();
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [hasError, setHasError] = useState(false);

  async function signOut() {
    setIsSigningOut(true);
    setHasError(false);

    try {
      const response = await fetch("/api/auth/sign-out", {
        method: "POST",
        credentials: "same-origin",
        cache: "no-store",
      });

      if (!response.ok) {
        setHasError(true);
        return;
      }

      router.replace("/admin/login");
    } catch {
      setHasError(true);
    } finally {
      setIsSigningOut(false);
    }
  }

  return (
    <div className="flex flex-col items-end">
      <button
        className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-3.5 py-2.5 text-sm font-medium text-slate-300 transition hover:border-rose-300/30 hover:text-rose-200 disabled:cursor-wait disabled:opacity-60"
        disabled={isSigningOut}
        onClick={signOut}
        type="button"
      >
        <LogOut aria-hidden="true" className="size-4" />
        {isSigningOut ? "Signing out…" : "Sign out"}
      </button>
      {hasError ? (
        <span aria-live="polite" className="mt-1 text-xs text-rose-300" role="alert">
          Sign out failed. Try again.
        </span>
      ) : null}
    </div>
  );
}

export default function ProjectManager({
  adminName,
  adminEmail,
  initialResume,
  initialProjects,
  loadError,
}: ProjectManagerProps) {
  const [projects, setProjects] = useState(() => sortProjects(initialProjects));
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<ProjectDTO | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ProjectDTO | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);

  const openCreateForm = () => {
    setEditingProject(null);
    setNotice(null);
    setIsFormOpen(true);
  };

  const openEditForm = (project: ProjectDTO) => {
    setEditingProject(project);
    setNotice(null);
    setIsFormOpen(true);
  };

  const closeForm = () => {
    setIsFormOpen(false);
    setEditingProject(null);
  };

  const handleSaved = useCallback(
    (savedProject: ProjectDTO, message: string) => {
      setProjects((current) => {
        const withoutOldVersion = current.filter(
          (project) => project.id !== savedProject.id,
        );
        return sortProjects([...withoutOldVersion, savedProject]);
      });
      setNotice({ tone: "success", message });
      setIsFormOpen(false);
      setEditingProject(null);
    },
    [],
  );

  const confirmDelete = async () => {
    if (!deleteTarget || pendingDeleteId) return;

    const target = deleteTarget;
    setPendingDeleteId(target.id);

    try {
      const result = await deleteProjectAction(target.id);
      if (result.success) {
        setProjects((current) =>
          current.filter((project) => project.id !== target.id),
        );
        setDeleteTarget(null);
        setNotice({ tone: "success", message: result.message });
      } else {
        setNotice({ tone: "error", message: result.message });
      }
    } catch {
      setNotice({
        tone: "error",
        message: "The project could not be deleted. Please try again.",
      });
    } finally {
      setPendingDeleteId(null);
    }
  };

  const featuredCount = projects.filter((project) => project.featured).length;
  const fullStackCount = projects.filter(
    (project) => project.category === "Full-Stack",
  ).length;
  const frontendCount = projects.filter(
    (project) => project.category === "Frontend",
  ).length;

  return (
    <div className="min-h-screen bg-[#050b12] text-slate-100">
      <header className="border-b border-white/[0.07] bg-[#070e17]/90">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <div className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-xl bg-emerald-400/10 text-emerald-300">
              <Layers3 aria-hidden="true" className="size-5" />
            </span>
            <div>
              <p className="font-semibold tracking-tight text-white">
                Portfolio Studio
              </p>
              <p className="text-xs text-slate-500">Admin workspace</p>
            </div>
          </div>
          <div className="flex items-center justify-between gap-3 sm:justify-end">
            <div className="text-left sm:text-right">
              <p className="text-sm font-medium text-slate-200">{adminName}</p>
              <p className="text-xs text-slate-500">{adminEmail}</p>
            </div>
            <SignOutButton />
            <Link
              className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-3.5 py-2.5 text-sm font-medium text-slate-300 transition hover:border-emerald-400/30 hover:text-emerald-200"
              href="/"
            >
              View site
              <ArrowUpRight aria-hidden="true" className="size-4" />
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-5 py-8 sm:px-8 sm:py-10">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-emerald-400">
              Workspace overview
            </p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Projects
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-slate-400">
              Create and organize the work that will appear in your portfolio.
            </p>
          </div>
          <button
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-emerald-400 px-4 py-2.5 text-sm font-bold text-slate-950 shadow-lg shadow-emerald-950/20 transition hover:bg-emerald-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#050b12]"
            onClick={openCreateForm}
            type="button"
          >
            <Plus aria-hidden="true" className="size-4" />
            Add project
          </button>
        </div>

        {notice ? (
          <div
            aria-live="polite"
            className={`mt-6 rounded-xl border px-4 py-3 text-sm ${
              notice.tone === "success"
                ? "border-emerald-400/20 bg-emerald-400/[0.07] text-emerald-200"
                : "border-rose-400/20 bg-rose-400/[0.07] text-rose-200"
            }`}
            role={notice.tone === "error" ? "alert" : "status"}
          >
            {notice.message}
          </div>
        ) : null}

        {loadError ? (
          <div
            className="mt-7 flex flex-col gap-3 rounded-2xl border border-amber-300/20 bg-amber-300/[0.06] p-5 sm:flex-row sm:items-center sm:justify-between"
            role="alert"
          >
            <div>
              <p className="font-medium text-amber-100">
                Dashboard data is unavailable
              </p>
              <p className="mt-1 text-sm text-amber-100/70">{loadError}</p>
            </div>
            <button
              className="shrink-0 rounded-lg border border-amber-200/20 px-3 py-2 text-sm font-medium text-amber-100 transition hover:bg-amber-200/10"
              onClick={() => window.location.reload()}
              type="button"
            >
              Try again
            </button>
          </div>
        ) : null}

        <ResumeManager initialResume={initialResume} />

        <section
          aria-label="Project statistics"
          className="mt-7 grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4"
        >
          <StatCard
            accent="bg-cyan-400/10 text-cyan-300"
            detail="In your collection"
            icon={FolderKanban}
            label="Total projects"
            value={projects.length}
          />
          <StatCard
            accent="bg-amber-300/10 text-amber-200"
            detail="Marked for emphasis"
            icon={Sparkles}
            label="Featured"
            value={featuredCount}
          />
          <StatCard
            accent="bg-violet-400/10 text-violet-300"
            detail="Full-Stack"
            icon={Code2}
            label="Full-Stack"
            value={fullStackCount}
          />
          <StatCard
            accent="bg-emerald-400/10 text-emerald-300"
            detail="Frontend"
            icon={Layers3}
            label="Frontend"
            value={frontendCount}
          />
        </section>

        <section className="mt-10">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-white">
                Project library
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Sorted by display order.
              </p>
            </div>
            <span className="rounded-full border border-white/[0.08] px-3 py-1 text-xs text-slate-400">
              {projects.length} {projects.length === 1 ? "project" : "projects"}
            </span>
          </div>

          {!loadError && projects.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/10 bg-white/[0.02] px-5 py-14 text-center">
              <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-white/5 text-slate-400">
                <FolderKanban aria-hidden="true" className="size-5" />
              </span>
              <h3 className="mt-4 font-semibold text-white">
                Your project library is empty
              </h3>
              <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-400">
                Add a project to begin organizing your portfolio work.
              </p>
              <button
                className="mt-5 inline-flex items-center gap-2 rounded-xl border border-emerald-400/20 px-4 py-2.5 text-sm font-semibold text-emerald-300 transition hover:bg-emerald-400/10"
                onClick={openCreateForm}
                type="button"
              >
                <Plus aria-hidden="true" className="size-4" />
                Add your first project
              </button>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {projects.map((project) => (
                <article
                  className="group flex min-w-0 flex-col rounded-2xl border border-white/[0.07] bg-[#0a1420] p-5 transition hover:border-emerald-300/20 hover:bg-[#0c1825]"
                  key={project.id}
                >
                  <div className="flex items-start justify-between gap-3">
                    <span
                      className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                        project.category === "Full-Stack"
                          ? "bg-violet-300/10 text-violet-200"
                          : "bg-cyan-300/10 text-cyan-200"
                      }`}
                    >
                      {project.category}
                    </span>
                    <div className="flex items-center gap-2">
                      {project.featured ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-300/10 px-2.5 py-1 text-[11px] font-semibold text-amber-200">
                          <Sparkles aria-hidden="true" className="size-3" />
                          Featured
                        </span>
                      ) : null}
                      <span className="rounded-full border border-white/[0.08] px-2.5 py-1 text-[11px] text-slate-500">
                        Order {project.sortOrder}
                      </span>
                    </div>
                  </div>

                  <h3 className="mt-4 line-clamp-1 text-lg font-semibold text-white">
                    {project.title}
                  </h3>
                  <p className="mt-2 line-clamp-3 min-h-[4.5rem] text-sm leading-6 text-slate-400">
                    {project.description}
                  </p>

                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {project.technologies.map((technology) => (
                      <span
                        className="rounded-md border border-white/[0.07] bg-white/[0.025] px-2 py-1 text-[11px] text-slate-400"
                        key={technology}
                      >
                        {technology}
                      </span>
                    ))}
                  </div>

                  <div className="mt-4 flex min-w-0 items-center gap-2 text-xs text-slate-500">
                    <span className="size-1.5 shrink-0 rounded-full bg-emerald-400/70" />
                    <span className="truncate" title={project.imageUrl}>
                      {project.imageUrl}
                    </span>
                  </div>

                  <footer className="mt-auto flex items-center justify-between gap-3 border-t border-white/[0.07] pt-4">
                    <div className="flex items-center gap-3">
                      {project.liveUrl ? (
                        <a
                          aria-label={`Open ${project.title} live site`}
                          className="text-slate-500 transition hover:text-emerald-300"
                          href={project.liveUrl}
                          rel="noreferrer"
                          target="_blank"
                          title="Live site"
                        >
                          <ExternalLink aria-hidden="true" className="size-4" />
                        </a>
                      ) : null}
                      {project.githubUrl ? (
                        <a
                          aria-label={`Open ${project.title} GitHub repository`}
                          className="text-slate-500 transition hover:text-emerald-300"
                          href={project.githubUrl}
                          rel="noreferrer"
                          target="_blank"
                          title="GitHub"
                        >
                          <Code2 aria-hidden="true" className="size-4" />
                        </a>
                      ) : null}
                      <span className="text-xs text-slate-600">
                        Updated {formatUpdatedDate(project.updatedAt)}
                      </span>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        aria-label={`Edit ${project.title}`}
                        className="rounded-lg p-2 text-slate-500 transition hover:bg-white/5 hover:text-slate-100"
                        onClick={() => openEditForm(project)}
                        type="button"
                      >
                        <Pencil aria-hidden="true" className="size-4" />
                      </button>
                      <button
                        aria-label={`Delete ${project.title}`}
                        className="rounded-lg p-2 text-slate-500 transition hover:bg-rose-400/10 hover:text-rose-300"
                        onClick={() => setDeleteTarget(project)}
                        type="button"
                      >
                        <Trash2 aria-hidden="true" className="size-4" />
                      </button>
                    </div>
                  </footer>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>

      {isFormOpen ? (
        <ProjectForm
          key={editingProject?.id ?? "new-project"}
          onCancel={closeForm}
          onSaved={handleSaved}
          project={editingProject}
        />
      ) : null}

      {deleteTarget ? (
        <div className="fixed inset-0 z-[110] grid place-items-center bg-black/75 p-5 backdrop-blur-sm">
          <section
            aria-labelledby="delete-project-title"
            aria-modal="true"
            className="w-full max-w-md rounded-2xl border border-rose-300/15 bg-[#0b1521] p-6 shadow-2xl shadow-black/50"
            role="alertdialog"
          >
            <div className="grid size-11 place-items-center rounded-xl bg-rose-400/10 text-rose-300">
              <Trash2 aria-hidden="true" className="size-5" />
            </div>
            <h2
              className="mt-4 text-lg font-semibold text-white"
              id="delete-project-title"
            >
              Delete this project?
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-400">
              <span className="font-medium text-slate-200">
                {deleteTarget.title}
              </span>{" "}
              will be permanently removed. This action cannot be undone.
            </p>
            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                className="rounded-xl border border-white/10 px-4 py-2.5 text-sm font-medium text-slate-300 transition hover:bg-white/5 disabled:opacity-50"
                disabled={pendingDeleteId !== null}
                onClick={() => setDeleteTarget(null)}
                type="button"
              >
                Cancel
              </button>
              <button
                className="rounded-xl bg-rose-400 px-4 py-2.5 text-sm font-bold text-rose-950 transition hover:bg-rose-300 disabled:cursor-wait disabled:opacity-60"
                disabled={pendingDeleteId !== null}
                onClick={confirmDelete}
                type="button"
              >
                {pendingDeleteId === deleteTarget.id
                  ? "Deleting…"
                  : "Delete project"}
              </button>
            </div>
          </section>
        </div>
      ) : null}
    </div>
  );
}
