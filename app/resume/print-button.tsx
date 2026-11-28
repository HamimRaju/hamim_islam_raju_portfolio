"use client";

import { Printer } from "lucide-react";

export default function PrintButton() {
  return (
    <button
      className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-white/10 px-4 py-2 text-sm font-semibold text-slate-200 transition hover:border-emerald-300/30 hover:bg-emerald-300/[0.06] hover:text-emerald-100 print:hidden"
      onClick={() => window.print()}
      type="button"
    >
      <Printer aria-hidden="true" className="size-4" />
      Print
    </button>
  );
}
