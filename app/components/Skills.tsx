"use client";

import { useEffect, useRef, useState } from "react";
import type { CSSProperties, PointerEvent } from "react";
import {
  Atom,
  Braces,
  Coffee,
  FileCode2,
  GitBranch,
  GitFork,
  Layers,
  ShieldCheck,
  Terminal,
  Triangle,
  Wind,
  Zap,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
/* ==========================================================================
   1. DATA  (the 10 tech-stack cards; heading text still comes from the
   CMS content prop, card list/order/icons are fixed to the design)
   rgb = brand accent as "r,g,b" (tinted on the dark card face)
   ========================================================================== */

import { defaultContent } from "@/lib/content";
import type { SiteContent } from "@/lib/content";

type ArchCard = {
  category: string;
  title: string;
  subtitle: string;
  rgb: string;
  accent: string;
  /** Small-screen label + big mark (shown below xl) */
  mobileLabel: string;
  mobileMark: string;
  /** Extra classes on the icon wrapper (e.g. yellow chip behind the JS logo) */
  iconChipClass?: string;
  iconTextClass?: string;
  icon: React.ReactNode;
};

const ARCH_CARDS: ArchCard[] = [
  {
    category: "BACKEND",
    title: "Java",
    subtitle: "OOP & Core",
    rgb: "185,28,28",
    accent: "#F87171",
    mobileLabel: "JVM",
    mobileMark: "Java",
    icon: (
      <svg viewBox="0 0 48 48" className="h-16 w-16" fill="none" aria-hidden="true">
        <path d="M18.5 34.5C18.5 34.5 16.5 35.8 19.9 36.2C24 36.7 26.1 36.6 30.6 35.7C30.6 35.7 31.8 36.4 33.4 37.1C23.3 41.4 10.6 36.8 18.5 34.5Z" fill="#FFFFFF" />
        <path d="M17.2 29.4C17.2 29.4 15 31 18.4 31.4C22.8 31.9 26.3 31.9 32.3 30.7C32.3 30.7 33.1 31.5 34.3 32C22.1 35.6 8.5 32.3 17.2 29.4Z" fill="#FFFFFF" />
        <path d="M26.5 21.1C29 24 25.8 26.6 25.8 26.6C25.8 26.6 32.2 23.3 29.3 19.2C26.6 15.4 24.5 13.5 35.8 7C35.8 7 18.1 11.4 26.5 21.1Z" fill="#FDE047" />
        <path d="M37.4 38.6C37.4 38.6 38.9 39.8 35.8 40.7C29.9 42.5 11.3 43 6.2 40.8C4.3 40 7.8 38.9 8.9 38.6C10.1 38.3 10.7 38.4 10.7 38.4C8.6 36.9 -2.8 41.3 5 42.6C26 46 43.3 41 37.4 38.6Z" fill="#FFFFFF" />
        <path d="M19.5 24.3C19.5 24.3 10.2 26.5 16.2 27.3C18.7 27.6 23.8 27.5 28.5 27.1C32.3 26.8 36.1 26.1 36.1 26.1C36.1 26.1 34.8 26.7 33.8 27.3C24.5 29.8 6.6 28.6 11.8 26.1C16.1 24 19.5 24.3 19.5 24.3Z" fill="#FFFFFF" />
        <path d="M36 32.8C45.4 27.9 41.1 23.2 38 23.8C37.3 23.9 37 24.1 37 24.1C37 24.1 37.4 23.4 38.3 23.1C42.8 21.5 46.2 27.8 36.8 32.9C36.8 32.9 36.4 33 36 32.8Z" fill="#FFFFFF" />
        <path d="M29.4 4C29.4 4 34.5 9.1 24.5 17C16.5 23.3 22.7 26.9 24.5 31C19.9 26.8 16.5 23.2 18.8 19.8C22.2 14.8 31.5 12.4 29.4 4Z" fill="#FDE047" />
      </svg>
    ),
  },
  {
    category: "SCRIPTING",
    title: "Python",
    subtitle: "APIs & Logic",
    rgb: "43,91,132",
    accent: "#FFD43B",
    mobileLabel: "PY",
    mobileMark: "Py",
    icon: (
      <svg viewBox="0 0 48 48" className="h-16 w-16" fill="none" aria-hidden="true">
        <path d="M23.8 6C14.7 6 15.3 9.9 15.3 9.9L15.3 14H24V15.3H11.8C11.8 15.3 6 14.6 6 23.8C6 33 11.1 32.7 11.1 32.7H14.1V28.4C14.1 28.4 13.9 23.3 19.1 23.3H27.7C27.7 23.3 32.5 23.4 32.5 18.7V10.8C32.5 10.8 33.2 6 23.8 6ZM19 8.8C19.9 8.8 20.6 9.5 20.6 10.4C20.6 11.3 19.9 12 19 12C18.1 12 17.4 11.3 17.4 10.4C17.4 9.5 18.1 8.8 19 8.8Z" fill="#FFFFFF" />
        <path d="M24.2 42C33.3 42 32.7 38.1 32.7 38.1L32.7 34H24V32.7H36.2C36.2 32.7 42 33.4 42 24.2C42 15 36.9 15.3 36.9 15.3H33.9V19.6C33.9 19.6 34.1 24.7 28.9 24.7H20.3C20.3 24.7 15.5 24.6 15.5 29.3V37.2C15.5 37.2 14.8 42 24.2 42ZM29 39.2C28.1 39.2 27.4 38.5 27.4 37.6C27.4 36.7 28.1 36 29 36C29.9 36 30.6 36.7 30.6 37.6C30.6 38.5 29.9 39.2 29 39.2Z" fill="#FFD43B" />
      </svg>
    ),
  },
  {
    category: "VERSIONING",
    title: "Git",
    subtitle: "Branch & Merge",
    rgb: "217,59,30",
    accent: "#FF7A59",
    mobileLabel: "VCS",
    mobileMark: "Git",
    iconTextClass: "text-[#FF7A59]",
    icon: (
      <svg viewBox="0 0 48 48" className="h-16 w-16" fill="none" aria-hidden="true">
        <path d="M42.8 22.1L25.9 5.2C24.8 4.1 23.1 4.1 22 5.2L18.5 8.7L23 13.2C24 12.8 25.2 13.1 26 13.9C26.8 14.7 27.1 15.9 26.7 16.9L31 21.2C32 20.8 33.2 21.1 34 21.9C35.1 23 35.1 24.8 34 25.9C32.9 27 31.1 27 30 25.9C29.1 25 28.9 23.7 29.3 22.6L25.3 18.6V29.1C25.6 29.2 25.8 29.4 26 29.6C27.1 30.7 27.1 32.5 26 33.6C24.9 34.7 23.1 34.7 22 33.6C20.9 32.5 20.9 30.7 22 29.6C22.3 29.3 22.6 29.1 22.9 29V18.4C22.6 18.3 22.3 18.1 22 17.8C21.1 16.9 20.9 15.6 21.3 14.5L16.9 10.1L5.2 21.8C4.1 22.9 4.1 24.6 5.2 25.7L22.1 42.6C23.2 43.7 24.9 43.7 26 42.6L42.8 25.8C43.9 24.8 43.9 23.1 42.8 22.1Z" fill="currentColor" />
      </svg>
    ),
  },
  {
    category: "WORKFLOW",
    title: "GitHub",
    subtitle: "PRs & CI/CD",
    rgb: "148,163,184",
    accent: "#E2E8F0",
    mobileLabel: "GIT",
    mobileMark: "GH",
    iconTextClass: "text-white",
    icon: (
      <svg viewBox="0 0 48 48" className="h-16 w-16" fill="currentColor" aria-hidden="true">
        <path fillRule="evenodd" clipRule="evenodd" d="M24 6C14.06 6 6 14.06 6 24C6 31.95 11.16 38.69 18.31 41.07C19.21 41.24 19.54 40.68 19.54 40.2C19.54 39.77 19.52 38.64 19.52 37.14C14.51 38.23 13.45 34.72 13.45 34.72C12.63 32.64 11.45 32.09 11.45 32.09C9.82 30.98 11.57 31 11.57 31C13.38 31.13 14.33 32.86 14.33 32.86C15.94 35.61 18.54 34.82 19.57 34.35C19.73 33.19 20.2 32.39 20.71 31.94C16.71 31.49 12.51 29.94 12.51 23.04C12.51 21.07 13.21 19.47 14.37 18.21C14.18 17.75 13.56 15.91 14.54 13.42C14.54 13.42 16.06 12.93 19.5 15.26C20.94 14.86 22.48 14.66 24.02 14.65C25.56 14.66 27.1 14.86 28.54 15.26C31.98 12.93 33.49 13.42 33.49 13.42C34.48 15.91 33.86 17.75 33.67 18.21C34.83 19.47 35.53 21.07 35.53 23.04C35.53 29.96 31.32 31.48 27.31 31.93C27.95 32.48 28.52 33.57 28.52 35.24C28.52 37.63 28.5 39.56 28.5 40.2C28.5 40.68 28.82 41.25 29.74 41.07C36.85 38.69 42 31.95 42 24C42 14.06 33.94 6 24 6Z" />
      </svg>
    ),
  },
  {
    category: "FULL-STACK",
    title: "MERN Stack",
    subtitle: "End-to-End Apps",
    rgb: "0,104,74",
    accent: "#00ED64",
    mobileLabel: "FULL",
    mobileMark: "MERN",
    icon: (
      <span className="grid h-20 w-20 grid-cols-2 items-center justify-items-center gap-1">
        <svg viewBox="0 0 24 24" className="h-9 w-9" fill="none" aria-hidden="true">
          <path d="M12 2C12 2 7 7.8 7 13.5C7 17.5 9.8 20.3 11.4 21.1V22.5H12.6V21.1C14.2 20.3 17 17.5 17 13.5C17 7.8 12 2 12 2Z" fill="#00ED64" />
          <path d="M12 3.2V20.5" stroke="#062016" strokeWidth="1.2" strokeLinecap="round" />
        </svg>
        <span className="flex h-9 w-9 items-center justify-center rounded-sm border border-emerald-400/40 text-[10px] font-bold text-emerald-300">
          EX
        </span>
        <svg viewBox="0 0 24 24" className="h-9 w-9" fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="2" fill="#61DAFB" />
          <ellipse cx="12" cy="12" rx="9" ry="3.5" stroke="#61DAFB" strokeWidth="1.3" />
          <ellipse cx="12" cy="12" rx="9" ry="3.5" transform="rotate(60 12 12)" stroke="#61DAFB" strokeWidth="1.3" />
          <ellipse cx="12" cy="12" rx="9" ry="3.5" transform="rotate(120 12 12)" stroke="#61DAFB" strokeWidth="1.3" />
        </svg>
        <svg viewBox="0 0 24 24" className="h-9 w-9" fill="none" aria-hidden="true">
          <path d="M12 2.5L20 7.2V16.8L12 21.5L4 16.8V7.2L12 2.5Z" stroke="#00ED64" strokeWidth="1.8" fill="#00ED64" fillOpacity="0.15" />
          <text x="12" y="15" textAnchor="middle" fontSize="8" fontWeight="700" fill="#FFFFFF">JS</text>
        </svg>
      </span>
    ),
  },
  {
    category: "UI LIBRARY",
    title: "React",
    subtitle: "Component-Driven",
    rgb: "97,218,251",
    accent: "#61DAFB",
    mobileLabel: "UI",
    mobileMark: "React",
    icon: (
      <svg viewBox="0 0 48 48" className="h-16 w-16" fill="none" aria-hidden="true">
        <circle cx="24" cy="24" r="3.2" fill="#61DAFB" />
        <ellipse cx="24" cy="24" rx="18" ry="7" stroke="#61DAFB" strokeWidth="2.4" />
        <ellipse cx="24" cy="24" rx="18" ry="7" transform="rotate(60 24 24)" stroke="#61DAFB" strokeWidth="2.4" />
        <ellipse cx="24" cy="24" rx="18" ry="7" transform="rotate(120 24 24)" stroke="#61DAFB" strokeWidth="2.4" />
      </svg>
    ),
  },
  {
    category: "FRAMEWORK",
    title: "Next.js",
    subtitle: "Full-Stack React",
    rgb: "226,232,240",
    accent: "#E2E8F0",
    mobileLabel: "NEXT",
    mobileMark: "Next.js",
    icon: (
      <svg viewBox="0 0 48 48" className="h-16 w-16" fill="none" aria-hidden="true">
        <circle cx="24" cy="24" r="20" fill="#FFFFFF" />
        <path d="M17 33V15.5L31 32.5V15" stroke="#0A0A0A" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    category: "TYPE-SAFE",
    title: "TypeScript",
    subtitle: "Strict Interfaces",
    rgb: "49,120,198",
    accent: "#60A5FA",
    mobileLabel: "TYPES",
    mobileMark: "TS",
    iconTextClass: "text-white",
    icon: (
      <svg viewBox="0 0 48 48" className="h-16 w-16" fill="none" aria-hidden="true">
        <rect x="4" y="4" width="40" height="40" rx="6" fill="#FFFFFF" fillOpacity="0.16" stroke="#FFFFFF" strokeWidth="2" />
        <path d="M13 22H25M19 22V37" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" />
        <path d="M35.5 24.5C35.5 24.5 34.2 22.8 31.6 22.8C29 22.8 27.6 24.2 27.6 25.8C27.6 27.8 29.4 28.5 31.9 29.4C34.4 30.3 36.2 31.2 36.2 33.7C36.2 36.2 34.1 37.5 31.4 37.5C28.5 37.5 26.8 35.8 26.8 35.8" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    category: "ES6+ CORE",
    title: "JavaScript",
    subtitle: "Async & DOM",
    rgb: "247,223,30",
    accent: "#FDE047",
    mobileLabel: "ES6+",
    mobileMark: "JS",
    iconChipClass: "rounded-lg bg-[#F7DF1E] p-1",
    icon: (
      <svg viewBox="0 0 48 48" className="h-14 w-14" fill="none" aria-hidden="true">
        <rect x="4" y="4" width="40" height="40" rx="6" fill="#18181B" fillOpacity="0.1" stroke="#18181B" strokeWidth="2" />
        <path d="M22.5 22V33.5C22.5 36.2 20.8 37.5 18.4 37.5C16.5 37.5 15.2 36.5 14.5 35.3" stroke="#18181B" strokeWidth="3.2" strokeLinecap="round" />
        <path d="M35.5 24.5C35.5 24.5 34.2 22.8 31.6 22.8C29 22.8 27.6 24.2 27.6 25.8C27.6 27.8 29.4 28.5 31.9 29.4C34.4 30.3 36.2 31.2 36.2 33.7C36.2 36.2 34.1 37.5 31.4 37.5C28.5 37.5 26.8 35.8 26.8 35.8" stroke="#18181B" strokeWidth="3.2" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    category: "STYLING",
    title: "Tailwind CSS",
    subtitle: "Responsive UI",
    rgb: "3,105,161",
    accent: "#7DD3FC",
    mobileLabel: "CSS",
    mobileMark: "TW",
    icon: (
      <svg viewBox="0 0 48 48" className="h-16 w-16" fill="none" aria-hidden="true">
        <path fillRule="evenodd" clipRule="evenodd" d="M24 12C17.6 12 13.6 15.2 12 21.6C14.4 18.4 17.2 17.2 20.4 18C22.226 18.456 23.53 19.78 24.974 21.246C27.326 23.634 30.05 26.4 36 26.4C42.4 26.4 46.4 23.2 48 16.8C45.6 20 42.8 21.2 39.6 20.4C37.774 19.944 36.47 18.62 35.026 17.154C32.674 14.766 29.95 12 24 12ZM12 26.4C5.6 26.4 1.6 29.6 0 36C2.4 32.8 5.2 31.6 8.4 32.4C10.226 32.856 11.53 34.18 12.974 35.646C15.326 38.034 18.05 40.8 24 40.8C30.4 40.8 34.4 37.6 36 31.2C33.6 34.4 30.8 35.6 27.6 34.8C25.774 34.344 24.47 33.02 23.026 31.554C20.674 29.166 17.95 26.4 12 26.4Z" fill="#7DD3FC" />
      </svg>
    ),
  },
  {
    category: "UI SYSTEM",
    title: "HeroUI",
    subtitle: "React UI Kit",
    rgb: "0,111,238",
    accent: "#60A5FA",
    mobileLabel: "UI",
    mobileMark: "H",
    icon: (
      <svg viewBox="0 0 48 48" className="h-16 w-16" fill="none" aria-hidden="true">
        <rect x="6" y="6" width="36" height="36" rx="10" fill="#006FEE" />
        <path d="M16 15V33M32 15V33M16 24H32" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" />
        <circle cx="32" cy="15" r="2.5" fill="#7DD3FC" />
      </svg>
    ),
  },
  {
    category: "SECURITY",
    title: "Better Auth",
    subtitle: "OAuth & Sessions",
    rgb: "129,140,248",
    accent: "#A5B4FC",
    mobileLabel: "AUTH",
    mobileMark: "BA",
    iconTextClass: "text-white",
    icon: (
      <svg viewBox="0 0 48 48" className="h-16 w-16" fill="none" aria-hidden="true">
        <rect x="7" y="7" width="34" height="34" rx="6" stroke="#FAFAFA" strokeWidth="2.2" />
        <path d="M16 14H25C28.3 14 30.5 15.8 30.5 18.6C30.5 20.6 29.2 22.1 27.3 22.7C29.7 23.3 31.3 25.1 31.3 27.6C31.3 30.8 28.8 33 25.2 33H16V14Z" stroke="#FAFAFA" strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M16 23H25.2" stroke="#FAFAFA" strokeWidth="2.5" />
      </svg>
    ),
  },
];

// Portrait letters, from the given design
const CODE_WORDS = [
  "const", "dev", "MERN", "import", "TypeScript", "from", "core", "async",
  "function", "buildUI", "tailwind", "hero", "return", "<BetterAuth>",
  "git.commit()", "</BetterAuth>", "python", "java", "js", "node",
  "react", "express", "mongo", "github", "ui", "stack",
];

/* ==========================================================================
   2. HOOKS
   ========================================================================== */

// Returns `visible = true` once the element has scrolled into view (once only)
function useInView<T extends HTMLElement>(threshold = 0.1) {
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
   3. RAINDROP LETTER PORTRAIT (canvas behind the arch)
   --------------------------------------------------------------------------
   Letters fall into a portrait silhouette once, then stop completely —
   no idle animation loop. Mouse repulsion only runs on fine pointers,
   only while the canvas is actually on screen. Reduced-motion users get
   one static frame. One canvas for the whole page (desktop only).
   ========================================================================== */

// Grayscale portrait map (hex digits 0–f = darkness), one string per row.
const FACE_MAP = [
  "67766677778888899898899899888899999866777777777777776666665522111011343255554444444334343333332322222221111111",
  "55555555556666666666666666666666666554444444444434433344333322111001343255555544444444444343333332222222222222",
  "77777766667667767777666766666666556544444444333444443333333222110000243244444444444444444444333333322222222222",
  "aaaaaaaaaabbaaaa9aaa999889999988877745666665556555555444333412110100243144444444444333344444334333332332233333",
  "aaaabaaabbaaaaabbbabbaaaaaaaaa999897358abcbbcbb9abcddccca99942000000243145444444444333333333323334333333333333",
  "bbbbbbbbbaaaaaabbbbbbabbbaaa9999a9aaaceffffffffffffffefffffeec731000243255555555554444443333323333232223333333",
  "bbbbbbbbbbabbbbbbbbbbbaaaaa977acdeeffffffffffffffffffffffeeeeefedb51133255555555555555454444433333332223222223",
  "bbbbbbbbbbbbbbaaabaaaaaaa9999adeeeeeeeeffffffefffffffffffffffeeeeffd974146555555555555455444444444443332332223",
  "bbbbbbbbbbbbbbababbabbbaa9bdeffefeeeeffffffffffffffeffffffefffeeffefffea75565555555555555455445555444443433433",
  "cccbbbbbbbbbbbabbbbbbabbabeffeeefffffffffffffffffffffeffffeffffeeffeeeefeb656655555655555555555555444444444444",
  "dcccbccbbbbbbbaabbbbbabbcdfffeffffffffffffffffffffffffffffffffffffffffffeefffffeefc66666655666665565555555445444455444",
  "dccccccbbbbbbaaaaaaaaaabdeeefffffffffffffffffffffffffffffffffffffefffffeeefe8566666666666666555555555455555555",
  "ccccccbbbbbbbbbaaaaaaabdeeeefffffffffffffffffffffffffffffffffffffffffffeffefd666665665666666665655555555566565",
  "ccccccbcbabbbbaabbbbbbcdeeeffffffffffffffffffffffffffffffffffffffffffffffffffc76666665666666666666546555666665",
  "6666666666666666666668cfffffffffffffffeeeeffffffffffffffffffffffffffffffffffffb5667666666666666656655556667766",
  "445555554444445544555afffffffffffeedeeeefeeeeeeffeedcdccbbcbbbbbcceeffffffefffe5455555666666667767766666677676",
  "888888888888888888879efffffffedcbbbbbbbbbcbbaaa998877777777888889abdfffffffffffc444544545555556667666666677777",
  "ccbbbbbbbcccbcccbbbadfffffedb987777776766666665556666666666777889999cdeffffffeefb56656556554455454444444555667",
  "bbbbbbbbbccbbbbaaaabfffffeb976556666665434444445555556665556666778888abbcdefffeef97767777666666675555444454454",
  "bbccbccbcccbcbbbabceffffeeb8654445445443233344355444444555565566667889999abeefeefc6667677777787876766666666665",
  "ccccccbccbbbbbbabcbeeefedcb76554444444444333444344444444555656666667778899aceeeeee8667777777777877766666777776",
  "cccccccccbccbbbbbbbfeeedbbb87555554444443344444444444444455566666677788888acddeeee8677777777777877666677777776",
  "ccccccccccbbaabbcacfeddccbba76555544444444444444444444455566666777788889ccdeeee9676777677777777677777777766",
  "cccccccccbaaaababbbeeddcdbba66555544444433333333444444433344455566677888889abcdeefa677776677777767777777777676",
  "bbcccbccbabbbbabbabeeddddb965555554444433221122233333333333344444556778889989abddfb667776667767677667776777776",
  "cccccbbaabbbbaaaaaadeddcdb766555555765554444444444443344444467778889abbb989999addec666666667776777666766766777",
  "bbccba9aaaaaaabbabacedddeb66655568adddeeededcca7555555555569bdefffeeeeedca8999addec566666666676666767666667777",
  "55556666666655666668eedeeb6665559ccbaaaccdeeddca87756666779abcdddcaa99abbc99999ddec566665556666766666666667776",
  "66666655555555555555ceddec7655579987677789bcddcca876566689abcdeca99999999999889ddea444445555566676677777767667",
  "aa9aaaa9998899888887aedddd855555568aaacededbbddca76545679aaced9dcdeebbca988888aeef6344333333344444555556666667",
  "bbcccbbbbbbbabaaaaaaaceddda5554568abb86dffe75aba86554456899ab949eeec69cca87788adee4233344444444444344444445445",
  "ccccbbbbbbbba9baba9aaaeedeb55544566789888aa9a97765444556788888999aa99aaa9877789ddd9986344444444444444544555445",
  "ccccccbbbbbbb99b96776679dfb5544444455677777766444444445678876667777887777777789db7879c822334444554455666666567",
  "dccccccccbbbcba88cdc87647eb5554444444333444433344455544568886555565555555566788b867779b30111123444555544455567",
  "dddddccccbbccac7ab74225549a56544333333444443334455554444578886555555555555566889777667b30222222344444323345666",
  "dddddccccbbccab88735433786876543333333333333334554433223356678644344444445566787798766830122232322223555575677",
  "dddddccccccccabb585478ab73787654443333333333456423455445667756764444444445567798568a84200001122233445655675678",
  "dddddccdccccbabc67749b8432687765543333333456765679dedbaa9acdb9898655444456677897788962000000022344545765676688",
  "dddddcccccccbbccb56559648758777654433344456665568ab999aaaaaaa9889876655666787898996555100011122344445665676678",
  "dddcdccccbcccbcbca556543675787766555444565555555555667989aaaa9988876666777888898676786000112233444545765676688",
  "ccccccccbbbcbbbaab95554333568767666665665556666555555677666777888777766778888987876642111223344455555766676787",
  "66666666666556666666655545878866767766655666655566767777888988877777777678898972432222222223334444455666776899",
  "777777766666667776677777776579776677666556679ccbaa99999aaaaaabcdda98777788887963433333333333334333444554555676",
  "cccccccccbbbbbbabbbabaaaabaaa977677766655678888765554556566678898887778898888954555544444444455555555655555665",
  "dddddddddccdcccabcbbcbbbbbbbaa97667767666676544455676677777778777667889999889855555555455566666666666777767787",
  "ddddddedddddcdcaccccbbbbbbbaaaa87766777666665555556789aaa9998877677899999899a756655666555666666667767777877898",
  "eeeeeeeeddddddcbcdccbcbbbbbaaaaa877777776666555556677999999887777888899898998666666666666666666777767777877888",
  "eeeeeeeeedddddcbccccccbbbbbbbbbba87777776665555555666667777777777778988899986666666666666776677776777777888898",
  "eeefeeeeeddddddcbccccccbbbbbbbbb97998777777655554444444555556666777898999a866676666677777777777777788888998",
  "eefeeeeeeeeddddcbccccccbcbbbbbbaa679a987778776565555555666677667789a999aaa767776777777777777777878877888888998",
  "effeeefeeeedddddccbccccccbbbbbbba7668abaa988787666677778777877899a9aaaaa99777777777777777777777878887888889888",
  "fffeffeeeeeeeeddddccccccccbccbbbb766668abba998888888999999999aaaaaaaaaa999778788888788887888878888888888898899",
  "feeeeeeeeeeeeeeddddcccccccbbbbbbc766665679bbbaaaaaabbbbbbcbbbbbbabbaaa9999778888888888888898888889888999999999",
  "ffeeefeeeeeeddeeeeddddcdccccccbbb76555566678abbcccccccccccccccbbbbaaa99999766676777777777777777777777877888999",
  "ddeeddcccbbbbbaaa999888877766665566555556666779abcdcdddddccbbaa9aa99999989889988888888888888888888778877774367",
  "899987766666666666666666666667776665554556666666789abbbbbbaaa9999988888888889898999999999999999999999998888788",
  "aaa9999999aaaabaaaaaaaaaaaaaabaaa85555555555555554556899a9998889888888888899999999999999999999999999999999aa99",
  "feeeeeeeedeeedddddddcccccccccbbba465555555444455444444456777778888888888898999999999999a99aaa9999999999aaaaaaa",
  "fffeeeeeeeedededdddddcdcccccccbe5165554444444444555544555456777788887888894699999999aaaaaaaaaaaaaaaaaaaaaabaaa",
  "eeeeeeeeeeeddddddddddccccccccbea01655554444444455556666656778888777887888962c99aa9aaaaaaaaaaaaaaaaaaaaaaaabaaa",
  "eeeeeeeeeeeeededdddddcdccccccdf400145544444434445566666667888777777777878830ae999aa9aaaaabbaaaaaaaaaaaaabbaaab",
  "eeeeeefeeeeeeeeeededddddccccdde2000024444443344444555678888777766667777871003fda9aaaabbbbbbaaaaababbaabbbbbaab",
];

interface Particle {
  hx: number;
  hy: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  row: number;
  born: boolean;
  landed: boolean;
  ch: string;
  font: string;
  fill: string;
  trail: string;
}

function useRaindropPortrait(
  canvasRef: React.RefObject<HTMLCanvasElement | null>,
  stageRef: React.RefObject<HTMLElement | null>,
  words: string[],
  start: boolean,
  cssWidth: number,
  cssHeight: number
) {
  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage || !start || cssWidth < 10 || cssHeight < 10) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const finePointer = window.matchMedia("(pointer: fine)").matches;
    const rows = FACE_MAP.length;
    const faceCols = FACE_MAP[0].length;
    const sidePadCols = 13;
    const cols = faceCols + sidePadCols * 2;
    // DPR capped at 1.5: crisp enough for small letters, ~55% fewer pixels than 2x
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(cssWidth * dpr);
    canvas.height = Math.round(cssHeight * dpr);

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const cellW = cssWidth / cols;
    const cellH = cssHeight / rows;
    const fontPx = Math.max(6, cellW * 1.4);
    const wordList = words.length ? words : ["const", "return"];

    const particles: Particle[] = [];
    let wordIndex = 0;
    let currentWord = wordList[0];
    let wordCharPos = 0;

    for (let r = 0; r < rows; r++) {
      const rowStr = FACE_MAP[r];
      wordIndex = (r * 3) % wordList.length;
      currentWord = wordList[wordIndex];
      wordCharPos = 0;

      for (let c = 0; c < cols; c++) {
        const fc = c - sidePadCols;
        const inFace = fc >= 0 && fc < faceCols;

        let darkness = 0.1;
        if (inFace) {
          const raw = (parseInt(rowStr[fc] ?? "0", 16) || 0) / 15;
          darkness = Math.pow(Math.max(0, (raw - 0.18) / 0.82), 1.15);
        }

        const u = c / cols;
        const v = r / rows;
        const halfW = 0.25 + 0.27 * Math.pow(v, 0.72);
        const dx = (u - 0.5) / halfW;
        const dy = (v - 0.52) / 0.5;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const softFade = Math.pow(Math.max(0, 1 - dist / 1.24), 2.2);
        // Fade letters out near the canvas left/right edges so the ambient
        // field never forms a visible vertical line at the border
        const edgeT = Math.min(1, Math.min(u, 1 - u) / 0.1);
        const edgeFade = edgeT * edgeT * (3 - 2 * edgeT);
        const ambientSide = inFace ? 0.18 : 0.14;
        const alpha = Math.min(0.95, (ambientSide + darkness * 0.84) * softFade * edgeFade);

        if (alpha < 0.015) {
          if (wordCharPos > 0) {
            wordIndex = (wordIndex + 1) % wordList.length;
            currentWord = wordList[wordIndex];
            wordCharPos = 0;
          }
          continue;
        }

        const ch = currentWord[wordCharPos++];
        if (wordCharPos >= currentWord.length) {
          wordIndex = (wordIndex + 1) % wordList.length;
          currentWord = wordList[wordIndex];
          wordCharPos = 0;
        }

        // Precomputed colour: bright portrait core in pale cyan, edges in emerald
        const tint = darkness > 0.55 ? "165,243,252" : darkness > 0.25 ? "110,231,183" : "52,211,153";
        const hx = (c + 0.5) * cellW;
        const hy = (r + 0.5) * cellH;
        particles.push({
          hx,
          hy,
          x: hx,
          y: reduced ? hy : -24 - Math.random() * 60,
          vx: 0,
          vy: 0,
          row: r,
          born: reduced,
          landed: reduced,
          ch,
          font: `${darkness > 0.3 ? "700" : "400"} ${fontPx.toFixed(1)}px ui-monospace, monospace`,
          fill: `rgba(${tint},${alpha.toFixed(3)})`,
          trail: `rgba(${tint},${(alpha * 0.22).toFixed(3)})`,
        });
      }
    }

    // Bottom rows land first, building the portrait bottom-up
    const dropOrder = particles
      .map((p, idx) => ({ idx, score: rows - 1 - p.row + (Math.random() - 0.5) * 10 }))
      .sort((a, b) => a.score - b.score);

    const mouse = { x: -9999, y: -9999, active: false };
    let spawnedCount = reduced ? dropOrder.length : 0;
    let rafId: number | null = null;
    let inView = true;

    const renderFrame = () => {
      rafId = null;
      if (!inView) return; // paused off-screen; IO wakes us on re-entry

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cssWidth, cssHeight);
      ctx.textBaseline = "middle";
      ctx.textAlign = "center";

      let anyMoving = false;
      if (spawnedCount < dropOrder.length) {
        const dropsPerFrame = Math.max(24, Math.ceil(dropOrder.length / 70));
        const nextLimit = Math.min(dropOrder.length, spawnedCount + dropsPerFrame);
        for (let d = spawnedCount; d < nextLimit; d++) {
          const p = particles[dropOrder[d].idx];
          p.born = true;
          p.landed = false;
          p.x = p.hx + (Math.random() - 0.5) * 4;
          p.y = -18 - Math.random() * 48;
          p.vx = 0;
          p.vy = 2.6 + Math.random() * 1.6;
        }
        spawnedCount = nextLimit;
        anyMoving = true;
      }

      const radius = 115;
      const radiusSq = radius * radius;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (!p.born) continue;

        if (!p.landed) {
          p.vy = Math.min(7.8, p.vy + 0.16);
          p.y += p.vy;
          p.x += (p.hx - p.x) * 0.12;

          if (p.y >= p.hy) {
            p.y = p.hy;
            p.x = p.hx;
            p.vy = 0;
            p.landed = true;
          } else {
            anyMoving = true;
            ctx.strokeStyle = p.trail;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y - 4);
            ctx.lineTo(p.x, p.y - 14);
            ctx.stroke();
            ctx.font = p.font;
            ctx.fillStyle = p.fill;
            ctx.fillText(p.ch, p.x, p.y);
            continue;
          }
        }

        if (mouse.active) {
          const mdx = p.x - mouse.x;
          const mdy = p.y - mouse.y;
          const dSq = mdx * mdx + mdy * mdy;
          if (dSq < radiusSq && dSq > 0.01) {
            const d = Math.sqrt(dSq);
            const force = (1 - d / radius) * 2.6;
            const nx = mdx / d;
            const ny = mdy / d;
            p.vx += nx * force - ny * force * 0.35;
            p.vy += ny * force + nx * force * 0.35;
          }
        }

        p.vx += (p.hx - p.x) * 0.12;
        p.vy += (p.hy - p.y) * 0.12;
        p.vx *= 0.8;
        p.vy *= 0.8;
        p.x += p.vx;
        p.y += p.vy;

        if (Math.abs(p.x - p.hx) + Math.abs(p.y - p.hy) > 0.12 || Math.abs(p.vx) > 0.04 || Math.abs(p.vy) > 0.04) {
          anyMoving = true;
        }

        ctx.font = p.font;
        ctx.fillStyle = p.fill;
        ctx.fillText(p.ch, p.x, p.y);
      }

      // The loop only continues while something is actually moving
      if (anyMoving || mouse.active) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    const wake = () => {
      if (!rafId && inView) rafId = requestAnimationFrame(renderFrame);
    };

    const onMouseMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      mouse.x = e.clientX - rect.left;
      mouse.y = e.clientY - rect.top;
      mouse.active =
        mouse.x >= -60 && mouse.x <= cssWidth + 60 && mouse.y >= -60 && mouse.y <= cssHeight + 60;
      if (mouse.active) wake();
    };

    const onMouseLeave = () => {
      mouse.active = false;
      wake();
    };

    if (finePointer && !reduced) {
      stage.addEventListener("mousemove", onMouseMove, { passive: true });
      stage.addEventListener("mouseleave", onMouseLeave);
    }

    // Pause when scrolled away, redraw once when back (no re-build)
    const viewObserver = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
        if (inView) wake();
        else if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
      },
      { threshold: 0.05 }
    );
    viewObserver.observe(canvas);

    wake();

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      viewObserver.disconnect();
      if (finePointer && !reduced) {
        stage.removeEventListener("mousemove", onMouseMove);
        stage.removeEventListener("mouseleave", onMouseLeave);
      }
    };
  }, [canvasRef, stageRef, words, start, cssWidth, cssHeight]);
}

/* ==========================================================================
   4. SECTION HEADING
   ========================================================================== */

function SectionHeading({ visible, kicker, title, subtitle }: { visible: boolean; kicker: string; title: string; subtitle: string }) {
  return (
    <header
      className={`mb-10 text-center transition-all duration-700 sm:mb-14 ${
        visible ? "translate-y-0 opacity-100" : "translate-y-7 opacity-0"
      }`}
    >
      <p className="mb-4 font-mono text-xs font-bold tracking-[0.3em] text-emerald-400 sm:text-sm">
        {kicker}
      </p>

      <h2 className="text-4xl font-extrabold leading-tight tracking-[-0.055em] sm:text-5xl lg:text-6xl">
        {title}
      </h2>

      <div className="mx-auto mt-6 h-1 w-20 rounded-full bg-gradient-to-r from-emerald-400 to-cyan-400 shadow-[0_0_18px_rgba(0,220,190,0.4)]" />

      <p className="mx-auto mt-5 max-w-xl text-sm leading-7 text-slate-400 sm:text-base">
        {subtitle}
      </p>
    </header>
  );
}

/* ==========================================================================
   5. SKILL CARD  (one card for both layouts: grid below lg, arch on lg+)
   ========================================================================== */

/* Perfect ellipse arch: card centres sit exactly on an ellipse, each card
   is rotated to the ellipse tangent (so neighbours nestle like bricks),
   and cards are spaced by equal arc length (no bunching at the sides, no
   wide gaps at the centre — the cause of the old uneven zigzag look).
   Ellipse: centre y = 653px in the 840px stage, Ry = 493px, Rx = 42% of
   stage width. The portrait is zoomed out (840×403) and lowered (centre
   at 55% of the stage, bottom ≈664px): centre card bottom ≈250px sits
   ~89px clear of the head (strong portrait pixels start at ≈339px), and
   extreme cards' bottoms land at ≈642px, just above its bottom line. */
const ARCH_RX_PX = 525; // 42% of a nominal 1250px stage, for arc-length maths
const ARCH_RY_PX = 493;
const ARCH_CY_PX = 653;
const ARCH_STAGE_H = 840;
const ARCH_MAX = (80 * Math.PI) / 180;

const ARCH_SAMPLES: { phi: number; dist: number }[] = (() => {
  const pts: { phi: number; dist: number }[] = [];
  let dist = 0;
  let px = ARCH_RX_PX * Math.sin(-ARCH_MAX);
  let py = -ARCH_RY_PX * Math.cos(-ARCH_MAX);
  for (let phi = -ARCH_MAX; phi <= ARCH_MAX + 1e-9; phi += Math.PI / 720) {
    const x = ARCH_RX_PX * Math.sin(phi);
    const y = -ARCH_RY_PX * Math.cos(phi);
    dist += Math.hypot(x - px, y - py);
    pts.push({ phi, dist });
    px = x;
    py = y;
  }
  return pts;
})();
const ARCH_TOTAL = ARCH_SAMPLES[ARCH_SAMPLES.length - 1].dist;

function archPlacement(index: number, total: number) {
  const target = total <= 1 ? ARCH_TOTAL / 2 : (ARCH_TOTAL * index) / (total - 1);
  let phi = ARCH_MAX;
  for (let i = 1; i < ARCH_SAMPLES.length; i++) {
    if (ARCH_SAMPLES[i].dist >= target) {
      const a = ARCH_SAMPLES[i - 1];
      const b = ARCH_SAMPLES[i];
      const f = b.dist > a.dist ? (target - a.dist) / (b.dist - a.dist) : 0;
      phi = a.phi + f * (b.phi - a.phi);
      break;
    }
  }
  const rot = (Math.atan2(ARCH_RY_PX * Math.sin(phi), ARCH_RX_PX * Math.cos(phi)) * 180) / Math.PI;
  return {
    x: `${(50 + 42 * Math.sin(phi)).toFixed(2)}%`,
    y: `${(((ARCH_CY_PX - ARCH_RY_PX * Math.cos(phi)) / ARCH_STAGE_H) * 100).toFixed(2)}%`,
    rot: `${rot.toFixed(1)}deg`,
  };
}

/* Mobile-only tile: the previous 3-column cut-corner design (glowing
   neon edge, dark face, lit icon chip + name) — kept for phones below sm,
   while sm–lg uses the grid below and xl+ uses the arch. */
const MOBILE_CUT = "12px";
const mobileCutShape: CSSProperties = {
  clipPath: `polygon(${MOBILE_CUT} 0, 100% 0, 100% calc(100% - ${MOBILE_CUT}), calc(100% - ${MOBILE_CUT}) 100%, 0 100%, 0 ${MOBILE_CUT})`,
};

const MOBILE_ICONS: Record<string, LucideIcon> = {
  Java: Coffee,
  Python: Terminal,
  Git: GitBranch,
  GitHub: GitFork,
  "MERN Stack": Layers,
  React: Atom,
  "Next.js": Triangle,
  TypeScript: FileCode2,
  JavaScript: Braces,
  "Tailwind CSS": Wind,
  HeroUI: Zap,
  "Better Auth": ShieldCheck,
};

function accentRgb(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  return `${(n >> 16) & 255},${(n >> 8) & 255},${n & 255}`;
}

function MobileSkillCard({
  card,
  index,
  visible,
}: {
  card: ArchCard;
  index: number;
  visible: boolean;
}) {
  const Icon = MOBILE_ICONS[card.title] ?? Layers;
  const glow = accentRgb(card.accent);
  const tiltRef = useRef<HTMLDivElement>(null);

  // Tilt the tile toward the cursor and move the spotlight with it
  // (the previous design's animation; touch pointers are ignored so
  // scrolling stays smooth on phones)
  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType === "touch") return;

    const element = tiltRef.current;
    if (!element) return;

    const rect = element.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width;
    const y = (event.clientY - rect.top) / rect.height;

    element.style.transform = `rotateX(${(0.5 - y) * 26}deg) rotateY(${(x - 0.5) * 26}deg)`;
    element.style.setProperty("--mx", `${x * 100}%`);
    element.style.setProperty("--my", `${y * 100}%`);
  }

  function resetTilt() {
    const element = tiltRef.current;
    if (element) element.style.transform = "rotateX(0deg) rotateY(0deg)";
  }

  return (
    // Outer layer: perspective + staggered entrance animation
    <div
      className={`[perspective:900px] transition-all duration-700 ease-out ${
        visible
          ? "translate-y-0 scale-100 opacity-100"
          : "translate-y-10 scale-90 opacity-0"
      }`}
      style={{ transitionDelay: visible ? `${index * 60}ms` : "0ms" }}
    >
      {/* Tilting layer */}
      <div
        ref={tiltRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={resetTilt}
        onPointerCancel={resetTilt}
        className="group relative aspect-square cursor-pointer transition-transform duration-200 ease-out [transform-style:preserve-3d] active:scale-95"
      >
        {/* Floor glow under the tile */}
        <span
          className="pointer-events-none absolute inset-x-3 -bottom-3 h-5 rounded-full opacity-40 blur-xl transition-opacity duration-300 group-hover:opacity-100"
          style={{ background: `rgba(${glow},0.8)` }}
        />

        {/* Depth layer (sits behind, gives the tile thickness) */}
        <span
          className="absolute inset-0"
          style={{
            ...mobileCutShape,
            background: `rgba(${glow},0.4)`,
            transform: "translateZ(-18px)",
          }}
        />

        {/* Neon edge */}
        <span
          className="absolute inset-0 opacity-60 transition-opacity duration-300 group-hover:opacity-100"
          style={{
            ...mobileCutShape,
            background: `linear-gradient(135deg, rgba(${glow},0.95), rgba(${glow},0.12) 45%, rgba(${glow},0.65))`,
          }}
        />

        {/* Card face */}
        <span
          className="absolute inset-px overflow-hidden"
          style={{ ...mobileCutShape, background: "linear-gradient(160deg, #0f1a2c, #070e1a)" }}
        >
          {/* Cursor spotlight */}
          <span
            className="absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
            style={{
              background: `radial-gradient(160px circle at var(--mx, 50%) var(--my, 0%), rgba(${glow},0.25), transparent 70%)`,
            }}
          />
          {/* Fine scan lines */}
          <span className="absolute inset-0 opacity-30 [background-image:repeating-linear-gradient(0deg,rgba(255,255,255,0.04)_0px,rgba(255,255,255,0.04)_1px,transparent_1px,transparent_3px)]" />
        </span>

        {/* Floating content (pushed forward in 3D) */}
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 px-1 [transform-style:preserve-3d]">
          <div
            className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border transition-transform duration-300 [transform:translateZ(46px)] group-hover:[transform:translateZ(72px)_scale(1.1)]"
            style={{
              color: card.accent,
              borderColor: `rgba(${glow},0.45)`,
              background: `rgba(${glow},0.12)`,
              boxShadow: `0 0 26px rgba(${glow},0.35)`,
            }}
          >
            <Icon
              className="h-6 w-6"
              style={{ filter: `drop-shadow(0 0 6px rgba(${glow},0.8))` }}
            />
          </div>

          <span className="text-center text-[11px] leading-tight font-bold tracking-wide text-white [transform:translateZ(28px)]">
            {card.title}
          </span>
        </div>
      </div>
    </div>
  );
}

function SkillCard({ card, index, total }: { card: ArchCard; index: number; total: number }) {
  const place = archPlacement(index, total);
  const archX = place.x;
  const archY = place.y;

  return (
    <article
      style={
        {
          "--rgb": card.rgb,
          "--arch-x": archX,
          "--arch-y": archY,
          "--arch-r": place.rot,
          animationDelay: `${index * 110}ms`,
          borderColor: `rgba(${card.rgb},0.45)`,
          background: `linear-gradient(165deg, rgba(${card.rgb},0.32), #0a1220 58%)`,
        } as CSSProperties
      }
      className="arch-card group relative flex h-44 w-full flex-col sm:h-52 xl:h-44 items-center justify-between overflow-hidden rounded-[20px] border p-4 text-center ring-1 ring-white/10 ring-inset xl:absolute xl:left-[var(--arch-x)] xl:top-[var(--arch-y)] xl:h-40 xl:w-30 xl:[transform:translate(-50%,-50%)_rotate(var(--arch-r))] xl:hover:z-30"
    >
      {/* Label: short label on small screens, category on the arch */}
      <span
        className="text-[10px] font-bold tracking-[0.18em] uppercase xl:hidden"
        style={{ color: card.accent }}
      >
        {card.mobileLabel}
      </span>
      <span
        className="hidden text-[9px] font-bold tracking-[0.18em] uppercase xl:block"
        style={{ color: card.accent }}
      >
        {card.category}
      </span>

      {/* Brand icon (sm and up; on phones the big mark below replaces it) */}
      <span
        className={`hidden shrink-0 items-center justify-center transition-transform duration-300 group-hover:-translate-y-0.5 sm:flex ${card.iconChipClass ?? ""} ${card.iconTextClass ?? ""}`}
      >
        {card.icon}
      </span>

      {/* Big mark (phones only, from the given design) */}
      <span
        className="text-2xl font-extrabold tracking-tight sm:hidden"
        style={{ color: card.accent }}
      >
        {card.mobileMark}
      </span>

      {/* Name + subtitle */}
      <span className="flex min-w-0 flex-col items-center gap-0.5">
        <span className="text-base leading-tight font-bold tracking-tight text-white">
          {card.title}
        </span>
        <span className="hidden max-w-full truncate text-xs leading-tight text-slate-300/80 md:block">
          {card.subtitle}
        </span>
      </span>
    </article>
  );
}

/* ==========================================================================
   6. SKILLS SECTION  (background + arch stage / responsive grid)
   ========================================================================== */

export default function Skills({ content = defaultContent.skills }: { content?: SiteContent["skills"] }) {
  const { ref, visible } = useInView<HTMLElement>();
  const stageRef = useRef<HTMLElement>(null);
  const canvasWrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [canvasSize, setCanvasSize] = useState({ w: 0, h: 0 });

  // The 10 given cards only (heading text above still comes from content)
  const portraitWords = CODE_WORDS;

  // Track the canvas size (xl only) so it rebuilds cleanly on resize
  useEffect(() => {
    const wrap = canvasWrapRef.current;
    if (!wrap) return;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setCanvasSize((prev) =>
        Math.abs(prev.w - width) > 4 || Math.abs(prev.h - height) > 4
          ? { w: Math.round(width), h: Math.round(height) }
          : prev
      );
    });
    observer.observe(wrap);
    return () => observer.disconnect();
  }, []);

  useRaindropPortrait(canvasRef, stageRef, portraitWords, visible, canvasSize.w, canvasSize.h);

  return (
    <section
      id="skills"
      ref={ref}
      className="relative isolate overflow-hidden bg-[#030710] px-4 py-16 text-white sm:px-8 sm:py-24 lg:px-12 lg:py-28"
    >
      {/* Background effects */}
      <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_50%_40%,rgba(0,95,100,0.16),transparent_55%),linear-gradient(120deg,#030710,#041019_65%,#03151b)]" />
      <div className="pointer-events-none absolute inset-0 -z-10 opacity-30 [background-image:radial-gradient(circle,#d8f2ff_1px,transparent_1.5px)] [background-position:20px_30px] [background-size:167px_149px]" />
      <div className="pointer-events-none absolute -left-24 top-1/3 -z-10 h-72 w-72 rounded-full bg-emerald-500/10 blur-[110px]" />
      <div className="pointer-events-none absolute -right-24 bottom-1/4 -z-10 h-80 w-80 rounded-full bg-cyan-500/10 blur-[120px]" />

      {/* 3D floor grid at the bottom */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-72 [mask-image:linear-gradient(to_top,black,transparent)] [perspective:600px]">
        <div className="absolute inset-0 origin-bottom [background-image:linear-gradient(rgba(34,211,238,0.22)_1px,transparent_1px),linear-gradient(90deg,rgba(34,211,238,0.22)_1px,transparent_1px)] [background-size:48px_48px] [transform:rotateX(62deg)]" />
      </div>

      <div className="mx-auto max-w-[1300px]">
        <SectionHeading visible={visible} kicker={content.kicker} title={content.title} subtitle={content.subtitle} />

        {/* Stage: letter portrait behind the arch (xl+), staggered grid below xl */}
        <section
          ref={stageRef}
          aria-label="Skills showcase"
          className={`arch-stage ${visible ? "is-revealed" : ""} relative xl:h-[840px]`}
        >
          {/* Raindrop portrait — xl only; skipped entirely below xl for speed */}
          <div
            ref={canvasWrapRef}
            aria-hidden="true"
            className="pointer-events-none absolute top-[55%] left-1/2 hidden h-[403px] w-[840px] max-w-[94%] -translate-x-1/2 -translate-y-1/2 xl:block"
          >
            <canvas ref={canvasRef} className="h-full w-full" />
          </div>

          {/* Soft arch glow behind the cards (xl+) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-[55%] left-1/2 hidden h-[420px] w-[820px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-emerald-400/[0.07] blur-3xl xl:block"
          />

          {/* Phones: previous cut-corner tiles, 3 columns */}
          <div className="relative z-10 mx-auto grid max-w-xl grid-cols-3 gap-3.5 sm:hidden">
            {ARCH_CARDS.map((card, index) => (
              <MobileSkillCard key={card.title} card={card} index={index} visible={visible} />
            ))}
          </div>

          <div className="relative z-10 mx-auto hidden max-w-xl grid-cols-2 gap-4 sm:grid sm:max-w-none sm:grid-cols-3 lg:grid-cols-4 xl:block xl:h-full xl:max-w-none">
            {ARCH_CARDS.map((card, index) => (
              <SkillCard key={card.title} card={card} index={index} total={ARCH_CARDS.length} />
            ))}
          </div>
        </section>
      </div>
    </section>
  );
}
