"use client";

import { ImagePlus, LoaderCircle, Upload, X } from "lucide-react";
import Image from "next/image";
import { useActionState, useEffect, useRef, useState } from "react";
import {
  createProjectAction,
  updateProjectAction,
} from "./actions";
import {
  MAX_PROJECT_IMAGE_BYTES,
  PROJECT_IMAGE_MIME_TYPES,
} from "@/lib/projects/image-constraints";
import { PROJECT_CATEGORIES } from "@/lib/projects/types";
import type {
  ProjectActionState,
  ProjectDTO,
  ProjectField,
} from "@/lib/projects/types";

type ProjectFormProps = {
  project: ProjectDTO | null;
  onSaved: (project: ProjectDTO, message: string) => void;
  onCancel: () => void;
};

const initialActionState: ProjectActionState = {
  success: false,
  message: "",
};

const inputClassName =
  "mt-2 w-full rounded-xl border border-white/10 bg-[#09131f] px-3.5 py-3 text-sm text-slate-100 outline-none transition placeholder:text-slate-500 focus:border-emerald-400/70 focus:ring-2 focus:ring-emerald-400/10";

type UploadSignature = {
  apiKey: string;
  cloudName: string;
  publicId: string;
  signature: string;
  timestamp: number;
  allowedFormats: string;
};

type UploadedProjectImage = {
  publicId: string;
  previewUrl: string;
  fileName: string;
};

function isUploadSignature(value: unknown): value is UploadSignature {
  if (typeof value !== "object" || value === null) return false;
  const signature = value as Record<string, unknown>;
  return (
    typeof signature.apiKey === "string" &&
    typeof signature.cloudName === "string" &&
    typeof signature.publicId === "string" &&
    typeof signature.signature === "string" &&
    typeof signature.timestamp === "number" &&
    typeof signature.allowedFormats === "string"
  );
}

function uploadFileToCloudinary(
  file: File,
  signature: UploadSignature,
  onProgress: (progress: number) => void,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    const formData = new FormData();

    formData.append("file", file);
    formData.append("api_key", signature.apiKey);
    formData.append("timestamp", String(signature.timestamp));
    formData.append("public_id", signature.publicId);
    formData.append("allowed_formats", signature.allowedFormats);
    formData.append("overwrite", "false");
    formData.append("signature", signature.signature);

    request.open(
      "POST",
      `https://api.cloudinary.com/v1_1/${encodeURIComponent(signature.cloudName)}/image/upload`,
    );
    request.responseType = "text";
    request.timeout = 120_000;
    request.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };
    request.onerror = () => reject(new Error("The upload connection failed."));
    request.ontimeout = () => reject(new Error("The image upload timed out."));
    request.onload = () => {
      let response: unknown;
      try {
        response = JSON.parse(request.responseText);
      } catch {
        reject(new Error("Cloudinary returned an unreadable response."));
        return;
      }

      if (request.status < 200 || request.status >= 300) {
        const errorMessage =
          typeof response === "object" &&
          response !== null &&
          "error" in response &&
          typeof response.error === "object" &&
          response.error !== null &&
          "message" in response.error &&
          typeof response.error.message === "string"
            ? response.error.message
            : "Cloudinary rejected this image.";
        reject(new Error(errorMessage));
        return;
      }

      if (
        typeof response !== "object" ||
        response === null ||
        !("public_id" in response) ||
        response.public_id !== signature.publicId
      ) {
        reject(new Error("Cloudinary returned an unexpected image."));
        return;
      }

      onProgress(100);
      resolve();
    };
    request.send(formData);
  });
}

async function cleanupTemporaryImage(publicId: string): Promise<boolean> {
  const response = await fetch("/api/admin/cloudinary/cleanup", {
    method: "POST",
    credentials: "same-origin",
    cache: "no-store",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ publicId }),
  });
  if (!response.ok) return false;

  const result: unknown = await response.json();
  return (
    typeof result === "object" &&
    result !== null &&
    "cleaned" in result &&
    result.cleaned === true
  );
}

function FieldError({
  field,
  errors,
}: {
  field: ProjectField;
  errors?: ProjectActionState["fieldErrors"];
}) {
  const message = errors?.[field];
  if (!message) return null;

  return (
    <span className="mt-1.5 block text-xs text-rose-300" id={`${field}-error`}>
      {message}
    </span>
  );
}

export default function ProjectForm({
  project,
  onSaved,
  onCancel,
}: ProjectFormProps) {
  const action = project
    ? updateProjectAction.bind(null, project.id)
    : createProjectAction;
  const [state, formAction, isPending] = useActionState(
    action,
    initialActionState,
  );
  const [previewUrl, setPreviewUrl] = useState<string | null>(
    project?.imageUrl ?? null,
  );
  const [uploadedImage, setUploadedImage] =
    useState<UploadedProjectImage | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const temporaryUploadIds = useRef(new Set<string>());
  const objectUrls = useRef(new Set<string>());

  useEffect(() => {
    if (state.success && state.project) {
      for (const publicId of temporaryUploadIds.current) {
        void cleanupTemporaryImage(publicId);
      }
      temporaryUploadIds.current.clear();
      onSaved(state.project, state.message);
    }
  }, [onSaved, state]);

  useEffect(
    () => () => {
      for (const objectUrl of objectUrls.current) URL.revokeObjectURL(objectUrl);
    },
    [],
  );

  async function cleanupTemporaryUploads() {
    const ids = [...temporaryUploadIds.current];
    const results = await Promise.all(
      ids.map(async (publicId) => {
        try {
          return [publicId, await cleanupTemporaryImage(publicId)] as const;
        } catch {
          return [publicId, false] as const;
        }
      }),
    );

    for (const [publicId, cleaned] of results) {
      if (cleaned) temporaryUploadIds.current.delete(publicId);
    }
  }

  function validateImageFile(file: File): string | null {
    if (
      !PROJECT_IMAGE_MIME_TYPES.includes(
        file.type as (typeof PROJECT_IMAGE_MIME_TYPES)[number],
      )
    ) {
      return "Choose a JPEG, PNG, WebP, GIF, or AVIF image.";
    }
    if (file.size <= 0 || file.size > MAX_PROJECT_IMAGE_BYTES) {
      return "Images must be 5 MB or smaller.";
    }
    return null;
  }

  async function uploadImage(file: File) {
    setUploadError("");
    const validationError = validateImageFile(file);
    if (validationError) {
      setUploadError(validationError);
      return;
    }

    const previousUploadedImage = uploadedImage;
    const objectUrl = URL.createObjectURL(file);
    objectUrls.current.add(objectUrl);
    setPreviewUrl(objectUrl);
    setIsUploading(true);
    setUploadProgress(0);
    let newPublicId: string | null = null;

    try {
      const signatureResponse = await fetch(
        "/api/admin/cloudinary/signature",
        {
          method: "POST",
          credentials: "same-origin",
          cache: "no-store",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ mimeType: file.type, size: file.size }),
        },
      );

      const signatureResult: unknown = await signatureResponse.json();
      if (!signatureResponse.ok) {
        const message =
          typeof signatureResult === "object" &&
          signatureResult !== null &&
          "error" in signatureResult &&
          typeof signatureResult.error === "string"
            ? signatureResult.error
            : "An upload signature could not be created.";
        throw new Error(message);
      }
      if (!isUploadSignature(signatureResult)) {
        throw new Error("The upload service returned an invalid signature.");
      }

      newPublicId = signatureResult.publicId;
      temporaryUploadIds.current.add(newPublicId);
      await uploadFileToCloudinary(file, signatureResult, setUploadProgress);

      setUploadedImage({
        publicId: newPublicId,
        previewUrl: objectUrl,
        fileName: file.name,
      });

      if (previousUploadedImage) {
        try {
          const cleaned = await cleanupTemporaryImage(
            previousUploadedImage.publicId,
          );
          if (cleaned) {
            temporaryUploadIds.current.delete(
              previousUploadedImage.publicId,
            );
          } else {
            setUploadError(
              "The new image uploaded, but the previous temporary image could not be cleaned up yet.",
            );
          }
        } catch {
          setUploadError(
            "The new image uploaded, but the previous temporary image could not be cleaned up yet.",
          );
        }
      }
    } catch (error) {
      if (newPublicId) {
        try {
          const cleaned = await cleanupTemporaryImage(newPublicId);
          if (cleaned) temporaryUploadIds.current.delete(newPublicId);
        } catch {
          // The server keeps the upload intent so cleanup can be retried safely.
        }
      }
      setPreviewUrl(
        previousUploadedImage?.previewUrl ?? project?.imageUrl ?? null,
      );
      setUploadError(
        error instanceof Error
          ? error.message
          : "The image could not be uploaded. Try again.",
      );
    } finally {
      setIsUploading(false);
    }
  }

  function handleFileSelection(file: File | undefined) {
    if (file) void uploadImage(file);
  }

  function closeForm() {
    void cleanupTemporaryUploads();
    onCancel();
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center overflow-y-auto bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-5">
      <section
        aria-labelledby="project-form-title"
        aria-modal="true"
        className="max-h-[96vh] w-full max-w-2xl overflow-y-auto rounded-t-3xl border border-white/10 bg-[#0b1521] p-5 shadow-2xl shadow-black/50 sm:rounded-3xl sm:p-7"
        role="dialog"
      >
        <header className="mb-6 flex items-start justify-between gap-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-emerald-400">
              Project details
            </p>
            <h2
              className="mt-2 text-2xl font-bold tracking-tight text-white"
              id="project-form-title"
            >
              {project ? "Edit project" : "Add a project"}
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Fields are saved to the private project collection.
            </p>
          </div>
          <button
            aria-label="Close project form"
            className="rounded-lg p-2 text-slate-400 transition hover:bg-white/5 hover:text-white disabled:opacity-50"
            disabled={isPending || isUploading}
            onClick={closeForm}
            type="button"
          >
            <span aria-hidden="true" className="text-xl leading-none">
              ×
            </span>
          </button>
        </header>

        <form action={formAction} className="space-y-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="text-sm font-medium text-slate-200" htmlFor="title">
                Project title
              </label>
              <input
                aria-describedby={state.fieldErrors?.title ? "title-error" : undefined}
                aria-invalid={Boolean(state.fieldErrors?.title)}
                autoComplete="off"
                className={inputClassName}
                defaultValue={project?.title ?? ""}
                id="title"
                maxLength={120}
                name="title"
                placeholder="e.g. Commerce Dashboard"
                required
              />
              <FieldError errors={state.fieldErrors} field="title" />
            </div>

            <div className="sm:col-span-2">
              <label
                className="text-sm font-medium text-slate-200"
                htmlFor="description"
              >
                Description
              </label>
              <textarea
                aria-describedby={
                  state.fieldErrors?.description ? "description-error" : undefined
                }
                aria-invalid={Boolean(state.fieldErrors?.description)}
                className={`${inputClassName} min-h-28 resize-y`}
                defaultValue={project?.description ?? ""}
                id="description"
                maxLength={2_000}
                name="description"
                placeholder="What does this project do?"
                required
                rows={4}
              />
              <FieldError errors={state.fieldErrors} field="description" />
            </div>

            <div>
              <label
                className="text-sm font-medium text-slate-200"
                htmlFor="category"
              >
                Category
              </label>
              <select
                aria-describedby={
                  state.fieldErrors?.category ? "category-error" : undefined
                }
                aria-invalid={Boolean(state.fieldErrors?.category)}
                className={inputClassName}
                defaultValue={project?.category ?? PROJECT_CATEGORIES[0]}
                id="category"
                name="category"
              >
                {PROJECT_CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
              <FieldError errors={state.fieldErrors} field="category" />
            </div>

            <div>
              <label
                className="text-sm font-medium text-slate-200"
                htmlFor="sortOrder"
              >
                Display order
              </label>
              <input
                aria-describedby={
                  state.fieldErrors?.sortOrder ? "sortOrder-error" : undefined
                }
                aria-invalid={Boolean(state.fieldErrors?.sortOrder)}
                className={inputClassName}
                defaultValue={project?.sortOrder ?? 0}
                id="sortOrder"
                max={1_000_000}
                min={0}
                name="sortOrder"
                required
                type="number"
              />
              <FieldError errors={state.fieldErrors} field="sortOrder" />
            </div>

            <div className="sm:col-span-2">
              <label
                className="text-sm font-medium text-slate-200"
                htmlFor="technologies"
              >
                Technologies
              </label>
              <textarea
                aria-describedby={
                  state.fieldErrors?.technologies
                    ? "technologies-error"
                    : undefined
                }
                aria-invalid={Boolean(state.fieldErrors?.technologies)}
                className={`${inputClassName} min-h-20 resize-y`}
                defaultValue={project?.technologies.join(", ") ?? ""}
                id="technologies"
                name="technologies"
                placeholder="Next.js, TypeScript, MongoDB"
                required
                rows={2}
              />
              <p className="mt-1.5 text-xs text-slate-500">
                Separate items with commas or new lines.
              </p>
              <FieldError errors={state.fieldErrors} field="technologies" />
            </div>

            <div className="sm:col-span-2">
              <p className="text-sm font-medium text-slate-200">Project image</p>
              <input
                name="imagePublicId"
                type="hidden"
                value={uploadedImage?.publicId ?? ""}
              />
              <div
                className={`mt-2 overflow-hidden rounded-2xl border border-dashed transition ${
                  isDragging
                    ? "border-emerald-300 bg-emerald-400/[0.06]"
                    : "border-white/15 bg-[#09131f]"
                }`}
                onDragLeave={() => setIsDragging(false)}
                onDragOver={(event) => {
                  event.preventDefault();
                  if (!isUploading) setIsDragging(true);
                }}
                onDrop={(event) => {
                  event.preventDefault();
                  setIsDragging(false);
                  if (!isUploading) {
                    handleFileSelection(event.dataTransfer.files.item(0) ?? undefined);
                  }
                }}
              >
                <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:p-5">
                  <div className="grid size-28 shrink-0 place-items-center overflow-hidden rounded-xl border border-white/10 bg-white/[0.03]">
                    {previewUrl ? (
                      <Image
                        alt={`${project?.title ?? "Project"} image preview`}
                        className="size-full object-cover"
                        height={112}
                        unoptimized
                        src={previewUrl}
                        width={112}
                      />
                    ) : (
                      <ImagePlus
                        aria-hidden="true"
                        className="size-8 text-slate-600"
                      />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-slate-100">
                      {isUploading
                        ? "Uploading image…"
                        : uploadedImage
                          ? uploadedImage.fileName
                          : project
                            ? "Current project image"
                            : "Drag an image here"}
                    </p>
                    <p className="mt-1 text-sm leading-5 text-slate-400">
                      {project
                        ? "Drop a new image or choose a file to replace it."
                        : "Drop an image here, or choose one from your device."}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      JPEG, PNG, WebP, GIF, or AVIF · Maximum 5 MB
                    </p>
                    <div className="mt-3 flex flex-wrap items-center gap-3">
                      <label
                        className={`inline-flex cursor-pointer items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs font-semibold text-slate-200 transition hover:border-emerald-300/30 hover:text-emerald-200 ${
                          isUploading ? "pointer-events-none opacity-50" : ""
                        }`}
                        htmlFor="project-image"
                      >
                        {isUploading ? (
                          <LoaderCircle
                            aria-hidden="true"
                            className="size-3.5 animate-spin"
                          />
                        ) : (
                          <Upload aria-hidden="true" className="size-3.5" />
                        )}
                        {isUploading ? "Uploading…" : "Choose image"}
                      </label>
                      {uploadedImage && !isUploading ? (
                        <button
                          className="inline-flex items-center gap-1.5 text-xs text-slate-400 transition hover:text-rose-300"
                          onClick={() => {
                            const publicId = uploadedImage.publicId;
                            setUploadedImage(null);
                            setPreviewUrl(project?.imageUrl ?? null);
                            setUploadError("");
                            void cleanupTemporaryImage(publicId)
                              .then((cleaned) => {
                                if (cleaned) {
                                  temporaryUploadIds.current.delete(publicId);
                                } else {
                                  setUploadError(
                                    "The temporary image could not be cleaned up yet.",
                                  );
                                }
                              })
                              .catch(() => {
                                setUploadError(
                                  "The temporary image could not be cleaned up yet.",
                                );
                              });
                          }}
                          type="button"
                        >
                          <X aria-hidden="true" className="size-3.5" />
                          {project ? "Use previous image" : "Remove image"}
                        </button>
                      ) : null}
                      <input
                        accept={PROJECT_IMAGE_MIME_TYPES.join(",")}
                        className="sr-only"
                        disabled={isUploading}
                        id="project-image"
                        onChange={(event) => {
                          handleFileSelection(event.currentTarget.files?.[0]);
                          event.currentTarget.value = "";
                        }}
                        type="file"
                      />
                    </div>
                    {isUploading ? (
                      <div
                        aria-label={`Image upload progress: ${uploadProgress}%`}
                        aria-valuemax={100}
                        aria-valuemin={0}
                        aria-valuenow={uploadProgress}
                        className="mt-4 h-1.5 overflow-hidden rounded-full bg-white/10"
                        role="progressbar"
                      >
                        <div
                          className="h-full rounded-full bg-emerald-300 transition-[width]"
                          style={{ width: `${uploadProgress}%` }}
                        />
                      </div>
                    ) : null}
                  </div>
                </div>
              </div>
              <FieldError errors={state.fieldErrors} field="image" />
              {uploadError ? (
                <p
                  aria-live="polite"
                  className="mt-2 text-xs text-rose-300"
                  role="alert"
                >
                  {uploadError}
                </p>
              ) : null}
            </div>

            <div>
              <label
                className="text-sm font-medium text-slate-200"
                htmlFor="liveUrl"
              >
                Live project URL
                <span className="ml-1 font-normal text-slate-500">(optional)</span>
              </label>
              <input
                aria-describedby={
                  state.fieldErrors?.liveUrl ? "liveUrl-error" : undefined
                }
                aria-invalid={Boolean(state.fieldErrors?.liveUrl)}
                className={inputClassName}
                defaultValue={project?.liveUrl ?? ""}
                id="liveUrl"
                maxLength={2_048}
                name="liveUrl"
                placeholder="https://example.com"
                type="url"
              />
              <FieldError errors={state.fieldErrors} field="liveUrl" />
            </div>

            <div>
              <label
                className="text-sm font-medium text-slate-200"
                htmlFor="githubUrl"
              >
                GitHub URL
                <span className="ml-1 font-normal text-slate-500">(optional)</span>
              </label>
              <input
                aria-describedby={
                  state.fieldErrors?.githubUrl ? "githubUrl-error" : undefined
                }
                aria-invalid={Boolean(state.fieldErrors?.githubUrl)}
                className={inputClassName}
                defaultValue={project?.githubUrl ?? ""}
                id="githubUrl"
                maxLength={2_048}
                name="githubUrl"
                placeholder="https://github.com/..."
                type="url"
              />
              <FieldError errors={state.fieldErrors} field="githubUrl" />
            </div>
          </div>

          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-white/10 bg-white/[0.025] p-4">
            <input
              className="mt-0.5 size-4 accent-emerald-400"
              defaultChecked={project?.featured ?? false}
              name="featured"
              type="checkbox"
            />
            <span>
              <span className="block text-sm font-medium text-slate-200">
                Feature this project
              </span>
              <span className="mt-1 block text-xs leading-5 text-slate-500">
                Featured status is stored now; public display is handled in a
                later step.
              </span>
            </span>
          </label>

          {!state.success && state.message ? (
            <p
              aria-live="polite"
              className="rounded-xl border border-rose-400/20 bg-rose-400/[0.07] px-4 py-3 text-sm text-rose-200"
              role="alert"
            >
              {state.message}
            </p>
          ) : null}

          {state.success ? (
            <p
              aria-live="polite"
              className="rounded-xl border border-emerald-400/20 bg-emerald-400/[0.07] px-4 py-3 text-sm text-emerald-200"
              role="status"
            >
              {state.message}
            </p>
          ) : null}

          <footer className="flex flex-col-reverse gap-3 border-t border-white/10 pt-5 sm:flex-row sm:justify-end">
            <button
              className="rounded-xl border border-white/10 px-5 py-3 text-sm font-medium text-slate-300 transition hover:bg-white/5 disabled:opacity-50"
              disabled={isPending || isUploading}
              onClick={closeForm}
              type="button"
            >
              Cancel
            </button>
            <button
              className="rounded-xl bg-emerald-400 px-5 py-3 text-sm font-bold text-slate-950 transition hover:bg-emerald-300 disabled:cursor-wait disabled:opacity-60"
              disabled={isPending || isUploading}
              type="submit"
            >
              {isPending
                ? "Saving…"
                : project
                  ? "Save changes"
                  : "Add project"}
            </button>
          </footer>
        </form>
      </section>
    </div>
  );
}
