export const MAX_RESUME_BYTES = 10 * 1024 * 1024;
export const RESUME_MIME_TYPE = "application/pdf";

export function isValidResumeMetadata(
  value: unknown,
): value is { mimeType: typeof RESUME_MIME_TYPE; size: number } {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }

  const metadata = value as Record<string, unknown>;
  return (
    metadata.mimeType === RESUME_MIME_TYPE &&
    typeof metadata.size === "number" &&
    Number.isSafeInteger(metadata.size) &&
    metadata.size > 0 &&
    metadata.size <= MAX_RESUME_BYTES
  );
}
