/* ==========================================================================
   SITE CONTENT MODEL — every editable text/list on the homepage.
   --------------------------------------------------------------------------
   Defaults below are the original hardcoded values. The admin dashboard
   (/admin → Site Content) edits this shape; it is stored in MongoDB
   (`siteContent` collection, document _id "current") and merged over
   these defaults, so a missing/empty DB always renders the full site.
   Sanitization happens in sanitizeSiteContent() before anything is saved.
   ========================================================================== */

export type SocialLink = { label: string; href: string; icon: "github" | "linkedin" | "facebook" | "mail" };
export type NavItem = { label: string; target: string; visible: boolean };
export type OrbitTech = { label: string; color: string; shape: "square" | "circle" };
export type AboutStat = { label: string; value: string };
export type AboutService = { number: string; title: string; description: string; icon: string; color: string; tags: string[] };
export type SkillItem = { name: string; icon: string; rgb: string };
export type ExperienceItem = {
  type: string; title: string; organization: string; date: string; location: string;
  description: string; details: string[]; technologies: string[]; color: string; icon: string;
};

export type SiteContent = {
  site: { logoAccent: string; logoMain: string; title: string; description: string };
  hero: {
    greeting: string; firstName: string; restName: string; roles: string[];
    intro: string; workButton: string; resumeButton: string;
  };
  nav: NavItem[];
  socials: SocialLink[];
  about: {
    kicker: string; heading: string; fullName: string; subtitle: string; biography: string;
    technologies: OrbitTech[]; stats: AboutStat[]; services: AboutService[];
  };
  skills: { kicker: string; title: string; subtitle: string; items: SkillItem[] };
  experience: {
    kicker: string; titleA: string; titleB: string; subtitle: string;
    footer: string; footerAccent: string; items: ExperienceItem[];
  };
  contact: {
    email: string; location: string; kicker: string; titleA: string; titleB: string;
    subtitle: string; formTitle: string; formSubtitle: string;
    nameLabel: string; emailLabel: string; messageLabel: string;
    namePlaceholder: string; emailPlaceholder: string; messagePlaceholder: string; button: string;
  };
};

export const defaultContent: SiteContent = {
  site: {
    logoAccent: "Hamim Islam ",
    logoMain: "Raju",
    title: "Sheikh Hamim Islam Raju | Full-Stack Developer",
    description:
      "Portfolio of Sheikh Hamim Islam Raju — Computer Science student and aspiring full-stack developer building modern web applications.",
  },
  hero: {
    greeting: "Hello, I'm",
    firstName: "Sheikh Hamim",
    restName: "Islam Raju",
    roles: ["Software Engineer", "MERN Stack Developer", "Problem Solver"],
    intro:
      "Turning vision into reality through elegant code. I specialize in building full-stack web applications, scalable APIs, and intuitive user experiences that inspire and leave a lasting impression.",
    workButton: "View My Work",
    resumeButton: "My Resume",
  },
  nav: [
    { label: "Home", target: "home", visible: true },
    { label: "About", target: "about", visible: true },
    { label: "Projects", target: "projects", visible: true },
    { label: "Experience", target: "experience", visible: true },
    { label: "Skills", target: "skills", visible: true },
    { label: "Contact", target: "contact", visible: true },
  ],
  socials: [
    { label: "GitHub", href: "https://github.com/HamimRaju", icon: "github" },
    { label: "LinkedIn", href: "https://www.linkedin.com/in/sheikh-hamim-islam-raju-506a1b270/", icon: "linkedin" },
    { label: "Facebook", href: "https://www.facebook.com/hamim.islam.raju.2025/", icon: "facebook" },
    { label: "Email", href: "mailto:rajumcsk@gmail.com", icon: "mail" },
  ],
  about: {
    kicker: "A little about me",
    heading: "Engineering Digital Experiences",
    fullName: "Sheikh Hamim Islam Raju",
    subtitle: "CSE Undergraduate at BRAC University | Full-Stack Developer",
    biography:
      "I build scalable, modern applications with a strong focus on clean architecture, delightful UX, and performance. My toolkit spans React, Next.js, Node.js, and RESTful APIs — bringing ideas to life from concept to production with robust services and seamless user experiences.",
    technologies: [
      { label: "JS", color: "text-blue-300", shape: "square" },
      { label: "Java", color: "text-blue-400", shape: "circle" },
      { label: "python", color: "text-cyan-400", shape: "circle" },
      { label: "DSA", color: "text-cyan-400", shape: "circle" },
      { label: "TS", color: "text-cyan-400", shape: "circle" },
      { label: "Nextjs", color: "text-cyan-400", shape: "circle" },
      { label: "figma", color: "text-emerald-400", shape: "circle" },
      { label: "db", color: "text-emerald-400", shape: "circle" },
    ],
    stats: [
      { label: "Experience", value: "1 year +" },
      { label: "Specialty", value: "Full Stack" },
      { label: "Focus", value: "Development" },
    ],
    services: [
      {
        number: "01", title: "Full-Stack Web",
        description: "Building responsive, fast web platforms using React, Next.js, Node.js, and modern CSS frameworks with scalable architecture.",
        icon: "code", color: "emerald", tags: ["React", "Next.js", "Node.js"],
      },
      {
        number: "02", title: "UI/UX Craftsmanship",
        description: "Designing sleek, interactive dark-mode user interfaces focused on performance, accessibility, and micro-interactions.",
        icon: "layers", color: "cyan", tags: ["Responsive UI", "Design Systems", "UX"],
      },
      {
        number: "03", title: "Backend & Database",
        description: "Architecting secure REST and GraphQL APIs, database schemas, and reliable services for production-ready applications.",
        icon: "server", color: "emerald", tags: ["REST APIs", "SQL", "Databases"],
      },
    ],
  },
  skills: {
    kicker: "TECH STACK",
    title: "Skills & Tools",
    subtitle: "The languages, frameworks, and tools I use to design, build, and ship full-stack applications.",
    items: [
      { name: "HTML", icon: "code", rgb: "244,114,82" },
      { name: "CSS", icon: "brush", rgb: "167,139,250" },
      { name: "JavaScript", icon: "braces", rgb: "250,204,21" },
      { name: "TypeScript", icon: "filecode", rgb: "59,130,246" },
      { name: "React", icon: "atom", rgb: "34,211,238" },
      { name: "Next.js", icon: "triangle", rgb: "226,232,240" },
      { name: "Tailwind CSS", icon: "wind", rgb: "45,212,191" },
      { name: "HeroUI", icon: "zap", rgb: "217,70,239" },
      { name: "Better Auth", icon: "shield", rgb: "129,140,248" },
      { name: "MongoDB", icon: "database", rgb: "52,211,153" },
      { name: "Java", icon: "coffee", rgb: "248,113,113" },
      { name: "Python", icon: "terminal", rgb: "56,189,248" },
      { name: "Figma", icon: "palette", rgb: "244,63,94" },
      { name: "Git / GitHub", icon: "git", rgb: "251,146,60" },
      { name: "VS Code", icon: "laptop", rgb: "96,165,250" },
    ],
  },
  experience: {
    kicker: "MY JOURNEY",
    titleA: "Experience &",
    titleB: "Education",
    subtitle: "The milestones, experiences, and knowledge shaping my journey as a software developer.",
    footer: "Always learning. Always building.",
    footerAccent: "Always moving forward.",
    items: [
      {
        type: "WORK EXPERIENCE", title: "WEB DEVELOPER INTERN", organization: "Syntecxhub Ltd",
        date: "May 2026 – Sep 2026", location: "Remote", description: "",
        details: [
          "Worked 4 months full-time as a web Developer.",
          "Built and maintained the company's QC Dashboard using React.js and Tailwind CSS.",
          "Integrated REST APIs to fetch, display, and update QC data in real time.",
        ],
        technologies: ["React.js", "Tailwind CSS", "Node.js", "MongoDB", "Express"],
        color: "emerald", icon: "briefcase",
      },
      {
        type: "EDUCATION", title: "Bachelor of Science in Computer Science and Engineering",
        organization: "Brac University", date: "2022 – 2027", location: "Dhaka",
        description: "Specializing in Software Engineering, Data Structures & Algorithms, Database Management Systems, and Web Application Development.",
        details: [], technologies: [], color: "cyan", icon: "graduation",
      },
      {
        type: "EDUCATION", title: "HSC", organization: "Military Collegiate School, Khulna (MCSK)",
        date: "2021", location: "Khulna", description: "", details: [], technologies: [], color: "emerald", icon: "award",
      },
      {
        type: "EDUCATION", title: "SSC", organization: "Military Collegiate School, Khulna (MCSK)",
        date: "2021", location: "Khulna", description: "", details: [], technologies: [], color: "cyan", icon: "code",
      },
    ],
  },
  contact: {
    email: "rajumcsk@gmail.com",
    location: "Badda, Dhaka, Bangladesh",
    kicker: "CONTACT",
    titleA: "Get In",
    titleB: "Touch",
    subtitle: "Have a project in mind or want to collaborate? Feel free to reach out!",
    formTitle: "Send me a message",
    formSubtitle: "Fill out the form and I'll get back to you.",
    nameLabel: "Your Name",
    emailLabel: "Your Email",
    messageLabel: "Your Message",
    namePlaceholder: "Sheikh Hamim",
    emailPlaceholder: "hamim@example.com",
    messagePlaceholder: "Write your message here...",
    button: "Send Message",
  },
};

/* ------------------------- sanitize / merge ------------------------------ */

const SOCIAL_ICONS = ["github", "linkedin", "facebook", "mail"];
const SKILL_ICONS = ["code", "brush", "braces", "filecode", "atom", "triangle", "wind", "zap", "shield", "database", "coffee", "terminal", "palette", "git", "laptop"];
const EXP_ICONS = ["briefcase", "graduation", "award", "code"];
const SERVICE_ICONS = ["code", "layers", "server"];
const COLORS = ["emerald", "cyan", "violet"];
export const SKILL_ICON_OPTIONS = SKILL_ICONS;
export const EXP_ICON_OPTIONS = EXP_ICONS;
export const SERVICE_ICON_OPTIONS = SERVICE_ICONS;

const str = (v: unknown, max = 600) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const strList = (v: unknown, maxItems = 30, maxLen = 400) =>
  Array.isArray(v) ? v.map((x) => str(x, maxLen)).filter(Boolean).slice(0, maxItems) : [];
const safeHref = (v: unknown) => {
  const s = str(v, 500);
  return /^(https?:\/\/|mailto:)/i.test(s) ? s : "";
};
const pick = <T extends string>(v: unknown, allowed: string[], fallback: T): T =>
  (allowed.includes(str(v, 40)) ? str(v, 40) : fallback) as T;

function mergeStrings<T extends object>(def: T, raw: unknown): T {
  const out = { ...def };
  if (raw && typeof raw === "object") {
    for (const k of Object.keys(def)) {
      if (typeof (def as Record<string, unknown>)[k] !== "string") continue;
      const v = (raw as Record<string, unknown>)[k];
      if (typeof v === "string" && v.trim()) (out as Record<string, unknown>)[k] = v.trim();
    }
  }
  return out;
}

/** Merge untrusted/admin content over defaults; cap sizes; whitelist enums. */
/* eslint-disable @typescript-eslint/no-explicit-any -- parsing untrusted JSON here */
export function sanitizeSiteContent(input: unknown): SiteContent {
  const raw = (input && typeof input === "object" ? input : {}) as Record<string, any>;
  const d = defaultContent;

  const socials: SocialLink[] = Array.isArray(raw.socials)
    ? raw.socials.slice(0, 8).map((s: any) => ({
        label: str(s?.label, 40),
        href: safeHref(s?.href),
        icon: pick(s?.icon, SOCIAL_ICONS, "github" as const),
      })).filter((s: SocialLink) => s.label && s.href)
    : d.socials;

  const nav: NavItem[] = Array.isArray(raw.nav)
    ? raw.nav.slice(0, 10).map((n: any) => ({
        label: str(n?.label, 30),
        target: str(n?.target, 30),
        visible: n?.visible !== false,
      })).filter((n: NavItem) => n.label && n.target)
    : d.nav;

  return {
    site: mergeStrings(d.site, raw.site),
    hero: {
      ...mergeStrings(d.hero, raw.hero),
      roles: strList(raw.hero?.roles, 8, 60).length ? strList(raw.hero?.roles, 8, 60) : d.hero.roles,
    },
    nav: nav.length ? nav : d.nav,
    socials: socials.length ? socials : d.socials,
    about: {
      ...mergeStrings(d.about, raw.about),
      biography: str(raw.about?.biography, 3000) || d.about.biography,
      technologies: Array.isArray(raw.about?.technologies) && raw.about.technologies.length
        ? raw.about.technologies.slice(0, 16).map((t: any) => ({
            label: str(t?.label, 20),
            color: str(t?.color, 40) || "text-cyan-400",
            shape: t?.shape === "square" ? "square" as const : "circle" as const,
          })).filter((t: OrbitTech) => t.label)
        : d.about.technologies,
      stats: Array.isArray(raw.about?.stats) && raw.about.stats.length
        ? raw.about.stats.slice(0, 6).map((s: any) => ({ label: str(s?.label, 40), value: str(s?.value, 40) })).filter((s: AboutStat) => s.label || s.value)
        : d.about.stats,
      services: Array.isArray(raw.about?.services) && raw.about.services.length
        ? raw.about.services.slice(0, 9).map((s: any, i: number) => ({
            number: str(s?.number, 6) || String(i + 1).padStart(2, "0"),
            title: str(s?.title, 80),
            description: str(s?.description, 400),
            icon: pick(s?.icon, SERVICE_ICONS, "code"),
            color: pick(s?.color, ["emerald", "cyan"], "emerald"),
            tags: strList(s?.tags, 8, 40),
          })).filter((s: AboutService) => s.title)
        : d.about.services,
    },
    skills: {
      ...mergeStrings(d.skills, raw.skills),
      items: Array.isArray(raw.skills?.items) && raw.skills.items.length
        ? raw.skills.items.slice(0, 40).map((s: any) => ({
            name: str(s?.name, 40),
            icon: pick(s?.icon, SKILL_ICONS, "code"),
            rgb: str(s?.rgb, 20) || "52,211,153",
          })).filter((s: SkillItem) => s.name)
        : d.skills.items,
    },
    experience: {
      ...mergeStrings(d.experience, raw.experience),
      items: Array.isArray(raw.experience?.items) && raw.experience.items.length
        ? raw.experience.items.slice(0, 20).map((it: any) => ({
            type: str(it?.type, 30) || "WORK EXPERIENCE",
            title: str(it?.title, 160),
            organization: str(it?.organization, 120),
            date: str(it?.date, 60),
            location: str(it?.location, 60),
            description: str(it?.description, 600),
            details: strList(it?.details, 12, 300),
            technologies: strList(it?.technologies, 12, 40),
            color: pick(it?.color, COLORS, "emerald"),
            icon: pick(it?.icon, EXP_ICONS, "briefcase"),
          })).filter((it: ExperienceItem) => it.title)
        : d.experience.items,
    },
    contact: {
      ...mergeStrings(d.contact, raw.contact),
      email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(str(raw.contact?.email, 120)) ? str(raw.contact.email, 120) : d.contact.email,
    },
  };
}
/* eslint-enable @typescript-eslint/no-explicit-any */
