export const PROJECT_CATEGORIES = ["Full-Stack", "Frontend"] as const;

export type ProjectCategory = (typeof PROJECT_CATEGORIES)[number];

export type ProjectDetailsInput = {
  title: string;
  description: string;
  category: ProjectCategory;
  technologies: string[];
  liveUrl: string;
  githubUrl: string;
  featured: boolean;
  sortOrder: number;
};

export type ProjectInput = ProjectDetailsInput & {
  imageUrl: string;
  imagePublicId: string | null;
};

export type ProjectDTO = ProjectInput & {
  id: string;
  createdAt: string;
  updatedAt: string;
};

export type PublicProjectDTO = {
  id: string;
  title: string;
  description: string;
  category: ProjectCategory;
  technologies: string[];
  image: string;
  liveUrl: string;
  githubUrl: string;
  featured: boolean;
};

export type PublicProjectsResult = {
  projects: PublicProjectDTO[];
  error: boolean;
};

export type ProjectField =
  | "title"
  | "description"
  | "category"
  | "technologies"
  | "image"
  | "liveUrl"
  | "githubUrl"
  | "featured"
  | "sortOrder";

export type ProjectFieldErrors = Partial<Record<ProjectField, string>>;

export type ProjectActionState =
  | {
      success: true;
      message: string;
      project?: ProjectDTO;
      deletedId?: string;
      fieldErrors?: ProjectFieldErrors;
    }
  | {
      success: false;
      message: string;
      fieldErrors?: ProjectFieldErrors;
    };
