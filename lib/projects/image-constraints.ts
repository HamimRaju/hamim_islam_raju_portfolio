export const MAX_PROJECT_IMAGE_BYTES = 5 * 1024 * 1024;

export const PROJECT_IMAGE_MIME_TYPES = [
  "image/avif",
  "image/gif",
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export const PROJECT_IMAGE_FORMATS = [
  "avif",
  "gif",
  "jpg",
  "jpeg",
  "png",
  "webp",
] as const;

export function isValidProjectImageMetadata(
  value: unknown,
): value is {
  mimeType: (typeof PROJECT_IMAGE_MIME_TYPES)[number];
  size: number;
} {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }

  const metadata = value as Record<string, unknown>;
  return (
    typeof metadata.mimeType === "string" &&
    PROJECT_IMAGE_MIME_TYPES.includes(
      metadata.mimeType as (typeof PROJECT_IMAGE_MIME_TYPES)[number],
    ) &&
    typeof metadata.size === "number" &&
    Number.isSafeInteger(metadata.size) &&
    metadata.size > 0 &&
    metadata.size <= MAX_PROJECT_IMAGE_BYTES
  );
}
