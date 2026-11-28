import { io } from "next/cache";
import Link from "next/link";
import { Download, ExternalLink, FileText, X } from "lucide-react";
import { getCurrentResume } from "@/lib/resume";
import PrintButton from "./print-button";

export const instant = false;

export default async function ResumePage() {
  await io();
  const resume = await getCurrentResume().catch(() => null);
  const pdfUrl = resume ? "/api/resume/preview" : "/resume.pdf";
  const downloadUrl = resume ? "/api/resume/download" : "/resume.pdf";

  return (
    <main className="flex h-dvh flex-col overflow-hidden bg-[radial-gradient(ellipse_at_top,_rgba(16,185,129,0.12),_transparent_42%),#050b12] text-slate-100 print:block print:h-auto print:overflow-visible print:bg-white">
      <header className="relative z-10 mx-3 mt-3 flex shrink-0 flex-wrap items-center justify-between gap-4 overflow-hidden rounded-2xl border border-white/[0.14] bg-slate-950/55 px-4 py-3 shadow-[0_12px_40px_rgba(0,0,0,0.32)] backdrop-blur-2xl backdrop-saturate-150 sm:mx-5 sm:mt-4 sm:px-5 print:hidden">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-emerald-300/[0.08] via-transparent to-cyan-300/[0.08]"
        />
        <div className="relative z-10 flex min-w-0 items-center gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-emerald-200/15 bg-gradient-to-br from-emerald-300/15 to-cyan-300/[0.08] text-emerald-200 shadow-inner shadow-white/[0.04]">
            <FileText aria-hidden="true" className="size-5" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <p className="text-sm font-semibold tracking-tight text-white sm:text-base">
                Resume Preview
              </p>
              <span className="rounded-full border border-emerald-200/15 bg-emerald-300/[0.08] px-2 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-[0.14em] text-emerald-200/90">
                PDF
              </span>
            </div>
            <p className="mt-0.5 hidden text-xs text-slate-400 sm:block">
              View the full document or save a copy.
            </p>
          </div>
        </div>
        <div className="relative z-10 flex items-center gap-1.5 rounded-xl border border-white/[0.08] bg-black/20 p-1.5 shadow-inner shadow-black/20 sm:gap-2">
          <PrintButton />
          <a
            className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-gradient-to-r from-emerald-300 to-cyan-300 px-3.5 py-2 text-sm font-bold text-slate-950 shadow-lg shadow-emerald-950/20 transition hover:-translate-y-0.5 hover:from-emerald-200 hover:to-cyan-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-200 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950 sm:px-4"
            download={!resume ? "Sheikh-Hamim-Islam-Raju-Resume.pdf" : undefined}
            href={downloadUrl}
          >
            <Download aria-hidden="true" className="size-4" />
            <span className="hidden sm:inline">Download PDF</span>
            <span className="sm:hidden">Download</span>
          </a>
          <a
            aria-label="Open PDF in a new tab"
            className="grid size-10 place-items-center rounded-lg border border-white/10 bg-white/[0.04] text-slate-300 transition hover:border-white/20 hover:bg-white/[0.08] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
            href={pdfUrl}
            rel="noreferrer"
            target="_blank"
            title="Open PDF in a new tab"
          >
            <ExternalLink aria-hidden="true" className="size-4" />
          </a>
          <span aria-hidden="true" className="mx-0.5 h-6 w-px bg-white/10" />
          <Link
            aria-label="Close resume preview and return to the portfolio"
            className="grid size-10 place-items-center rounded-lg border border-white/10 bg-white/[0.04] text-slate-300 transition hover:border-rose-300/35 hover:bg-rose-300/10 hover:text-rose-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-300/70"
            href="/"
            title="Close preview"
          >
            <X aria-hidden="true" className="size-5" />
          </Link>
        </div>
      </header>

      <section
        aria-label="Resume PDF preview"
        className="flex min-h-0 flex-1 flex-col print:block print:h-screen"
      >
        <iframe
          className="min-h-0 w-full flex-1 border-0 bg-white print:h-screen print:flex-none"
          id="resume-pdf-preview"
          src={`${pdfUrl}#toolbar=0&navpanes=0&scrollbar=0`}
          title="Sheikh Hamim Islam Raju resume PDF"
        />
      </section>
    </main>
  );
}
