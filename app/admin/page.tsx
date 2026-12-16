"use client";

import { useCallback, useEffect, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import Link from "next/link";
import { signIn, signOut, useSession } from "@/lib/auth-client";
import type { ProjectDoc } from "@/lib/projects";

/* ==========================================================================
   ADMIN DASHBOARD — /admin
   Better Auth sign-in (existing admin account in MongoDB, ADMIN_EMAIL),
   then project CRUD + resume upload backed by MongoDB / Cloudinary (.env).
   ========================================================================== */

type Me = { signedIn: boolean; admin: boolean; email?: string | null; name?: string };

const emptyForm = {
  title: "",
  description: "",
  category: "Full-Stack",
  technologies: "",
  imageUrl: "",
  imagePublicId: "",
  liveUrl: "",
  githubUrl: "",
  featured: false,
  sortOrder: 0,
};

const inputCls =
  "w-full rounded-xl border border-slate-700/60 bg-slate-950/70 px-4 py-3 text-sm text-white placeholder:text-slate-600 transition focus:border-emerald-400 focus:outline-none focus:ring-4 focus:ring-emerald-400/10";

/* Pure data fetch for the dashboard (no setState — callers apply results). */
async function fetchDashboardData(): Promise<{ projects: ProjectDoc[]; resumeUrl: string | null }> {
  const [projRes, settingsRes] = await Promise.all([
    fetch("/api/projects", { cache: "no-store" }),
    fetch("/api/settings", { cache: "no-store" }),
  ]);
  const projData = await projRes.json();
  if (!projRes.ok) throw new Error(projData.error || "Failed to load projects");
  const settings = await settingsRes.json().catch(() => ({}));
  return {
    projects: Array.isArray(projData) ? projData : [],
    resumeUrl: settings.resumeUrl || null,
  };
}

export default function AdminPage() {
  const { data: session, isPending } = useSession();
  const [me, setMe] = useState<Me | null>(null);
  const [meError, setMeError] = useState("");

  const refreshMe = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/me", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not check session");
      setMe(data);
      setMeError("");
    } catch (err) {
      setMe({ signedIn: false, admin: false, email: null });
      setMeError(err instanceof Error ? err.message : "Session check failed");
    }
  }, []);

  /* Session/admin re-check whenever the auth session changes (login/logout).
     Fetch + setState live in promise callbacks inside the effect. */
  useEffect(() => {
    if (isPending) return;
    let cancelled = false;
    fetch("/api/admin/me", { cache: "no-store" })
      .then((res) => res.json().then((data) => (res.ok ? data : Promise.reject(new Error(data.error || "Could not check session")))))
      .then((data: Me) => {
        if (cancelled) return;
        setMe(data);
        setMeError("");
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setMe({ signedIn: false, admin: false, email: null });
        setMeError(err instanceof Error ? err.message : "Session check failed");
      });
    return () => { cancelled = true; };
  }, [isPending, session]);

  if (isPending || (session && me === null)) {
    return (
      <Shell>
        <p className="text-center text-slate-400">Loading admin…</p>
      </Shell>
    );
  }

  if (!session) {
    return (
      <Shell>
        <LoginForm error={meError} onDone={refreshMe} />
      </Shell>
    );
  }

  if (me && !me.admin) {
    return (
      <Shell>
        <div className="mx-auto max-w-md rounded-3xl border border-red-400/30 bg-[#0a1220] p-8 text-center">
          <h1 className="text-xl font-bold text-white">Access denied</h1>
          <p className="mt-3 text-sm leading-6 text-slate-400">
            <span className="text-slate-200">{session.user.email}</span> is signed in,
            but this account is not the admin (ADMIN_EMAIL / role&nbsp;=&nbsp;admin).
          </p>
          <button
            type="button"
            onClick={async () => { await signOut(); refreshMe(); }}
            className="mt-6 rounded-full bg-gradient-to-r from-emerald-400 to-cyan-400 px-6 py-3 text-sm font-bold text-slate-950 transition hover:-translate-y-0.5"
          >
            Sign out
          </button>
        </div>
      </Shell>
    );
  }

  return (
    <Shell wide>
      <Dashboard email={session.user.email} name={session.user.name} onSignOut={refreshMe} />
    </Shell>
  );
}

function Shell({ children, wide = false }: { children: React.ReactNode; wide?: boolean }) {
  return (
    <main className="relative isolate min-h-screen overflow-x-clip bg-[#030710] px-4 py-10 text-white sm:px-8">
      <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_78%_20%,rgba(0,91,83,0.22),transparent_40%),linear-gradient(115deg,#030610,#030b14_58%,#03151c)]" />
      <div className={`relative mx-auto w-full ${wide ? "max-w-6xl" : "max-w-lg pt-16"}`}>{children}</div>
    </main>
  );
}

/* ------------------------------- Login ---------------------------------- */

function LoginForm({ error, onDone }: { error: string; onDone: () => void }) {
  const [email, setEmail] = useState("rajumcsk@gmail.com");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState(error);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setFormError("");
    const { error } = await signIn.email({ email, password });
    setBusy(false);
    if (error) {
      setFormError(error.message || "Sign-in failed. Check your email and password.");
      return;
    }
    onDone();
  }

  return (
    <div className="rounded-3xl border border-emerald-400/20 bg-[#0a1220]/90 p-8 shadow-2xl">
      <p className="font-mono text-xs font-bold tracking-[0.3em] text-emerald-400">ADMIN</p>
      <h1 className="mt-2 text-3xl font-extrabold tracking-tight">
        Admin <span className="bg-gradient-to-r from-emerald-400 to-cyan-400 bg-clip-text text-transparent">Dashboard</span>
      </h1>
      <p className="mt-3 text-sm leading-6 text-slate-400">
        Sign in with the admin account created for this portfolio
        (the <span className="text-slate-200">ADMIN_EMAIL</span> in your .env).
      </p>

      <form onSubmit={onSubmit} className="mt-6 space-y-4">
        <div>
          <label htmlFor="admin-email" className="mb-2 block text-sm font-medium text-slate-300">Email</label>
          <input id="admin-email" type="email" required autoComplete="username" value={email}
            onChange={(e) => setEmail(e.target.value)} className={inputCls} placeholder="rajumcsk@gmail.com" />
        </div>
        <div>
          <label htmlFor="admin-password" className="mb-2 block text-sm font-medium text-slate-300">Password</label>
          <input id="admin-password" type="password" required autoComplete="current-password" value={password}
            onChange={(e) => setPassword(e.target.value)} className={inputCls} placeholder="Your admin password" />
        </div>

        {(formError || error) && (
          <p className="rounded-xl border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm text-red-300">
            {formError || error}
            <span className="mt-1 block text-xs text-red-300/70">
              If this says &quot;database&quot; / connection error, make sure MONGODB_URI &amp; BETTER_AUTH_SECRET are set in Vercel Env Vars.
            </span>
          </p>
        )}

        <button type="submit" disabled={busy}
          className="w-full rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-400 py-3.5 font-bold text-slate-950 transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-70">
          {busy ? "Signing in…" : "Sign in to Dashboard"}
        </button>
      </form>

      <Link href="/" className="mt-6 block text-center text-sm text-slate-400 transition hover:text-emerald-300">
        ← Back to portfolio
      </Link>
    </div>
  );
}

/* ----------------------------- Dashboard -------------------------------- */

function Dashboard({ email, name, onSignOut }: { email: string; name?: string; onSignOut: () => void }) {
  const [projects, setProjects] = useState<ProjectDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [resumeUrl, setResumeUrl] = useState<string | null>(null);
  const [uploadingResume, setUploadingResume] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await fetchDashboardData();
      setProjects(data.projects);
      setResumeUrl(data.resumeUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load data");
    } finally {
      setLoading(false);
    }
  }, []);

  /* Initial load: fetch + setState only inside promise callbacks. */
  useEffect(() => {
    let cancelled = false;
    fetchDashboardData()
      .then((data) => {
        if (cancelled) return;
        setProjects(data.projects);
        setResumeUrl(data.resumeUrl);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "Failed to load data");
        setLoading(false);
      });
    return () => { cancelled = true; };
  }, []);

  function startEdit(p: ProjectDoc) {
    setEditingId(String(p._id));
    setForm({
      title: p.title || "",
      description: p.description || "",
      category: p.category || "Full-Stack",
      technologies: (p.technologies || []).join(", "),
      imageUrl: p.imageUrl || "",
      imagePublicId: p.imagePublicId || "",
      liveUrl: p.liveUrl || "",
      githubUrl: p.githubUrl || "",
      featured: !!p.featured,
      sortOrder: p.sortOrder ?? 0,
    });
    setNotice("");
    setError("");
    document.getElementById("project-form")?.scrollIntoView({ behavior: "smooth" });
  }

  function resetForm() {
    setEditingId(null);
    setForm(emptyForm);
  }

  async function uploadFile(kind: "image" | "resume", file: File): Promise<{ url: string; publicId: string }> {
    const body = new FormData();
    body.append("file", file);
    const res = await fetch(`/api/admin/upload?kind=${kind}`, { method: "POST", body });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Upload failed");
    return data;
  }

  async function onImageFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploadingImage(true);
    setError("");
    try {
      const { url, publicId } = await uploadFile("image", file);
      setForm((f) => ({ ...f, imageUrl: url, imagePublicId: publicId }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Image upload failed");
    } finally {
      setUploadingImage(false);
    }
  }

  async function onResumeFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploadingResume(true);
    setError("");
    setNotice("");
    try {
      const { url } = await uploadFile("resume", file);
      setResumeUrl(url);
      setNotice("Resume updated — the Resume button on the homepage now points to the new PDF.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Resume upload failed");
    } finally {
      setUploadingResume(false);
    }
  }

  async function onSave(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    const payload = {
      ...form,
      technologies: form.technologies.split(",").map((t) => t.trim()).filter(Boolean),
      sortOrder: Number(form.sortOrder) || 0,
    };
    try {
      const res = editingId
        ? await fetch(`/api/projects/${editingId}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) })
        : await fetch("/api/projects", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Save failed");
      setNotice(editingId ? "Project updated — homepage refreshed." : "Project created — it now appears on the homepage.");
      resetForm();
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  async function onDelete(p: ProjectDoc) {
    if (!window.confirm(`Delete "${p.title}"? This cannot be undone.`)) return;
    setError("");
    try {
      const res = await fetch(`/api/projects/${p._id}`, { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Delete failed");
      if (editingId === String(p._id)) resetForm();
      setNotice(`Deleted "${p.title}".`);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed");
    }
  }

  return (
    <div>
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-emerald-400/20 bg-[#0a1220]/90 px-6 py-5">
        <div>
          <p className="font-mono text-xs font-bold tracking-[0.3em] text-emerald-400">ADMIN DASHBOARD</p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight">
            Welcome{name ? `, ${name}` : ""} <span className="text-emerald-400">.</span>
          </h1>
          <p className="text-sm text-slate-400">{email}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/" target="_blank"
            className="rounded-full border border-cyan-400/30 bg-cyan-400/10 px-5 py-2.5 text-sm font-semibold text-cyan-200 transition hover:bg-cyan-400/20">
            View Website ↗
          </Link>
          <button type="button"
            onClick={async () => { await signOut(); onSignOut(); }}
            className="rounded-full border border-red-400/30 bg-red-400/10 px-5 py-2.5 text-sm font-semibold text-red-200 transition hover:bg-red-400/20">
            Sign out
          </button>
        </div>
      </div>

      {error && <p className="mt-4 rounded-xl border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm text-red-300">{error}</p>}
      {notice && <p className="mt-4 rounded-xl border border-emerald-400/30 bg-emerald-400/10 px-4 py-3 text-sm text-emerald-300">{notice}</p>}

      {/* Stats */}
      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-700/50 bg-[#0a1220]/90 p-5">
          <p className="font-mono text-xs tracking-[0.25em] text-slate-500">PROJECTS</p>
          <p className="mt-2 text-3xl font-extrabold text-white">{loading ? "…" : projects.length}</p>
        </div>
        <div className="rounded-2xl border border-slate-700/50 bg-[#0a1220]/90 p-5">
          <p className="font-mono text-xs tracking-[0.25em] text-slate-500">FEATURED</p>
          <p className="mt-2 text-3xl font-extrabold text-emerald-400">{loading ? "…" : projects.filter((p) => p.featured).length}</p>
        </div>
        <div className="rounded-2xl border border-slate-700/50 bg-[#0a1220]/90 p-5">
          <p className="font-mono text-xs tracking-[0.25em] text-slate-500">DATABASE</p>
          <p className="mt-2 text-lg font-bold text-cyan-300">{loading ? "…" : error ? "Check connection" : "MongoDB connected ✓"}</p>
        </div>
      </div>

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        {/* Project form */}
        <form id="project-form" onSubmit={onSave}
          className="rounded-3xl border border-slate-700/50 bg-[#0a1220]/90 p-6">
          <h2 className="text-lg font-bold">{editingId ? "Edit Project" : "Add New Project"}</h2>
          <div className="mt-5 space-y-4">
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-300" htmlFor="p-title">Title *</label>
              <input id="p-title" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className={inputCls} placeholder="Bazar-Dor" />
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-300" htmlFor="p-desc">Description *</label>
              <textarea id="p-desc" required rows={4} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className={`${inputCls} resize-none`} placeholder="What does this project do?" />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-300" htmlFor="p-cat">Category</label>
                <select id="p-cat" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className={inputCls}>
                  <option value="Full-Stack">Full-Stack</option>
                  <option value="Frontend">Frontend</option>
                </select>
              </div>
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-300" htmlFor="p-order">Sort order</label>
                <input id="p-order" type="number" value={form.sortOrder} onChange={(e) => setForm({ ...form, sortOrder: Number(e.target.value) })} className={inputCls} />
              </div>
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-300" htmlFor="p-tech">Technologies (comma separated)</label>
              <input id="p-tech" value={form.technologies} onChange={(e) => setForm({ ...form, technologies: e.target.value })} className={inputCls} placeholder="Next.js, TypeScript, MongoDB" />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-300" htmlFor="p-live">Live URL</label>
                <input id="p-live" value={form.liveUrl} onChange={(e) => setForm({ ...form, liveUrl: e.target.value })} className={inputCls} placeholder="https://…" />
              </div>
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-300" htmlFor="p-gh">GitHub URL</label>
                <input id="p-gh" value={form.githubUrl} onChange={(e) => setForm({ ...form, githubUrl: e.target.value })} className={inputCls} placeholder="https://github.com/…" />
              </div>
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-300" htmlFor="p-img">Project image</label>
              <input id="p-img" type="file" accept="image/*" onChange={onImageFile} className={inputCls} />
              <p className="mt-1.5 text-xs text-slate-500">
                {uploadingImage ? "Uploading to Cloudinary…" : "Or paste an image URL below. Uploads go to Cloudinary."}
              </p>
              <input value={form.imageUrl} onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                className={`${inputCls} mt-2`} placeholder="https://res.cloudinary.com/… (or uploaded image URL)" />
              {form.imageUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={form.imageUrl} alt="Project preview" className="mt-3 h-36 w-full rounded-xl object-cover" />
              )}
            </div>
            <label className="flex items-center gap-3 text-sm text-slate-300">
              <input type="checkbox" checked={form.featured} onChange={(e) => setForm({ ...form, featured: e.target.checked })} className="h-4 w-4 accent-emerald-400" />
              Featured project (highlighted card)
            </label>
          </div>
          <div className="mt-6 flex gap-3">
            <button type="submit" disabled={saving || uploadingImage}
              className="rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-400 px-6 py-3 font-bold text-slate-950 transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-70">
              {saving ? "Saving…" : editingId ? "Update Project" : "Add Project"}
            </button>
            {editingId && (
              <button type="button" onClick={resetForm}
                className="rounded-xl border border-slate-600 px-6 py-3 font-semibold text-slate-300 transition hover:border-slate-400">
                Cancel edit
              </button>
            )}
          </div>
        </form>

        {/* Right column: project list + resume */}
        <div className="space-y-6">
          <section className="rounded-3xl border border-slate-700/50 bg-[#0a1220]/90 p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">Projects ({projects.length})</h2>
              <button type="button" onClick={load} className="text-sm text-cyan-300 transition hover:text-cyan-100">Refresh</button>
            </div>
            {loading ? (
              <p className="mt-4 text-sm text-slate-400">Loading projects from MongoDB…</p>
            ) : projects.length === 0 ? (
              <p className="mt-4 text-sm text-slate-400">No projects yet. Add your first one with the form.</p>
            ) : (
              <ul className="mt-4 space-y-3">
                {projects.map((p) => (
                  <li key={String(p._id)} className="flex items-center gap-3 rounded-2xl border border-slate-700/50 bg-slate-950/60 p-3">
                    {p.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={p.imageUrl} alt="" className="h-12 w-16 shrink-0 rounded-lg object-cover" />
                    ) : (
                      <span className="grid h-12 w-16 shrink-0 place-items-center rounded-lg bg-slate-800 text-xs text-slate-500">no img</span>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-white">{p.title}</p>
                      <p className="text-xs text-slate-500">{p.category} · order {p.sortOrder ?? 0}{p.featured ? " · ★ featured" : ""}</p>
                    </div>
                    <button type="button" onClick={() => startEdit(p)}
                      className="rounded-lg border border-emerald-400/30 bg-emerald-400/10 px-3 py-1.5 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-400/20">
                      Edit
                    </button>
                    <button type="button" onClick={() => onDelete(p)}
                      className="rounded-lg border border-red-400/30 bg-red-400/10 px-3 py-1.5 text-xs font-semibold text-red-300 transition hover:bg-red-400/20">
                      Delete
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="rounded-3xl border border-slate-700/50 bg-[#0a1220]/90 p-6">
            <h2 className="text-lg font-bold">Resume (PDF)</h2>
            <p className="mt-2 text-sm text-slate-400">
              Current resume:{" "}
              {resumeUrl ? (
                <a href={resumeUrl} target="_blank" rel="noreferrer" className="text-cyan-300 underline transition hover:text-cyan-100">
                  View PDF ↗
                </a>
              ) : (
                "using the built-in /resume.pdf"
              )}
            </p>
            <label className="mb-2 mt-5 block text-sm font-medium text-slate-300" htmlFor="resume-file">
              Upload new resume
            </label>
            <input id="resume-file" type="file" accept="application/pdf" onChange={onResumeFile} className={inputCls} />
            <p className="mt-1.5 text-xs text-slate-500">
              {uploadingResume ? "Uploading to Cloudinary…" : "PDF only, max 10 MB. Stored in Cloudinary + siteSettings."}
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
