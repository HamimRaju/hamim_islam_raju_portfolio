"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import Link from "next/link";
import {
  AlertCircle, Briefcase, CheckCircle2, Database, Eye, EyeOff, ExternalLink,
  FileText, FolderKanban, LayoutDashboard, Loader2, LogOut, PenLine, Pencil,
  Plus, RotateCcw, Search, ShieldCheck, Star, Trash2, UploadCloud, X,
} from "lucide-react";
import { signIn, signOut, useSession } from "@/lib/auth-client";
import type { ProjectDoc } from "@/lib/projects";
import ContentEditor, { ConfirmDialog } from "./ContentEditor";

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
  "w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-white placeholder:text-slate-500 shadow-inner transition hover:border-white/20 focus:border-emerald-400/70 focus:bg-white/[0.06] focus:outline-none focus:ring-4 focus:ring-emerald-400/10";

const cardCls =
  "rounded-3xl border border-white/[0.08] bg-white/[0.03] shadow-[0_20px_60px_-30px_rgba(0,0,0,0.8)] backdrop-blur-sm";

const TABS = [
  { key: "projects", label: "Projects", desc: "Add, edit & organise portfolio projects", icon: FolderKanban },
  { key: "content", label: "Website Content", desc: "Hero, about, skills, experience & more", icon: PenLine },
  { key: "resume", label: "Resume & Settings", desc: "Resume PDF and site settings", icon: FileText },
] as const;

type TabKey = (typeof TABS)[number]["key"];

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
    <main className="relative isolate min-h-screen overflow-x-clip bg-[#030710] text-white">
      <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_78%_20%,rgba(0,91,83,0.22),transparent_40%),linear-gradient(115deg,#030610,#030b14_58%,#03151c)]" />
      {wide ? (
        <div className="relative mx-auto w-full max-w-[1440px]">{children}</div>
      ) : (
        <div className="relative mx-auto w-full max-w-lg px-4 pb-10 pt-16 sm:px-8">{children}</div>
      )}
    </main>
  );
}

/* ------------------------------- Login ---------------------------------- */

function LoginForm({ error, onDone }: { error: string; onDone: () => void }) {
  const [email, setEmail] = useState("rajumcsk@gmail.com");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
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
    <div className="animate-fade-in rounded-[2rem] border border-white/10 bg-[#0a1220]/90 p-8 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.8)] backdrop-blur sm:p-10">
      <div className="grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-emerald-400 to-cyan-400 text-slate-950 shadow-lg shadow-emerald-500/20">
        <ShieldCheck className="h-7 w-7" />
      </div>
      <p className="mt-6 font-mono text-xs font-bold tracking-[0.3em] text-emerald-400">ADMIN ACCESS</p>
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
          <div className="relative">
            <input id="admin-password" type={showPassword ? "text" : "password"} required autoComplete="current-password" value={password}
              onChange={(e) => setPassword(e.target.value)} className={`${inputCls} pr-12`} placeholder="Your admin password" />
            <button type="button" onClick={() => setShowPassword((v) => !v)} aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white">
              {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {(formError || error) && (
          <p className="flex gap-2.5 rounded-2xl border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm text-red-300">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
            <span>
              {formError || error}
              <span className="mt-1 block text-xs text-red-300/70">
                If this says &quot;database&quot; / connection error, make sure MONGODB_URI &amp; BETTER_AUTH_SECRET are set in Vercel Env Vars.
              </span>
            </span>
          </p>
        )}

        <button type="submit" disabled={busy}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-400 py-3.5 font-bold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:-translate-y-0.5 hover:shadow-emerald-500/30 disabled:cursor-not-allowed disabled:opacity-70">
          {busy ? <><Loader2 className="h-5 w-5 animate-spin" /> Signing in…</> : "Sign in to Dashboard"}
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
  const [tab, setTab] = useState<TabKey>("projects");
  const [pendingDelete, setPendingDelete] = useState<ProjectDoc | null>(null);
  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [featuredOnly, setFeaturedOnly] = useState(false);

  const filteredProjects = useMemo(() => {
    const q = query.trim().toLowerCase();
    return projects.filter((p) => {
      if (categoryFilter !== "All" && p.category !== categoryFilter) return false;
      if (featuredOnly && !p.featured) return false;
      if (!q) return true;
      return [p.title, p.description, ...(p.technologies ?? [])].join(" ").toLowerCase().includes(q);
    });
  }, [projects, query, categoryFilter, featuredOnly]);

  const activeTab = TABS.find((t) => t.key === tab) ?? TABS[0];
  const initials = (name || email).split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();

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

  function onDelete(p: ProjectDoc) {
    setPendingDelete(p);
  }

  async function confirmDelete() {
    const p = pendingDelete;
    if (!p) return;
    setPendingDelete(null);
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

  const stats = [
    { label: "Total Projects", value: loading ? "…" : projects.length, icon: FolderKanban, tint: "from-emerald-400/20 to-emerald-400/5 text-emerald-300" },
    { label: "Featured", value: loading ? "…" : projects.filter((p) => p.featured).length, icon: Star, tint: "from-amber-400/20 to-amber-400/5 text-amber-300" },
    { label: "Categories", value: loading ? "…" : new Set(projects.map((p) => p.category).filter(Boolean)).size, icon: Briefcase, tint: "from-cyan-400/20 to-cyan-400/5 text-cyan-300" },
    { label: "Database", value: loading ? "…" : error ? "Offline" : "Connected", icon: Database, tint: "from-violet-400/20 to-violet-400/5 text-violet-300" },
  ];

  return (
    <div className="flex min-h-screen items-start">
      {/* ---------- Sidebar (desktop) ---------- */}
      <aside className="sticky top-0 hidden h-screen w-[280px] shrink-0 flex-col border-r border-white/[0.08] bg-black/20 px-5 py-6 backdrop-blur lg:flex">
        <div className="flex items-center gap-3 px-1">
          <span className="grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-emerald-400 to-cyan-400 text-slate-950 shadow-lg shadow-emerald-500/20">
            <ShieldCheck className="h-6 w-6" />
          </span>
          <div>
            <p className="font-extrabold leading-tight">Portfolio Admin</p>
            <p className="text-xs text-slate-500">Control center</p>
          </div>
        </div>

        <p className="mb-2 mt-10 px-2 font-mono text-[11px] font-bold tracking-[0.25em] text-slate-500">MANAGE</p>
        <nav className="space-y-1.5">
          {TABS.map(({ key, label, icon: Icon }) => (
            <button key={key} type="button" onClick={() => setTab(key)}
              className={`group flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left text-sm font-semibold transition ${tab === key ? "bg-gradient-to-r from-emerald-400 to-cyan-400 text-slate-950 shadow-lg shadow-emerald-500/20" : "text-slate-300 hover:bg-white/[0.06] hover:text-white"}`}>
              <Icon className="h-5 w-5" />
              {label}
              {key === "projects" && !loading && (
                <span className={`ml-auto rounded-full px-2 py-0.5 text-[11px] font-bold ${tab === key ? "bg-slate-950/20 text-slate-950" : "bg-white/10 text-slate-300"}`}>{projects.length}</span>
              )}
            </button>
          ))}
        </nav>

        <div className="mt-auto space-y-3">
          <Link href="/" target="_blank" className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm font-semibold text-slate-200 transition hover:border-cyan-400/40 hover:text-cyan-200">
            <ExternalLink className="h-4 w-4" /> View Website
          </Link>
          <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4">
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-emerald-400 to-cyan-400 text-sm font-extrabold text-slate-950">{initials}</span>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold">{name || "Admin"}</p>
                <p className="truncate text-xs text-slate-500">{email}</p>
              </div>
            </div>
            <button type="button" onClick={async () => { await signOut(); onSignOut(); }}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-red-400/30 bg-red-400/10 px-4 py-2.5 text-sm font-semibold text-red-200 transition hover:bg-red-400/20">
              <LogOut className="h-4 w-4" /> Sign out
            </button>
          </div>
        </div>
      </aside>

      {/* ---------- Main ---------- */}
      <div className="mx-auto w-full min-w-0 max-w-6xl px-4 py-6 sm:px-8 sm:py-8">
        {/* Mobile top bar */}
        <div className="mb-6 flex items-center justify-between gap-3 lg:hidden">
          <div className="flex items-center gap-2.5">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-emerald-400 to-cyan-400 text-slate-950"><ShieldCheck className="h-5 w-5" /></span>
            <p className="font-extrabold">Portfolio Admin</p>
          </div>
          <div className="flex gap-2">
            <Link href="/" target="_blank" aria-label="View website" className="grid h-10 w-10 place-items-center rounded-xl border border-white/10 bg-white/[0.04] text-slate-200 transition hover:border-cyan-400/40"><ExternalLink className="h-4 w-4" /></Link>
            <button type="button" aria-label="Sign out" onClick={async () => { await signOut(); onSignOut(); }} className="grid h-10 w-10 place-items-center rounded-xl border border-red-400/30 bg-red-400/10 text-red-200 transition hover:bg-red-400/20"><LogOut className="h-4 w-4" /></button>
          </div>
        </div>

        {/* Page heading */}
        <div className="animate-fade-in flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="flex items-center gap-2 font-mono text-xs font-bold tracking-[0.3em] text-emerald-400"><LayoutDashboard className="h-4 w-4" /> {activeTab.label.toUpperCase()}</p>
            <h1 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">
              Welcome{name ? `, ${name.split(" ")[0]}` : ""} <span className="text-emerald-400">.</span>
            </h1>
            <p className="mt-1.5 text-sm text-slate-400">{activeTab.desc}</p>
          </div>
          <button type="button" onClick={load} className="flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-4 py-2.5 text-sm font-semibold text-slate-200 transition hover:border-emerald-400/40 hover:text-emerald-200">
            <RotateCcw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} /> Refresh data
          </button>
        </div>

        {/* Banners */}
        {error && (
          <p className="animate-fade-in mt-5 flex items-start gap-2.5 rounded-2xl border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm text-red-300">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" /> <span className="flex-1">{error}</span>
            <button type="button" aria-label="Dismiss" onClick={() => setError("")} className="rounded-md p-0.5 hover:bg-red-400/20"><X className="h-4 w-4" /></button>
          </p>
        )}
        {notice && (
          <p className="animate-fade-in mt-5 flex items-start gap-2.5 rounded-2xl border border-emerald-400/30 bg-emerald-400/10 px-4 py-3 text-sm text-emerald-300">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" /> <span className="flex-1">{notice}</span>
            <button type="button" aria-label="Dismiss" onClick={() => setNotice("")} className="rounded-md p-0.5 hover:bg-emerald-400/20"><X className="h-4 w-4" /></button>
          </p>
        )}

        {/* Stats */}
        <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
          {stats.map(({ label, value, icon: Icon, tint }) => (
            <div key={label} className={`${cardCls} group p-5 transition hover:-translate-y-0.5 hover:border-white/20`}>
              <div className="flex items-center justify-between">
                <p className="font-mono text-[11px] font-bold tracking-[0.2em] text-slate-500">{label.toUpperCase()}</p>
                <span className={`grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br ${tint}`}><Icon className="h-4.5 w-4.5" /></span>
              </div>
              <p className="mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl">{value}</p>
            </div>
          ))}
        </div>

        {/* Mobile / tablet tabs */}
        <div className="mt-6 flex gap-2 overflow-x-auto pb-1 lg:hidden">
          {TABS.map(({ key, label, icon: Icon }) => (
            <button key={key} type="button" onClick={() => setTab(key)}
              className={`flex shrink-0 items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold transition ${tab === key ? "bg-gradient-to-r from-emerald-400 to-cyan-400 text-slate-950 shadow-lg shadow-emerald-500/20" : "border border-white/10 bg-white/[0.04] text-slate-300 hover:text-white"}`}>
              <Icon className="h-4 w-4" /> {label}
            </button>
          ))}
        </div>

      {tab === "content" && (
        <div className="mt-6">
          <ContentEditor onSaved={setNotice} />
        </div>
      )}

      {tab === "resume" && (
        <div className="animate-fade-in mt-6 max-w-2xl">
          <section className={`${cardCls} p-6 sm:p-8`}>
            <div className="flex items-center gap-3">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-cyan-400/25 to-cyan-400/5 text-cyan-300"><FileText className="h-6 w-6" /></span>
              <div>
                <h2 className="text-lg font-bold">Resume (PDF)</h2>
                <p className="text-sm text-slate-400">
                  {resumeUrl ? "A custom PDF is live on the homepage." : "Using the built-in /resume.pdf right now."}
                </p>
              </div>
            </div>
            {resumeUrl && (
              <a href={resumeUrl} target="_blank" rel="noreferrer"
                className="mt-5 inline-flex items-center gap-2 rounded-full border border-cyan-400/30 bg-cyan-400/10 px-4 py-2 text-sm font-semibold text-cyan-200 transition hover:bg-cyan-400/20">
                <ExternalLink className="h-4 w-4" /> View current PDF
              </a>
            )}
            <label htmlFor="resume-file"
              className="mt-6 flex cursor-pointer flex-col items-center justify-center gap-2 rounded-3xl border-2 border-dashed border-white/15 bg-white/[0.02] px-6 py-10 text-center transition hover:border-emerald-400/60 hover:bg-emerald-400/[0.04]">
              {uploadingResume ? <Loader2 className="h-9 w-9 animate-spin text-emerald-300" /> : <UploadCloud className="h-9 w-9 text-slate-400" />}
              <span className="font-semibold text-white">{uploadingResume ? "Uploading to Cloudinary…" : "Click to upload a new resume"}</span>
              <span className="text-xs text-slate-500">PDF only, max 10 MB. Stored in Cloudinary + siteSettings.</span>
            </label>
            <input id="resume-file" type="file" accept="application/pdf" onChange={onResumeFile} className="sr-only" />
          </section>
          <p className="mt-3 text-xs leading-5 text-slate-500">
            Performance note: homepage content &amp; projects are served from server cache
            (revalidated instantly on save), so editing here does not slow the live site.
          </p>
        </div>
      )}

      {tab === "projects" && (<>
      <div className="animate-fade-in mt-6 grid items-start gap-6 lg:grid-cols-[1.05fr_0.95fr]">
        {/* Project form */}
        <form id="project-form" onSubmit={onSave}
          className={`${cardCls} p-6 lg:sticky lg:top-6`}>
          <div className="flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-emerald-400/25 to-emerald-400/5 text-emerald-300">
              {editingId ? <Pencil className="h-5 w-5" /> : <Plus className="h-5 w-5" />}
            </span>
            <div>
              <h2 className="text-lg font-bold">{editingId ? "Edit Project" : "Add New Project"}</h2>
              <p className="text-xs text-slate-500">{editingId ? "Changes go live as soon as you save." : "It will appear on the homepage instantly."}</p>
            </div>
            {editingId && (
              <button type="button" onClick={resetForm} className="ml-auto flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-semibold text-slate-300 transition hover:border-red-400/40 hover:text-red-200">
                <X className="h-3.5 w-3.5" /> Cancel
              </button>
            )}
          </div>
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
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-400 px-6 py-3 font-bold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-70 sm:flex-none">
              {saving ? <><Loader2 className="h-5 w-5 animate-spin" /> Saving…</> : editingId ? "Update Project" : "Add Project"}
            </button>
          </div>
        </form>

        {/* Right column: project list */}
        <div className="space-y-6">
          <section className={`${cardCls} p-6`}>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-bold">Projects <span className="text-slate-500">({filteredProjects.length}{filteredProjects.length !== projects.length ? ` / ${projects.length}` : ""})</span></h2>
              <span className="flex-1" />
              <button type="button" onClick={load} className="flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-semibold text-slate-300 transition hover:border-cyan-400/40 hover:text-cyan-200">
                <RotateCcw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} /> Refresh
              </button>
            </div>

            {/* Search + filters */}
            <div className="mt-4 space-y-3">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search title, tech…"
                  className={`${inputCls} pl-10`} />
                {query && (
                  <button type="button" aria-label="Clear search" onClick={() => setQuery("")} className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-white/10 hover:text-white"><X className="h-4 w-4" /></button>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {["All", "Full-Stack", "Frontend"].map((c) => (
                  <button key={c} type="button" onClick={() => setCategoryFilter(c)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${categoryFilter === c ? "bg-emerald-400 text-slate-950" : "border border-white/10 bg-white/[0.04] text-slate-300 hover:text-white"}`}>
                    {c}
                  </button>
                ))}
                <button type="button" onClick={() => setFeaturedOnly((v) => !v)}
                  className={`ml-auto flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${featuredOnly ? "bg-amber-400 text-slate-950" : "border border-white/10 bg-white/[0.04] text-slate-300 hover:text-white"}`}>
                  <Star className="h-3.5 w-3.5" fill={featuredOnly ? "currentColor" : "none"} /> Featured only
                </button>
              </div>
            </div>

            {loading ? (
              <div className="mt-6 space-y-3">{[0,1,2].map((i) => <div key={i} className="h-20 animate-pulse rounded-2xl bg-white/[0.04]" />)}</div>
            ) : projects.length === 0 ? (
              <div className="mt-6 rounded-2xl border border-dashed border-white/15 px-6 py-10 text-center">
                <FolderKanban className="mx-auto h-9 w-9 text-slate-600" />
                <p className="mt-3 text-sm font-semibold text-slate-300">No projects yet</p>
                <p className="mt-1 text-xs text-slate-500">Add your first one with the form.</p>
              </div>
            ) : filteredProjects.length === 0 ? (
              <div className="mt-6 rounded-2xl border border-dashed border-white/15 px-6 py-10 text-center">
                <Search className="mx-auto h-9 w-9 text-slate-600" />
                <p className="mt-3 text-sm font-semibold text-slate-300">No matches found</p>
                <p className="mt-1 text-xs text-slate-500">Try a different search or clear the filters.</p>
                <button type="button" onClick={() => { setQuery(""); setCategoryFilter("All"); setFeaturedOnly(false); }}
                  className="mt-4 rounded-full bg-gradient-to-r from-emerald-400 to-cyan-400 px-4 py-2 text-xs font-bold text-slate-950 transition hover:-translate-y-0.5">
                  Clear filters
                </button>
              </div>
            ) : (
              <ul className="mt-4 space-y-3">
                {filteredProjects.map((p) => (
                  <li key={String(p._id)} className={`group flex items-center gap-3 rounded-2xl border p-3 transition hover:-translate-y-0.5 ${editingId === String(p._id) ? "border-emerald-400/60 bg-emerald-400/[0.06]" : "border-white/[0.08] bg-black/20 hover:border-white/20"}`}>
                    {p.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={p.imageUrl} alt="" className="h-14 w-20 shrink-0 rounded-xl object-cover" />
                    ) : (
                      <span className="grid h-14 w-20 shrink-0 place-items-center rounded-xl bg-white/[0.05]"><FolderKanban className="h-5 w-5 text-slate-600" /></span>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-2 truncate text-sm font-semibold text-white">
                        <span className="truncate">{p.title}</span>
                        {p.featured && <span className="flex shrink-0 items-center gap-1 rounded-full bg-amber-400/15 px-2 py-0.5 text-[10px] font-bold text-amber-300"><Star className="h-3 w-3" fill="currentColor" /> Featured</span>}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">{p.category} · order {p.sortOrder ?? 0}</p>
                      {!!p.technologies?.length && (
                        <p className="mt-1.5 flex flex-wrap gap-1">
                          {p.technologies.slice(0, 4).map((tech) => (
                            <span key={tech} className="rounded-md bg-white/[0.06] px-1.5 py-0.5 text-[10px] font-medium text-slate-300">{tech}</span>
                          ))}
                          {p.technologies.length > 4 && <span className="text-[10px] text-slate-500">+{p.technologies.length - 4}</span>}
                        </p>
                      )}
                    </div>
                    <div className="flex shrink-0 gap-1.5">
                      <button type="button" onClick={() => startEdit(p)} aria-label={`Edit ${p.title}`} title="Edit"
                        className="grid h-9 w-9 place-items-center rounded-xl border border-emerald-400/30 bg-emerald-400/10 text-emerald-300 transition hover:bg-emerald-400/20">
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button type="button" onClick={() => onDelete(p)} aria-label={`Delete ${p.title}`} title="Delete"
                        className="grid h-9 w-9 place-items-center rounded-xl border border-red-400/30 bg-red-400/10 text-red-300 transition hover:bg-red-400/20">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
      </>)}
      </div>

      <ConfirmDialog
        open={pendingDelete !== null}
        title={pendingDelete ? `Delete "${pendingDelete.title}"?` : "Delete project?"}
        description="This project will be permanently removed from MongoDB and the homepage. This cannot be undone — please be sure before confirming."
        confirmLabel="Delete project"
        onCancel={() => setPendingDelete(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
