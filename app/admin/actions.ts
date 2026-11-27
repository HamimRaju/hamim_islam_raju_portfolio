"use server";

import { revalidatePath } from "next/cache";
import {
  claimPendingProjectImage,
  completePendingProjectImage,
  deleteProjectImageIfUnreferenced,
  ProjectImageValidationError,
  releasePendingProjectImage,
} from "@/lib/cloudinary";
import { requireAdmin } from "@/lib/require-admin";
import { projectMutationFailure } from "@/lib/projects/errors";
import {
  createProject,
  deleteProject,
  getProjectById,
  updateProject,
} from "@/lib/projects/repository";
import { isValidProjectId, validateProjectInput } from "@/lib/projects/validation";
import type {
  ProjectActionState,
  ProjectFieldErrors,
} from "@/lib/projects/types";

function projectInputFromFormData(formData: FormData): unknown {
  const rawTechnologies = formData.get("technologies");

  return {
    title: formData.get("title"),
    description: formData.get("description"),
    category: formData.get("category"),
    technologies:
      typeof rawTechnologies === "string"
        ? rawTechnologies.split(/[,\n]/)
        : rawTechnologies,
    liveUrl: formData.get("liveUrl"),
    githubUrl: formData.get("githubUrl"),
    featured: formData.get("featured") === "on",
    sortOrder: formData.get("sortOrder"),
  };
}

function uploadedPublicIdFromFormData(formData: FormData): string {
  const value = formData.get("imagePublicId");
  return typeof value === "string" ? value.trim() : "";
}

function validationFailure(fieldErrors: ProjectFieldErrors): ProjectActionState {
  return {
    success: false,
    message: "Please correct the highlighted fields.",
    fieldErrors,
  };
}

export async function createProjectAction(
  _previousState: ProjectActionState,
  formData: FormData,
): Promise<ProjectActionState> {
  const session = await requireAdmin();

  const parsed = validateProjectInput(projectInputFromFormData(formData));
  if (!parsed.success) return validationFailure(parsed.fieldErrors);

  const publicId = uploadedPublicIdFromFormData(formData);
  if (!publicId) {
    return validationFailure({
      image: "Choose an image and wait for its upload to finish.",
    });
  }

  let image: Awaited<ReturnType<typeof claimPendingProjectImage>>;
  try {
    image = await claimPendingProjectImage(publicId, session.user.id);
  } catch (error) {
    return {
      success: false,
      message:
        error instanceof ProjectImageValidationError
          ? error.message
          : "The uploaded image could not be verified. Try uploading it again.",
    };
  }

  if (!image) {
    return validationFailure({
      image: "Upload a new image before saving this project.",
    });
  }

  try {
    const project = await createProject({
      ...parsed.data,
      ...image,
    });
    await completePendingProjectImage(
      publicId,
      session.user.id,
      project.id,
    ).catch(() => {});
    revalidatePath("/admin");
    revalidatePath("/");
    return {
      success: true,
      message: "Project added successfully.",
      project,
    };
  } catch (error) {
    await releasePendingProjectImage(publicId, session.user.id).catch(() => {});
    return projectMutationFailure(error);
  }
}

export async function updateProjectAction(
  projectId: string,
  _previousState: ProjectActionState,
  formData: FormData,
): Promise<ProjectActionState> {
  const session = await requireAdmin();

  if (!isValidProjectId(projectId)) {
    return {
      success: false,
      message: "The project identifier is invalid.",
    };
  }

  const parsed = validateProjectInput(projectInputFromFormData(formData));
  if (!parsed.success) return validationFailure(parsed.fieldErrors);

  const existingProject = await getProjectById(projectId);
  if (!existingProject) {
    return {
      success: false,
      message: "This project no longer exists. Refresh and try again.",
    };
  }

  const publicId = uploadedPublicIdFromFormData(formData);
  let replacementImage: Awaited<ReturnType<typeof claimPendingProjectImage>> =
    null;

  if (publicId) {
    try {
      replacementImage = await claimPendingProjectImage(
        publicId,
        session.user.id,
      );
    } catch (error) {
      return {
        success: false,
        message:
          error instanceof ProjectImageValidationError
            ? error.message
            : "The uploaded image could not be verified. Try uploading it again.",
      };
    }

    if (!replacementImage) {
      return validationFailure({
        image: "Upload a new image before replacing the current one.",
      });
    }
  }

  try {
    const result = await updateProject(projectId, {
      ...parsed.data,
      ...(replacementImage ?? {
        imageUrl: existingProject.imageUrl,
        imagePublicId: existingProject.imagePublicId,
      }),
    });
    if (!result) {
      if (publicId) {
        await releasePendingProjectImage(publicId, session.user.id).catch(
          () => {},
        );
      }
      return {
        success: false,
        message: "This project no longer exists. Refresh and try again.",
      };
    }

    if (publicId) {
      await completePendingProjectImage(
        publicId,
        session.user.id,
        result.project.id,
      ).catch(() => {});
    }

    let message = "Project updated successfully.";
    if (
      replacementImage &&
      result.previousImagePublicId &&
      result.previousImagePublicId !== replacementImage.imagePublicId
    ) {
      try {
        const cleanupResult = await deleteProjectImageIfUnreferenced(
          result.previousImagePublicId,
        );
        if (cleanupResult === "referenced") {
          message =
            "Project updated. Its previous image remains because another project still uses it.";
        }
      } catch {
        message =
          "Project updated, but the previous image could not be removed from Cloudinary.";
      }
    }

    revalidatePath("/admin");
    revalidatePath("/");
    return {
      success: true,
      message,
      project: result.project,
    };
  } catch (error) {
    if (publicId) {
      await releasePendingProjectImage(publicId, session.user.id).catch(
        () => {},
      );
    }
    return projectMutationFailure(error);
  }
}

export async function deleteProjectAction(
  projectId: string,
): Promise<ProjectActionState> {
  await requireAdmin();

  if (!isValidProjectId(projectId)) {
    return {
      success: false,
      message: "The project identifier is invalid.",
    };
  }

  try {
    const result = await deleteProject(projectId);
    if (!result.deleted) {
      return {
        success: false,
        message: "This project no longer exists. Refresh and try again.",
      };
    }

    let message = "Project deleted successfully.";
    if (result.imagePublicId) {
      try {
        const cleanupResult = await deleteProjectImageIfUnreferenced(
          result.imagePublicId,
        );
        if (cleanupResult === "referenced") {
          message =
            "Project deleted. Its image remains because another project still uses it.";
        }
      } catch {
        message =
          "Project deleted, but its Cloudinary image could not be removed.";
      }
    }

    revalidatePath("/admin");
    revalidatePath("/");
    return {
      success: true,
      message,
      deletedId: projectId,
    };
  } catch {
    return {
      success: false,
      message: "The project could not be deleted. Please try again.",
    };
  }
}
