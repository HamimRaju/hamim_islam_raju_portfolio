"use client";

import { Download, FileText, LoaderCircle, Upload } from "lucide-react";
import { useRef, useState } from "react";
import {
  MAX_RESUME_BYTES,
  RESUME_MIME_TYPE,
} from "@/lib/resume-constraints";
import type { ResumeDTO } from "@/lib/resume";

type ResumeManagerProps = {
  initialResume: ResumeDTO | null;
};

type UploadSignature = {
  apiKey: string;
  cloudName: string;
  publicId: string;
  signature: string;
  timestamp: number;
  allowedFormats: string;
  deliveryType: "upload";
};

type FinalizeResult = {
  resume: ResumeDTO;
  cleanupWarning: boolean;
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
    typeof signature.allowedFormats === "string" &&
    signature.deliveryType === "upload"
  );
}

function isFinalizeResult(value: unknown): value is FinalizeResult {
  if (typeof value !== "object" || value === null) return false;
  const result = value as Record<string, unknown>;
  if (
    typeof result.resume !== "object" ||
    result.resume === null ||
    typeof result.cleanupWarning !== "boolean"
  ) {
    return false;
  }

  const resume = result.resume as Record<string, unknown>;
  return (
    typeof resume.publicId === "string" &&
    typeof resume.url === "string" &&
    typeof resume.updatedAt === "string"
  );
}

function uploadPdfToCloudinary(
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
    formData.append("type", signature.deliveryType);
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
    request.ontimeout = () => reject(new Error("The PDF upload timed out."));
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
            : "Cloudinary rejected this PDF.";
        reject(new Error(errorMessage));
        return;
      }

      if (
        typeof response !== "object" ||
        response === null ||
        !("public_id" in response) ||
        response.public_id !== signature.publicId ||
        !("resource_type" in response) ||
        response.resource_type !== "image" ||
        !("type" in response) ||
        response.type !== signature.deliveryType
      ) {
        reject(new Error("Cloudinary returned an unexpected PDF."));
        return;
      }

      onProgress(100);
      resolve();
    };
    request.send(formData);
  });
}

async function cleanUpTemporaryResume(publicId: string): Promise<void> {
  await fetch("/api/admin/resume/cleanup", {
    method: "POST",
    credentials: "same-origin",
    cache: "no-store",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ publicId }),
  }).catch(() => {});
}

function formatUpdatedDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "recently";
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export default function ResumeManager({
  initialResume,
}: ResumeManagerProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [resume, setResume] = useState(initialResume);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function uploadResume() {
    if (!selectedFile || isUploading) return;

    if (
      selectedFile.type !== RESUME_MIME_TYPE ||
      selectedFile.size <= 0 ||
      selectedFile.size > MAX_RESUME_BYTES
    ) {
      setError("Choose a PDF file that is 10 MB or smaller.");
      return;
    }

    setError("");
    setNotice("");
    setIsUploading(true);
    setUploadProgress(0);
    let publicId = "";

    try {
      const signatureResponse = await fetch("/api/admin/resume/signature", {
        method: "POST",
        credentials: "same-origin",
        cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mimeType: selectedFile.type,
          size: selectedFile.size,
        }),
      });
      const signatureResult: unknown = await signatureResponse.json();

      if (!signatureResponse.ok) {
        const message =
          typeof signatureResult === "object" &&
          signatureResult !== null &&
          "error" in signatureResult &&
          typeof signatureResult.error === "string"
            ? signatureResult.error
            : "A secure upload could not be started.";
        throw new Error(message);
      }
      if (!isUploadSignature(signatureResult)) {
        throw new Error("The upload service returned an invalid signature.");
      }

      publicId = signatureResult.publicId;
      await uploadPdfToCloudinary(
        selectedFile,
        signatureResult,
        setUploadProgress,
      );

      const finalizeResponse = await fetch("/api/admin/resume/finalize", {
        method: "POST",
        credentials: "same-origin",
        cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ publicId }),
      });
      const finalizeResult: unknown = await finalizeResponse.json();

      if (!finalizeResponse.ok) {
        const message =
          typeof finalizeResult === "object" &&
          finalizeResult !== null &&
          "error" in finalizeResult &&
          typeof finalizeResult.error === "string"
            ? finalizeResult.error
            : "The uploaded PDF could not be saved.";
        throw new Error(message);
      }
      if (!isFinalizeResult(finalizeResult)) {
        throw new Error("The uploaded PDF could not be confirmed.");
      }

      setResume(finalizeResult.resume);
      setSelectedFile(null);
      setNotice(
        finalizeResult.cleanupWarning
          ? "Resume updated. The previous file could not be removed from storage."
          : "Resume updated successfully. Your website now serves the new PDF.",
      );
      publicId = "";
    } catch (uploadError) {
      setError(
        uploadError instanceof Error
          ? uploadError.message
          : "The resume could not be uploaded. Try again.",
      );
      if (publicId) await cleanUpTemporaryResume(publicId);
    } finally {
      setIsUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <section
      aria-labelledby="resume-heading"
      className="mt-8 rounded-2xl border border-white/[0.07] bg-[#0a1420] p-5 sm:p-6"
    >
      <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-cyan-400/10 text-cyan-200">
            <FileText aria-hidden="true" className="size-5" />
          </span>
          <div>
            <h2
              className="font-semibold text-white"
              id="resume-heading"
            >
              Website resume
            </h2>
            {resume ? (
              <>
                <p className="mt-1 text-sm text-slate-400">
                  Active PDF · Updated {formatUpdatedDate(resume.updatedAt)}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <a
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-2 text-xs font-medium text-slate-200 transition hover:border-cyan-300/30 hover:text-cyan-100"
                    href="/resume"
                    rel="noreferrer"
                    target="_blank"
                  >
                    Preview resume
                  </a>
                  <a
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-2 text-xs font-medium text-slate-200 transition hover:border-cyan-300/30 hover:text-cyan-100"
                    href="/api/resume/download"
                  >
                    <Download aria-hidden="true" className="size-3.5" />
                    Download
                  </a>
                </div>
              </>
            ) : (
              <p className="mt-1 text-sm text-slate-400">
                No uploaded resume yet. The current site PDF remains available
                until you upload a new one.
              </p>
            )}
          </div>
        </div>

        <div className="w-full lg:max-w-md">
          <label
            className="block text-sm font-medium text-slate-200"
            htmlFor="resume-file"
          >
            Upload a new PDF
          </label>
          <input
            accept="application/pdf,.pdf"
            className="mt-2 block w-full cursor-pointer rounded-xl border border-white/10 bg-[#09131f] text-sm text-slate-300 file:mr-4 file:cursor-pointer file:border-0 file:bg-white/[0.06] file:px-4 file:py-3 file:text-sm file:font-medium file:text-slate-200 hover:file:bg-white/10 disabled:cursor-not-allowed disabled:opacity-60"
            disabled={isUploading}
            id="resume-file"
            onChange={(event) => {
              setError("");
              setNotice("");
              setSelectedFile(event.currentTarget.files?.[0] ?? null);
            }}
            ref={inputRef}
            type="file"
          />
          <div className="mt-3 flex items-center justify-between gap-3">
            <p className="min-w-0 truncate text-xs text-slate-500">
              {selectedFile
                ? `${selectedFile.name} · ${(selectedFile.size / (1024 * 1024)).toFixed(1)} MB`
                : "PDF only · 10 MB maximum"}
            </p>
            <button
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-emerald-400 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-50"
              disabled={!selectedFile || isUploading}
              onClick={uploadResume}
              type="button"
            >
              {isUploading ? (
                <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
              ) : (
                <Upload aria-hidden="true" className="size-4" />
              )}
              {isUploading ? "Uploading…" : "Upload resume"}
            </button>
          </div>
        </div>
      </div>

      {isUploading ? (
        <div className="mt-5">
          <div
            aria-label={`Resume upload progress: ${uploadProgress}%`}
            aria-valuemax={100}
            aria-valuemin={0}
            aria-valuenow={uploadProgress}
            className="h-2 overflow-hidden rounded-full bg-white/10"
            role="progressbar"
          >
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-cyan-300 transition-[width]"
              style={{ width: `${uploadProgress}%` }}
            />
          </div>
          <p className="mt-2 text-right text-xs text-slate-500">
            {uploadProgress}%
          </p>
        </div>
      ) : null}

      {error ? (
        <p
          aria-live="polite"
          className="mt-4 rounded-xl border border-rose-400/20 bg-rose-400/[0.06] px-4 py-3 text-sm text-rose-200"
          role="alert"
        >
          {error}
        </p>
      ) : null}
      {notice ? (
        <p
          aria-live="polite"
          className="mt-4 rounded-xl border border-emerald-400/20 bg-emerald-400/[0.06] px-4 py-3 text-sm text-emerald-200"
          role="status"
        >
          {notice}
        </p>
      ) : null}
    </section>
  );
}
