import { isDuplicateProjectTitleError } from "./repository";
import type { ProjectActionState } from "./types";

export function projectMutationFailure(error: unknown): ProjectActionState {
  if (isDuplicateProjectTitleError(error)) {
    return {
      success: false,
      message: "A project with this title already exists.",
      fieldErrors: { title: "Choose a unique project title." },
    };
  }

  return {
    success: false,
    message: "The project could not be saved. Please try again.",
  };
}

export const PROJECT_LOAD_ERROR =
  "Projects could not be loaded. Check the database and try again.";
