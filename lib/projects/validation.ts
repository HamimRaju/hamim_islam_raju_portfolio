import { PROJECT_CATEGORIES } from "./types";
import type {
  ProjectFieldErrors,
  ProjectDetailsInput,
} from "./types";

export type ProjectValidationResult =
  | { success: true; data: ProjectDetailsInput }
  | { success: false; fieldErrors: ProjectFieldErrors };

const MAX_TITLE_LENGTH = 120;
const MAX_DESCRIPTION_LENGTH = 2_000;
const MAX_TECHNOLOGIES = 20;
const MAX_TECHNOLOGY_LENGTH = 50;

function readTrimmedString(value: unknown): string | null {
  return typeof value === "string" ? value.trim() : null;
}

function isAllowedHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return (
      (url.protocol === "https:" || url.protocol === "http:") &&
      !url.username &&
      !url.password
    );
  } catch {
    return false;
  }
}

export function normalizeProjectTitle(title: string): string {
  return title.trim().replace(/\s+/g, " ").toLowerCase();
}

export function validateProjectInput(value: unknown): ProjectValidationResult {
  const fieldErrors: ProjectFieldErrors = {};

  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return {
      success: false,
      fieldErrors: { title: "Enter valid project details." },
    };
  }

  const input = value as Record<string, unknown>;
  const title = readTrimmedString(input.title);
  const description = readTrimmedString(input.description);
  const category = readTrimmedString(input.category);
  const liveUrl = readTrimmedString(input.liveUrl);
  const githubUrl = readTrimmedString(input.githubUrl);

  if (!title) {
    fieldErrors.title = "A project title is required.";
  } else if (title.length > MAX_TITLE_LENGTH) {
    fieldErrors.title = `Use ${MAX_TITLE_LENGTH} characters or fewer.`;
  }

  if (!description) {
    fieldErrors.description = "A project description is required.";
  } else if (description.length > MAX_DESCRIPTION_LENGTH) {
    fieldErrors.description = `Use ${MAX_DESCRIPTION_LENGTH} characters or fewer.`;
  }

  if (
    !category ||
    !PROJECT_CATEGORIES.includes(category as (typeof PROJECT_CATEGORIES)[number])
  ) {
    fieldErrors.category = "Choose Full-Stack or Frontend.";
  }

  let technologies: string[] = [];
  if (!Array.isArray(input.technologies)) {
    fieldErrors.technologies = "Enter technologies as a list.";
  } else if (input.technologies.length > MAX_TECHNOLOGIES) {
    fieldErrors.technologies = `Add no more than ${MAX_TECHNOLOGIES} technologies.`;
  } else {
    technologies = input.technologies.map((technology) =>
      typeof technology === "string" ? technology.trim() : "",
    );

    if (technologies.length === 0 || technologies.some((item) => !item)) {
      fieldErrors.technologies = "Add at least one technology.";
    } else if (
      technologies.some((technology) => technology.length > MAX_TECHNOLOGY_LENGTH)
    ) {
      fieldErrors.technologies = `Each technology must be ${MAX_TECHNOLOGY_LENGTH} characters or fewer.`;
    } else if (
      new Set(technologies.map((technology) => technology.toLowerCase())).size !==
      technologies.length
    ) {
      fieldErrors.technologies = "Remove duplicate technologies.";
    }
  }

  if (liveUrl === null) {
    fieldErrors.liveUrl = "Enter a valid URL.";
  } else if (liveUrl && (liveUrl.length > 2_048 || !isAllowedHttpUrl(liveUrl))) {
    fieldErrors.liveUrl = "Use a valid HTTP(S) URL.";
  }

  if (githubUrl === null) {
    fieldErrors.githubUrl = "Enter a valid URL.";
  } else if (
    githubUrl &&
    (githubUrl.length > 2_048 || !isAllowedHttpUrl(githubUrl))
  ) {
    fieldErrors.githubUrl = "Use a valid HTTP(S) URL.";
  }

  const featured = input.featured;
  if (typeof featured !== "boolean") {
    fieldErrors.featured = "Choose whether this project is featured.";
  }

  const rawSortOrder = input.sortOrder;
  const sortOrder =
    typeof rawSortOrder === "number"
      ? rawSortOrder
      : typeof rawSortOrder === "string" && rawSortOrder.trim()
        ? Number(rawSortOrder)
        : Number.NaN;

  if (
    !Number.isSafeInteger(sortOrder) ||
    sortOrder < 0 ||
    sortOrder > 1_000_000
  ) {
    fieldErrors.sortOrder = "Enter a whole number from 0 to 1,000,000.";
  }

  if (Object.keys(fieldErrors).length > 0) {
    return { success: false, fieldErrors };
  }

  return {
    success: true,
    data: {
      title: title!,
      description: description!,
      category: category as ProjectDetailsInput["category"],
      technologies,
      liveUrl: liveUrl!,
      githubUrl: githubUrl!,
      featured: featured as boolean,
      sortOrder,
    },
  };
}

export function isValidProjectId(value: unknown): value is string {
  return typeof value === "string" && /^[a-f\d]{24}$/i.test(value);
}
