"use client";

import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { AlertTriangle, Eye, EyeOff, Plus, Trash2, X } from "lucide-react";
import type { SiteContent } from "@/lib/content";
import { EXP_ICON_OPTIONS, SERVICE_ICON_OPTIONS, SKILL_ICON_OPTIONS } from "@/lib/content";

/* ==========================================================================
   SITE CONTENT EDITOR — edits the whole homepage (hero, nav, socials,
   about, skills, experience, contact) in one form per section.
   Saves via PUT /api/admin/content (sanitized server-side, homepage
   cache revalidated instantly). Lists support add / delete / reorder.
   ========================================================================== */

const inputCls =
  "w-full rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 shadow-inner transition hover:border-white/20 focus:border-emerald-400/70 focus:bg-white/[0.06] focus:outline-none focus:ring-4 focus:ring-emerald-400/10";

function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[11px] text-slate-500">{hint}</span>}
    </label>
  );
}

function Section({ title, children, open = false }: { title: string; children: ReactNode; open?: boolean }) {
  return (
    <details open={open} className="group rounded-3xl border border-white/[0.08] bg-white/[0.03] shadow-[0_20px_60px_-30px_rgba(0,0,0,0.8)] backdrop-blur-sm transition open:border-emerald-400/25 [&_summary::-webkit-details-marker]:hidden">
      <summary className="flex cursor-pointer items-center gap-2.5 rounded-3xl px-6 py-5 text-base font-bold text-white transition hover:text-emerald-200 sm:text-lg">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white/[0.06] text-sm text-emerald-300 transition group-open:rotate-90">▸</span>
        <span className="truncate">{title}</span>
      </summary>
      <div className="space-y-4 px-6 pb-6">{children}</div>
    </details>
  );
}

/* ---- Confirmation dialog: deletes never happen on a single click ---- */
export function ConfirmDialog({
  open, title, description, confirmLabel = "Delete", onCancel, onConfirm,
}: {
  open: boolean;
  title: string;
  description?: string;
  confirmLabel?: string;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onCancel(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onCancel]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center p-4 sm:items-center" role="alertdialog" aria-modal="true" aria-label={title}>
      <button type="button" aria-label="Cancel" onClick={onCancel} className="absolute inset-0 cursor-default bg-black/70 backdrop-blur-sm" />
      <div className="animate-fade-in relative w-full max-w-md rounded-3xl border border-red-400/25 bg-[#0d1526] p-6 shadow-2xl sm:p-7">
        <button type="button" aria-label="Close" onClick={onCancel} className="absolute right-4 top-4 grid h-8 w-8 place-items-center rounded-lg text-slate-400 transition hover:bg-white/10 hover:text-white"><X className="h-4 w-4" /></button>
        <div className="grid h-12 w-12 place-items-center rounded-2xl bg-red-400/15 text-red-300">
          <AlertTriangle className="h-6 w-6" />
        </div>
        <h3 className="mt-4 text-lg font-extrabold text-white">{title}</h3>
        <p className="mt-1.5 text-sm leading-6 text-slate-400">
          {description ?? "This item will be removed. You can still undo this by pressing Cancel — nothing is deleted until you confirm. Remember to click Save to apply changes to the live site."}
        </p>
        <div className="mt-6 flex gap-3">
          <button type="button" onClick={onCancel}
            className="flex-1 rounded-xl border border-white/15 bg-white/[0.04] px-5 py-3 text-sm font-bold text-slate-200 transition hover:border-white/30 hover:text-white">
            Cancel
          </button>
          <button type="button" onClick={onConfirm} autoFocus
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-red-500 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-red-500/25 transition hover:-translate-y-0.5 hover:bg-red-400">
            <Trash2 className="h-4 w-4" /> {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

function RowControls({
  onUp, onDown, onDelete, deleteTitle, deleteDescription,
}: {
  onUp: () => void;
  onDown: () => void;
  onDelete: () => void;
  deleteTitle?: string;
  deleteDescription?: string;
}) {
  const [confirming, setConfirming] = useState(false);
  const btn = "grid h-9 w-9 place-items-center rounded-xl border text-sm font-semibold transition hover:-translate-y-0.5";
  return (
    <>
      <span className="flex shrink-0 gap-1.5">
        <button type="button" onClick={onUp} className={`${btn} border-white/10 bg-white/[0.04] text-slate-300 hover:border-white/30 hover:text-white`} title="Move up">↑</button>
        <button type="button" onClick={onDown} className={`${btn} border-white/10 bg-white/[0.04] text-slate-300 hover:border-white/30 hover:text-white`} title="Move down">↓</button>
        <button type="button" onClick={() => setConfirming(true)} className={`${btn} border-red-400/30 bg-red-400/10 text-red-300 hover:bg-red-400/20`} title="Delete" aria-label="Delete item"><Trash2 className="h-4 w-4" /></button>
      </span>
      <ConfirmDialog
        open={confirming}
        title={deleteTitle ?? "Delete this item?"}
        description={deleteDescription}
        onCancel={() => setConfirming(false)}
        onConfirm={() => { setConfirming(false); onDelete(); }}
      />
    </>
  );
}

/* Small heading used inside the upgraded sections */
function SubHead({ title, desc, count }: { title: string; desc?: string; count?: number }) {
  return (
    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 pt-2">
      <p className="text-xs font-bold uppercase tracking-[0.18em] text-slate-300">{title}</p>
      {typeof count === "number" && <span className="rounded-full bg-emerald-400/15 px-2 py-0.5 text-[11px] font-bold text-emerald-300">{count}</span>}
      {desc && <span className="text-xs text-slate-500">{desc}</span>}
    </div>
  );
}

/* Dashed "add" button used across lists */
const addBtnCls =
  "flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-cyan-400/30 bg-cyan-400/[0.04] px-4 py-3 text-sm font-semibold text-cyan-200 transition hover:border-cyan-400/70 hover:bg-cyan-400/10";

/* Card wrapper for one list row */
const rowCardCls =
  "flex flex-wrap items-center gap-2.5 rounded-2xl border border-white/[0.08] bg-black/25 p-3 transition hover:border-white/20 sm:p-3.5";

const emptyCls =
  "rounded-2xl border border-dashed border-white/15 px-5 py-7 text-center text-sm text-slate-500";

function move<T>(arr: T[], i: number, dir: 1 | -1): T[] {
  const j = i + dir;
  if (j < 0 || j >= arr.length) return arr;
  const next = [...arr];
  [next[i], next[j]] = [next[j], next[i]];
  return next;
}

const lines = (s: string) => s.split("\n").map((x) => x.trim()).filter(Boolean);
const comma = (s: string) => s.split(",").map((x) => x.trim()).filter(Boolean);

export default function ContentEditor({ onSaved }: { onSaved: (msg: string) => void }) {
  const [content, setContent] = useState<SiteContent | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/content", { cache: "no-store" })
      .then((res) => res.json().then((data) => (res.ok ? data : Promise.reject(new Error(data.error || "Failed to load content")))))
      .then((data: SiteContent) => { if (!cancelled) setContent(data); })
      .catch((err: unknown) => { if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load content"); });
    return () => { cancelled = true; };
  }, []);

  if (error) return <p className="rounded-xl border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm text-red-300">{error}</p>;
  if (!content) return <div className="space-y-4">{[0,1,2].map((i)=>(<div key={i} className="h-28 animate-pulse rounded-3xl bg-white/[0.04]" />))}</div>;

  const set = (updater: (c: SiteContent) => SiteContent) => setContent((c) => (c ? updater(c) : c));

  async function save() {
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/admin/content", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Save failed");
      setContent(data);
      onSaved("Site content saved — homepage cache cleared, changes are live now.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  async function resetToDefaults() {
    setConfirmReset(false);
    setSaving(true);
    const res = await fetch("/api/admin/content", { method: "DELETE" });
    setSaving(false);
    if (!res.ok) { setError("Reset failed"); return; }
    const fresh = await fetch("/api/admin/content", { cache: "no-store" }).then((r) => r.json());
    setContent(fresh);
    onSaved("Site content reset to built-in defaults.");
  }

  const c = content;

  return (
    <div className="animate-fade-in space-y-4">
      <div className="sticky top-3 z-20 flex flex-wrap items-center gap-3 rounded-3xl border border-white/10 bg-[#0a1220]/85 px-4 py-3 shadow-[0_20px_50px_-20px_rgba(0,0,0,0.9)] backdrop-blur-xl sm:px-5">
        <button type="button" onClick={save} disabled={saving}
          className="rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-400 px-6 py-3 font-bold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-70">
          {saving ? "Saving…" : "Save All Content"}
        </button>
        <button type="button" onClick={() => setConfirmReset(true)} disabled={saving}
          className="rounded-xl border border-red-400/40 bg-red-400/10 px-5 py-3 text-sm font-semibold text-red-200 transition hover:bg-red-400/20 disabled:opacity-60">
          Reset to defaults
        </button>
        <span className="text-xs text-slate-400 sm:text-sm sm:text-slate-500">Tip: edit, then Save — homepage updates instantly (no deploy, no code change).</span>
      </div>

      {/* ---- Site & Hero ---- */}
      <Section title="🌐 Site & Hero" open>
        <SubHead title="Branding & SEO" desc="Logo ar browser tab-e ja dekhabe" />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Logo — accent part" hint="Gradient color-e dekhabe (prothom ongsho)">
            <input className={inputCls} value={c.site.logoAccent} onChange={(e) => set((x) => ({ ...x, site: { ...x.site, logoAccent: e.target.value } }))} />
          </Field>
          <Field label="Logo — main part" hint="Sada color-e dekhabe (baki ongsho)">
            <input className={inputCls} value={c.site.logoMain} onChange={(e) => set((x) => ({ ...x, site: { ...x.site, logoMain: e.target.value } }))} />
          </Field>
          <Field label="Browser tab title (SEO)"><input className={inputCls} value={c.site.title} onChange={(e) => set((x) => ({ ...x, site: { ...x.site, title: e.target.value } }))} /></Field>
          <Field label="Meta description (SEO)"><input className={inputCls} value={c.site.description} onChange={(e) => set((x) => ({ ...x, site: { ...x.site, description: e.target.value } }))} /></Field>
        </div>
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-white/[0.08] bg-black/25 px-4 py-3">
          <span className="font-mono text-[11px] font-bold tracking-[0.2em] text-slate-500">LOGO PREVIEW</span>
          <span className="text-xl font-extrabold tracking-tight">
            <span className="bg-gradient-to-r from-emerald-400 to-cyan-400 bg-clip-text text-transparent">{c.site.logoAccent || " "}</span>
            <span className="text-white">{c.site.logoMain}</span>
          </span>
          <span className="ml-auto hidden truncate text-xs text-slate-500 sm:block">{c.site.title}</span>
        </div>

        <SubHead title="Hero Section" desc="Homepage-er prothom boro ongsho" />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Hero greeting"><input className={inputCls} value={c.hero.greeting} onChange={(e) => set((x) => ({ ...x, hero: { ...x.hero, greeting: e.target.value } }))} /></Field>
          <Field label="Hero name — line 1"><input className={inputCls} value={c.hero.firstName} onChange={(e) => set((x) => ({ ...x, hero: { ...x.hero, firstName: e.target.value } }))} /></Field>
          <Field label="Hero name — line 2"><input className={inputCls} value={c.hero.restName} onChange={(e) => set((x) => ({ ...x, hero: { ...x.hero, restName: e.target.value } }))} /></Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Work button"><input className={inputCls} value={c.hero.workButton} onChange={(e) => set((x) => ({ ...x, hero: { ...x.hero, workButton: e.target.value } }))} /></Field>
            <Field label="Resume button"><input className={inputCls} value={c.hero.resumeButton} onChange={(e) => set((x) => ({ ...x, hero: { ...x.hero, resumeButton: e.target.value } }))} /></Field>
          </div>
        </div>
        <Field label="Typing roles (one per line)" hint="Proti line-ekta role — homepage-e typewriter effect-e ghurbe">
          <textarea rows={3} className={`${inputCls} resize-none font-mono text-[13px] leading-6`} value={c.hero.roles.join("\n")}
            onChange={(e) => set((x) => ({ ...x, hero: { ...x.hero, roles: lines(e.target.value) } }))} />
        </Field>
        {!!c.hero.roles.length && (
          <div className="flex flex-wrap gap-1.5">
            {c.hero.roles.map((r, ri) => (
              <span key={ri} className="rounded-full border border-emerald-400/25 bg-emerald-400/10 px-3 py-1 text-xs font-medium text-emerald-200">{r}</span>
            ))}
          </div>
        )}
        <Field label="Hero intro paragraph">
          <textarea rows={4} className={`${inputCls} resize-none leading-6`} value={c.hero.intro}
            onChange={(e) => set((x) => ({ ...x, hero: { ...x.hero, intro: e.target.value } }))} />
        </Field>
      </Section>

      {/* ---- Navigation & Socials ---- */}
      <Section title="🧭 Navigation & Social Links">
        <SubHead title="Nav Items" desc="Target section fixed thakbe — sudhu label ar visibility change kora jay" count={c.nav.length} />
        {c.nav.length === 0 ? (
          <p className={emptyCls}>No navigation items. Kono item nai ekhon.</p>
        ) : c.nav.map((n, i) => (
          <div key={i} className={rowCardCls}>
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white/[0.06] font-mono text-xs font-bold text-slate-300">{i + 1}</span>
            <input aria-label="Nav label" className={`${inputCls} min-w-[140px] flex-1 sm:max-w-[220px]`} value={n.label}
              onChange={(e) => set((x) => { const nav = [...x.nav]; nav[i] = { ...nav[i], label: e.target.value }; return { ...x, nav }; })} />
            <span className="rounded-md bg-white/[0.06] px-2 py-1 font-mono text-[11px] text-slate-400">#{n.target}</span>
            <button type="button" role="switch" aria-checked={n.visible} title={n.visible ? "Visible — click to hide" : "Hidden — click to show"}
              onClick={(e) => { e.preventDefault(); set((x) => { const nav = [...x.nav]; nav[i] = { ...nav[i], visible: !nav[i].visible }; return { ...x, nav }; }); }}
              className={`ml-auto flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-bold transition ${n.visible ? "bg-emerald-400/15 text-emerald-300" : "bg-white/[0.05] text-slate-500"}`}>
              {n.visible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />} {n.visible ? "Visible" : "Hidden"}
            </button>
            <RowControls
              deleteTitle={`Delete nav item "${n.label || "#"+n.target}"?`}
              deleteDescription={`"${n.label}" menu theke sariye deya hobe. Save korar age onno change cancel koreo firiye ana jabe na — tai nishchit hoye confirm koro.`}
              onUp={() => set((x) => ({ ...x, nav: move(x.nav, i, -1) }))}
              onDown={() => set((x) => ({ ...x, nav: move(x.nav, i, 1) }))}
              onDelete={() => set((x) => ({ ...x, nav: x.nav.filter((_, j) => j !== i) }))} />
          </div>
        ))}

        <SubHead title="Social Links" desc="Header, hero ar footer-e dekhabe" count={c.socials.length} />
        {c.socials.length === 0 ? (
          <p className={emptyCls}>No social links yet. niche button theke add koro.</p>
        ) : c.socials.map((s, i) => (
          <div key={i} className={rowCardCls}>
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white/[0.06] font-mono text-xs font-bold text-slate-300">{i + 1}</span>
            <input aria-label="Social label" className={`${inputCls} w-full min-w-[120px] sm:w-[150px] sm:flex-none`} placeholder="Label" value={s.label}
              onChange={(e) => set((x) => { const a = [...x.socials]; a[i] = { ...a[i], label: e.target.value }; return { ...x, socials: a }; })} />
            <input aria-label="Social URL" className={`${inputCls} min-w-[200px] flex-1`} placeholder="https://… or mailto:…" value={s.href}
              onChange={(e) => set((x) => { const a = [...x.socials]; a[i] = { ...a[i], href: e.target.value }; return { ...x, socials: a }; })} />
            <select aria-label="Social icon" className={`${inputCls} w-[140px] shrink-0`} value={s.icon}
              onChange={(e) => set((x) => { const a = [...x.socials]; a[i] = { ...a[i], icon: e.target.value as typeof s.icon }; return { ...x, socials: a }; })}>
              <option value="github">GitHub</option><option value="linkedin">LinkedIn</option><option value="facebook">Facebook</option><option value="mail">Email</option>
            </select>
            <RowControls
              deleteTitle={`Delete "${s.label || "this link"}"?`}
              deleteDescription={`"${s.label || s.href}" link-ta sariye deya hobe. Hut kore delete hobe na — confirm korlei sudhu remove hobe, tarpor Save dite hobe live hote.`}
              onUp={() => set((x) => ({ ...x, socials: move(x.socials, i, -1) }))}
              onDown={() => set((x) => ({ ...x, socials: move(x.socials, i, 1) }))}
              onDelete={() => set((x) => ({ ...x, socials: x.socials.filter((_, j) => j !== i) }))} />
          </div>
        ))}
        <button type="button" onClick={() => set((x) => ({ ...x, socials: [...x.socials, { label: "New Link", href: "https://", icon: "github" }] }))}
          className={addBtnCls}>
          <Plus className="h-4 w-4" /> Add social link
        </button>
      </Section>

      {/* ---- About ---- */}
      <Section title="👤 About">
        <SubHead title="Intro" desc="About section-er headline ar porichiti" />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Kicker"><input className={inputCls} value={c.about.kicker} onChange={(e) => set((x) => ({ ...x, about: { ...x.about, kicker: e.target.value } }))} /></Field>
          <Field label="Heading"><input className={inputCls} value={c.about.heading} onChange={(e) => set((x) => ({ ...x, about: { ...x.about, heading: e.target.value } }))} /></Field>
          <Field label="Full name"><input className={inputCls} value={c.about.fullName} onChange={(e) => set((x) => ({ ...x, about: { ...x.about, fullName: e.target.value } }))} /></Field>
          <Field label="Subtitle line"><input className={inputCls} value={c.about.subtitle} onChange={(e) => set((x) => ({ ...x, about: { ...x.about, subtitle: e.target.value } }))} /></Field>
        </div>
        <Field label="Biography">
          <textarea rows={5} className={`${inputCls} resize-none leading-6`} value={c.about.biography} onChange={(e) => set((x) => ({ ...x, about: { ...x.about, biography: e.target.value } }))} />
        </Field>

        <SubHead title="Orbit Badges" desc="Photo-r charpashe ghora badge gulo" count={c.about.technologies.length} />
        {c.about.technologies.length === 0 ? (
          <p className={emptyCls}>No orbit badges. niche theke add koro.</p>
        ) : c.about.technologies.map((t, i) => (
          <div key={i} className={rowCardCls}>
            <span className="grid h-8 min-w-8 shrink-0 place-items-center rounded-full bg-white/[0.06] px-2 font-mono text-xs font-bold text-slate-300">{i + 1}</span>
            <input aria-label="Badge label" className={`${inputCls} min-w-[110px] flex-1 sm:max-w-[160px]`} value={t.label}
              onChange={(e) => set((x) => { const a = [...x.about.technologies]; a[i] = { ...a[i], label: e.target.value }; return { ...x, about: { ...x.about, technologies: a } }; })} />
            <input aria-label="Badge color class" className={`${inputCls} min-w-[150px] flex-1 sm:max-w-[180px] font-mono text-[13px]`} value={t.color} placeholder="text-cyan-400"
              onChange={(e) => set((x) => { const a = [...x.about.technologies]; a[i] = { ...a[i], color: e.target.value }; return { ...x, about: { ...x.about, technologies: a } }; })} />
            <select aria-label="Badge shape" className={`${inputCls} w-[120px] shrink-0`} value={t.shape}
              onChange={(e) => set((x) => { const a = [...x.about.technologies]; a[i] = { ...a[i], shape: e.target.value as typeof t.shape }; return { ...x, about: { ...x.about, technologies: a } }; })}>
              <option value="circle">circle</option><option value="square">square</option>
            </select>
            <span className="ml-auto" />
            <RowControls
              deleteTitle={`Delete badge "${t.label || "this badge"}"?`}
              onUp={() => set((x) => ({ ...x, about: { ...x.about, technologies: move(x.about.technologies, i, -1) } }))}
              onDown={() => set((x) => ({ ...x, about: { ...x.about, technologies: move(x.about.technologies, i, 1) } }))}
              onDelete={() => set((x) => ({ ...x, about: { ...x.about, technologies: x.about.technologies.filter((_, j) => j !== i) } }))} />
          </div>
        ))}
        <button type="button" onClick={() => set((x) => ({ ...x, about: { ...x.about, technologies: [...x.about.technologies, { label: "New", color: "text-cyan-400", shape: "circle" }] } }))}
          className={addBtnCls}><Plus className="h-4 w-4" /> Add badge</button>

        <SubHead title="Stats Strip" desc="Number + label jeta about-er niche dekhabe" count={c.about.stats.length} />
        {c.about.stats.length === 0 ? (
          <p className={emptyCls}>No stats yet. niche theke add koro.</p>
        ) : c.about.stats.map((s, i) => (
          <div key={i} className={rowCardCls}>
            <input aria-label="Stat value" className={`${inputCls} min-w-[110px] flex-1 text-center text-base font-extrabold sm:max-w-[160px]`} placeholder="Value" value={s.value}
              onChange={(e) => set((x) => { const a = [...x.about.stats]; a[i] = { ...a[i], value: e.target.value }; return { ...x, about: { ...x.about, stats: a } }; })} />
            <input aria-label="Stat label" className={`${inputCls} min-w-[140px] flex-1 sm:max-w-[220px]`} placeholder="Label" value={s.label}
              onChange={(e) => set((x) => { const a = [...x.about.stats]; a[i] = { ...a[i], label: e.target.value }; return { ...x, about: { ...x.about, stats: a } }; })} />
            <span className="ml-auto" />
            <RowControls
              deleteTitle={`Delete stat "${s.value} ${s.label}"?`.trim()}
              onUp={() => set((x) => ({ ...x, about: { ...x.about, stats: move(x.about.stats, i, -1) } }))}
              onDown={() => set((x) => ({ ...x, about: { ...x.about, stats: move(x.about.stats, i, 1) } }))}
              onDelete={() => set((x) => ({ ...x, about: { ...x.about, stats: x.about.stats.filter((_, j) => j !== i) } }))} />
          </div>
        ))}
        <button type="button" onClick={() => set((x) => ({ ...x, about: { ...x.about, stats: [...x.about.stats, { value: "0", label: "New Stat" }] } }))}
          className={addBtnCls}><Plus className="h-4 w-4" /> Add stat</button>

        <SubHead title="Service Cards" desc="About-er niche service card gulo" count={c.about.services.length} />
        {c.about.services.length === 0 ? (
          <p className={emptyCls}>No service cards. niche theke add koro.</p>
        ) : c.about.services.map((s, i) => (
          <div key={i} className="space-y-3 rounded-2xl border border-white/[0.08] bg-black/25 p-4 transition hover:border-white/20 sm:p-5">
            <div className="flex items-center gap-2.5">
              <span className="rounded-lg bg-emerald-400/15 px-2.5 py-1 font-mono text-xs font-extrabold text-emerald-300">{s.number || i + 1}</span>
              <span className="truncate font-bold text-slate-100">{s.title || `Card ${i + 1}`}</span>
              <span className="flex-1" />
              <RowControls
                deleteTitle={`Delete service card "${s.title || "this card"}"?`}
                onUp={() => set((x) => ({ ...x, about: { ...x.about, services: move(x.about.services, i, -1) } }))}
                onDown={() => set((x) => ({ ...x, about: { ...x.about, services: move(x.about.services, i, 1) } }))}
                onDelete={() => set((x) => ({ ...x, about: { ...x.about, services: x.about.services.filter((_, j) => j !== i) } }))} />
            </div>
            <div className="grid gap-3 sm:grid-cols-4">
              <Field label="Number"><input className={inputCls} value={s.number} onChange={(e) => set((x) => { const a = [...x.about.services]; a[i] = { ...a[i], number: e.target.value }; return {...x,about:{...x.about,services:a}};})}/></Field>
              <Field label="Title"><input className={inputCls} value={s.title} onChange={(e) => set((x) => { const a = [...x.about.services]; a[i] = { ...a[i], title: e.target.value }; return {...x,about:{...x.about,services:a}};})}/></Field>
              <Field label="Icon">
                <select className={inputCls} value={s.icon} onChange={(e) => set((x) => { const a = [...x.about.services]; a[i] = { ...a[i], icon: e.target.value }; return {...x,about:{...x.about,services:a}};})}>
                  {SERVICE_ICON_OPTIONS.map((o) => <option key={o} value={o}>{o}</option>)}
                </select>
              </Field>
              <Field label="Color">
                <select className={inputCls} value={s.color} onChange={(e) => set((x) => { const a = [...x.about.services]; a[i] = { ...a[i], color: e.target.value }; return {...x,about:{...x.about,services:a}};})}>
                  <option value="emerald">emerald</option><option value="cyan">cyan</option>
                </select>
              </Field>
            </div>
            <Field label="Description"><textarea rows={2} className={`${inputCls} resize-none leading-6`} value={s.description} onChange={(e) => set((x) => { const a = [...x.about.services]; a[i] = { ...a[i], description: e.target.value }; return {...x,about:{...x.about,services:a}};})}/></Field>
            <Field label="Tags (comma separated)" hint="Homepage-e choto chip hisebe dekhabe"><input className={inputCls} value={s.tags.join(", ")} onChange={(e) => set((x) => { const a = [...x.about.services]; a[i] = { ...a[i], tags: comma(e.target.value) }; return {...x,about:{...x.about,services:a}};})}/></Field>
          </div>
        ))}
        <button type="button" onClick={() => set((x) => ({ ...x, about: { ...x.about, services: [...x.about.services, { number: String(x.about.services.length + 1).padStart(2, "0"), title: "New Service", description: "", icon: "code", color: "emerald", tags: [] }] } }))}
          className={addBtnCls}><Plus className="h-4 w-4" /> Add service card</button>
      </Section>

      {/* ---- Skills ---- */}
      <Section title="🛠 Skills & Tools">
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Kicker"><input className={inputCls} value={c.skills.kicker} onChange={(e) => set((x) => ({ ...x, skills: { ...x.skills, kicker: e.target.value } }))} /></Field>
          <Field label="Title"><input className={inputCls} value={c.skills.title} onChange={(e) => set((x) => ({ ...x, skills: { ...x.skills, title: e.target.value } }))} /></Field>
        </div>
        <Field label="Subtitle"><textarea rows={2} className={`${inputCls} resize-none`} value={c.skills.subtitle} onChange={(e) => set((x) => ({ ...x, skills: { ...x.skills, subtitle: e.target.value } }))} /></Field>
        <div className="space-y-2">
          {c.skills.items.map((s, i) => (
            <div key={i} className="flex flex-wrap items-center gap-2">
              <input className={`${inputCls} max-w-[170px]`} placeholder="Name" value={s.name} onChange={(e) => set((x) => { const a = [...x.skills.items]; a[i] = { ...a[i], name: e.target.value }; return {...x,skills:{...x.skills,items:a}};})}/>
              <select className={`${inputCls} max-w-[150px]`} value={s.icon} onChange={(e) => set((x) => { const a = [...x.skills.items]; a[i] = { ...a[i], icon: e.target.value }; return {...x,skills:{...x.skills,items:a}};})}>
                {SKILL_ICON_OPTIONS.map((o) => <option key={o} value={o}>{o}</option>)}
              </select>
              <input className={`${inputCls} max-w-[150px]`} placeholder="r,g,b" value={s.rgb} onChange={(e) => set((x) => { const a = [...x.skills.items]; a[i] = { ...a[i], rgb: e.target.value }; return {...x,skills:{...x.skills,items:a}};})}/>
              <span className="h-6 w-6 rounded-md border border-white/20" style={{ background: `rgb(${s.rgb})` }} />
              <RowControls
                onUp={() => set((x) => ({ ...x, skills: { ...x.skills, items: move(x.skills.items, i, -1) } }))}
                onDown={() => set((x) => ({ ...x, skills: { ...x.skills, items: move(x.skills.items, i, 1) } }))}
                onDelete={() => set((x) => ({ ...x, skills: { ...x.skills, items: x.skills.items.filter((_, j) => j !== i) } }))} />
            </div>
          ))}
        </div>
        <button type="button" onClick={() => set((x) => ({ ...x, skills: { ...x.skills, items: [...x.skills.items, { name: "New Skill", icon: "code", rgb: "52,211,153" }] } }))}
          className="rounded-lg border border-cyan-400/40 bg-cyan-400/10 px-4 py-2 text-sm font-semibold text-cyan-200 transition hover:bg-cyan-400/20">+ Add skill</button>
      </Section>

      {/* ---- Experience ---- */}
      <Section title="🎓 Experience & Education">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Kicker"><input className={inputCls} value={c.experience.kicker} onChange={(e) => set((x) => ({ ...x, experience: { ...x.experience, kicker: e.target.value } }))} /></Field>
          <Field label="Title part 1"><input className={inputCls} value={c.experience.titleA} onChange={(e) => set((x) => ({ ...x, experience: { ...x.experience, titleA: e.target.value } }))} /></Field>
          <Field label="Title part 2 (gradient)"><input className={inputCls} value={c.experience.titleB} onChange={(e) => set((x) => ({ ...x, experience: { ...x.experience, titleB: e.target.value } }))} /></Field>
          <Field label="Subtitle"><input className={inputCls} value={c.experience.subtitle} onChange={(e) => set((x) => ({ ...x, experience: { ...x.experience, subtitle: e.target.value } }))} /></Field>
          <Field label="Footer text"><input className={inputCls} value={c.experience.footer} onChange={(e) => set((x) => ({ ...x, experience: { ...x.experience, footer: e.target.value } }))} /></Field>
          <Field label="Footer accent"><input className={inputCls} value={c.experience.footerAccent} onChange={(e) => set((x) => ({ ...x, experience: { ...x.experience, footerAccent: e.target.value } }))} /></Field>
        </div>
        {c.experience.items.map((it, i) => (
          <div key={i} className="space-y-3 rounded-2xl border border-white/[0.08] bg-black/20 p-4">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-slate-200">Entry {i + 1}</span><span className="flex-1" />
              <RowControls
                onUp={() => set((x) => ({ ...x, experience: { ...x.experience, items: move(x.experience.items, i, -1) } }))}
                onDown={() => set((x) => ({ ...x, experience: { ...x.experience, items: move(x.experience.items, i, 1) } }))}
                onDelete={() => set((x) => ({ ...x, experience: { ...x.experience, items: x.experience.items.filter((_, j) => j !== i) } }))} />
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="Badge type"><input className={inputCls} value={it.type} onChange={(e) => set((x) => { const a = [...x.experience.items]; a[i] = { ...a[i], type: e.target.value }; return {...x,experience:{...x.experience,items:a}};})}/></Field>
              <Field label="Date"><input className={inputCls} value={it.date} onChange={(e) => set((x) => { const a = [...x.experience.items]; a[i] = { ...a[i], date: e.target.value }; return {...x,experience:{...x.experience,items:a}};})}/></Field>
              <Field label="Location"><input className={inputCls} value={it.location} onChange={(e) => set((x) => { const a = [...x.experience.items]; a[i] = { ...a[i], location: e.target.value }; return {...x,experience:{...x.experience,items:a}};})}/></Field>
            </div>
            <Field label="Title"><input className={inputCls} value={it.title} onChange={(e) => set((x) => { const a = [...x.experience.items]; a[i] = { ...a[i], title: e.target.value }; return {...x,experience:{...x.experience,items:a}};})}/></Field>
            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="Organization"><input className={inputCls} value={it.organization} onChange={(e) => set((x) => { const a = [...x.experience.items]; a[i] = { ...a[i], organization: e.target.value }; return {...x,experience:{...x.experience,items:a}};})}/></Field>
              <Field label="Color">
                <select className={inputCls} value={it.color} onChange={(e) => set((x) => { const a = [...x.experience.items]; a[i] = { ...a[i], color: e.target.value }; return {...x,experience:{...x.experience,items:a}};})}>
                  <option>emerald</option><option>cyan</option><option>violet</option>
                </select>
              </Field>
              <Field label="Icon">
                <select className={inputCls} value={it.icon} onChange={(e) => set((x) => { const a = [...x.experience.items]; a[i] = { ...a[i], icon: e.target.value }; return {...x,experience:{...x.experience,items:a}};})}>
                  {EXP_ICON_OPTIONS.map((o) => <option key={o} value={o}>{o}</option>)}
                </select>
              </Field>
            </div>
            <Field label="Description (education style)"><textarea rows={2} className={`${inputCls} resize-none`} value={it.description} onChange={(e) => set((x) => { const a = [...x.experience.items]; a[i] = { ...a[i], description: e.target.value }; return {...x,experience:{...x.experience,items:a}};})}/></Field>
            <Field label="Bullet details (one per line)"><textarea rows={3} className={`${inputCls} resize-none`} value={it.details.join("\n")} onChange={(e) => set((x) => { const a = [...x.experience.items]; a[i] = { ...a[i], details: lines(e.target.value) }; return {...x,experience:{...x.experience,items:a}};})}/></Field>
            <Field label="Technologies (comma separated)"><input className={inputCls} value={it.technologies.join(", ")} onChange={(e) => set((x) => { const a = [...x.experience.items]; a[i] = { ...a[i], technologies: comma(e.target.value) }; return {...x,experience:{...x.experience,items:a}};})}/></Field>
          </div>
        ))}
        <button type="button" onClick={() => set((x) => ({ ...x, experience: { ...x.experience, items: [...x.experience.items, { type: "WORK EXPERIENCE", title: "New Role", organization: "", date: "", location: "", description: "", details: [], technologies: [], color: "emerald", icon: "briefcase" }] } }))}
          className="rounded-lg border border-cyan-400/40 bg-cyan-400/10 px-4 py-2 text-sm font-semibold text-cyan-200 transition hover:bg-cyan-400/20">+ Add entry</button>
      </Section>

      {/* ---- Contact ---- */}
      <Section title="✉️ Contact">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Email"><input className={inputCls} value={c.contact.email} onChange={(e) => set((x) => ({ ...x, contact: { ...x.contact, email: e.target.value } }))} /></Field>
          <Field label="Location"><input className={inputCls} value={c.contact.location} onChange={(e) => set((x) => ({ ...x, contact: { ...x.contact, location: e.target.value } }))} /></Field>
          <Field label="Kicker"><input className={inputCls} value={c.contact.kicker} onChange={(e) => set((x) => ({ ...x, contact: { ...x.contact, kicker: e.target.value } }))} /></Field>
          <Field label="Title part 1"><input className={inputCls} value={c.contact.titleA} onChange={(e) => set((x) => ({ ...x, contact: { ...x.contact, titleA: e.target.value } }))} /></Field>
          <Field label="Title part 2 (gradient)"><input className={inputCls} value={c.contact.titleB} onChange={(e) => set((x) => ({ ...x, contact: { ...x.contact, titleB: e.target.value } }))} /></Field>
          <Field label="Button text"><input className={inputCls} value={c.contact.button} onChange={(e) => set((x) => ({ ...x, contact: { ...x.contact, button: e.target.value } }))} /></Field>
        </div>
        <Field label="Subtitle"><textarea rows={2} className={`${inputCls} resize-none`} value={c.contact.subtitle} onChange={(e) => set((x) => ({ ...x, contact: { ...x.contact, subtitle: e.target.value } }))} /></Field>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Form title"><input className={inputCls} value={c.contact.formTitle} onChange={(e) => set((x) => ({ ...x, contact: { ...x.contact, formTitle: e.target.value } }))} /></Field>
          <Field label="Form subtitle"><input className={inputCls} value={c.contact.formSubtitle} onChange={(e) => set((x) => ({ ...x, contact: { ...x.contact, formSubtitle: e.target.value } }))} /></Field>
          <Field label="Name label"><input className={inputCls} value={c.contact.nameLabel} onChange={(e) => set((x) => ({ ...x, contact: { ...x.contact, nameLabel: e.target.value } }))} /></Field>
          <Field label="Email label"><input className={inputCls} value={c.contact.emailLabel} onChange={(e) => set((x) => ({ ...x, contact: { ...x.contact, emailLabel: e.target.value } }))} /></Field>
          <Field label="Message label"><input className={inputCls} value={c.contact.messageLabel} onChange={(e) => set((x) => ({ ...x, contact: { ...x.contact, messageLabel: e.target.value } }))} /></Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Name placeholder"><input className={inputCls} value={c.contact.namePlaceholder} onChange={(e) => set((x) => ({ ...x, contact: { ...x.contact, namePlaceholder: e.target.value } }))} /></Field>
          <Field label="Email placeholder"><input className={inputCls} value={c.contact.emailPlaceholder} onChange={(e) => set((x) => ({ ...x, contact: { ...x.contact, emailPlaceholder: e.target.value } }))} /></Field>
          <Field label="Message placeholder"><input className={inputCls} value={c.contact.messagePlaceholder} onChange={(e) => set((x) => ({ ...x, contact: { ...x.contact, messagePlaceholder: e.target.value } }))} /></Field>
        </div>
      </Section>

      {error && <p className="rounded-xl border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm text-red-300">{error}</p>}

      <ConfirmDialog
        open={confirmReset}
        title="Reset all site content?"
        description="All custom homepage content will be deleted and the built-in defaults restored. This applies immediately to the live site and cannot be undone."
        confirmLabel="Reset everything"
        onCancel={() => setConfirmReset(false)}
        onConfirm={resetToDefaults}
      />
    </div>
  );
}
