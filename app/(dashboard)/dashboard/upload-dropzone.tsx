"use client";

import { useRef, useState } from "react";
import type { ChangeEvent, DragEvent } from "react";
import { useRouter } from "next/navigation";
import { AlertIcon, CheckIcon, UploadIcon } from "../../_components/icons";
import FileTypeIcon from "../../_components/file-type-icon";

const MAX_BYTES = 10 * 1024 * 1024; // keep in sync with the API (middleware/upload.ts)
const ACCEPTED_TYPES = ["application/pdf", "image/png", "image/jpeg"];
const ACCEPT_ATTR = ".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg";

type UploadItem = {
  id: string;
  name: string;
  size: number;
  progress: number; // 0–100
  state: "queued" | "uploading" | "done" | "error";
  message?: string; // error text, or a duplicate warning on success
};

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

// Quick client-side check so obviously wrong files fail instantly.
// The API re-checks the real file bytes — this is only for fast feedback.
function validate(file: File): string | null {
  const byExtension = /\.(pdf|png|jpe?g)$/i.test(file.name);
  if (!ACCEPTED_TYPES.includes(file.type) && !byExtension) return "Only PDF, JPG and PNG files are supported.";
  if (file.size > MAX_BYTES) return "Files can be at most 10 MB.";
  if (file.size === 0) return "This file is empty.";
  return null;
}

type UploadResult =
  | { ok: true; duplicateOf: string | null }
  | { ok: false; message: string; unauthenticated?: boolean };

type UploadResponse = { duplicateOf?: { originalFilename: string } | null; error?: { message?: string } } | null;

// XMLHttpRequest instead of fetch: fetch can't report upload progress.
function sendWithProgress(
  method: "POST" | "PUT",
  url: string,
  body: Document | XMLHttpRequestBodyInit,
  headers: Record<string, string>,
  onProgress: (percent: number) => void,
): Promise<{ status: number; body: unknown }> {
  return new Promise((resolve) => {
    const xhr = new XMLHttpRequest();
    xhr.open(method, url);
    xhr.responseType = "json";
    for (const [name, value] of Object.entries(headers)) xhr.setRequestHeader(name, value);
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(Math.round((event.loaded / event.total) * 100));
    };
    xhr.onload = () => resolve({ status: xhr.status, body: xhr.response });
    xhr.onerror = () => resolve({ status: 0, body: null }); // network / CORS failure
    xhr.send(body);
  });
}

function toResult(status: number, body: UploadResponse, okStatuses: number[]): UploadResult {
  if (okStatuses.includes(status)) return { ok: true, duplicateOf: body?.duplicateOf?.originalFilename ?? null };
  if (status === 401) return { ok: false, message: "Your session has expired.", unauthenticated: true };
  if (status === 0) return { ok: false, message: "Could not reach the server." };
  return { ok: false, message: body?.error?.message ?? `Upload failed (${status}).` };
}

// Local development: the file goes to the API as multipart form data.
async function uploadMultipart(file: File, onProgress: (percent: number) => void): Promise<UploadResult> {
  const form = new FormData();
  form.append("file", file);
  const { status, body } = await sendWithProgress("POST", "/api/documents", form, {}, onProgress);
  return toResult(status, body as UploadResponse, [201]);
}

function declaredType(file: File) {
  if (ACCEPTED_TYPES.includes(file.type)) return file.type;
  if (/\.pdf$/i.test(file.name)) return "application/pdf";
  if (/\.png$/i.test(file.name)) return "image/png";
  return "image/jpeg";
}

// Production (object storage): the browser uploads straight to storage with a
// short-lived signed URL, so 10 MB files never pass through the Vercel proxy.
// The API then checks the stored file's real bytes, exactly like multipart.
// If the API has no object storage (local disk) it answers 501 → multipart.
async function uploadFile(file: File, onProgress: (percent: number) => void): Promise<UploadResult> {
  let session: Response;
  try {
    session = await fetch("/api/documents/uploads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ filename: file.name, contentType: declaredType(file), sizeBytes: file.size }),
    });
  } catch {
    return { ok: false, message: "Could not reach the server." };
  }
  if (session.status === 501) return uploadMultipart(file, onProgress);

  const sessionBody = (await session.json().catch(() => null)) as
    | { uploadUrl: string; headers: Record<string, string>; ticket: string; error?: { message?: string } }
    | null;
  if (!session.ok || !sessionBody?.uploadUrl) {
    return toResult(session.status, sessionBody as UploadResponse, []);
  }

  const put = await sendWithProgress("PUT", sessionBody.uploadUrl, file, sessionBody.headers, (percent) =>
    onProgress(Math.min(percent, 99)),
  );
  if (put.status < 200 || put.status >= 300) {
    return { ok: false, message: "The file couldn't be uploaded to storage. Please try again." };
  }

  try {
    const complete = await fetch("/api/documents/uploads/complete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ticket: sessionBody.ticket }),
    });
    const body = (await complete.json().catch(() => null)) as UploadResponse;
    return toResult(complete.status, body, [200, 201]);
  } catch {
    return { ok: false, message: "Could not reach the server." };
  }
}

export default function UploadDropzone() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [items, setItems] = useState<UploadItem[]>([]);
  const [dragging, setDragging] = useState(false);

  const update = (id: string, patch: Partial<UploadItem>) =>
    setItems((current) => current.map((item) => (item.id === id ? { ...item, ...patch } : item)));

  async function handleFiles(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList);

    const queued = files.map((file) => {
      const error = validate(file);
      const item: UploadItem = {
        id: crypto.randomUUID(),
        name: file.name,
        size: file.size,
        progress: 0,
        state: error ? "error" : "queued",
        ...(error ? { message: error } : {}),
      };
      return { file, item };
    });
    setItems((current) => [...queued.map((q) => q.item), ...current]);

    // One at a time keeps progress readable and the server load low
    let uploadedAny = false;
    for (const { file, item } of queued) {
      if (item.state === "error") continue;
      update(item.id, { state: "uploading" });
      const result = await uploadFile(file, (progress) => update(item.id, { progress }));
      if (result.ok) {
        uploadedAny = true;
        update(item.id, {
          state: "done",
          progress: 100,
          ...(result.duplicateOf ? { message: `Same file as "${result.duplicateOf}", uploaded earlier.` } : {}),
        });
      } else {
        update(item.id, { state: "error", message: result.message });
        if (result.unauthenticated) {
          router.push("/login");
          return;
        }
      }
    }

    // Re-render the server components so the new documents appear in the list
    if (uploadedAny) router.refresh();
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    void handleFiles(event.dataTransfer.files);
  }

  function onInputChange(event: ChangeEvent<HTMLInputElement>) {
    void handleFiles(event.target.files);
    event.target.value = ""; // allow picking the same file again
  }

  const busy = items.some((item) => item.state === "uploading" || item.state === "queued");
  const finished = items.filter((item) => item.state === "done" || item.state === "error");

  return (
    <section className="rounded-xl border border-line bg-card p-3">
      <div
        role="button"
        tabIndex={0}
        aria-label="Upload documents: drop files here or press Enter to choose"
        onClick={() => inputRef.current?.click()}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={`flex cursor-pointer flex-col items-center gap-3 rounded-lg border border-dashed px-4 py-4 text-center transition-colors sm:flex-row sm:text-left ${
          dragging ? "border-accent bg-accent-soft" : "border-line-strong hover:border-accent hover:bg-stone-50"
        }`}
      >
        <UploadIcon className="size-5 shrink-0 text-stone-400" aria-hidden="true" />
        <div className="flex-1">
          <p className="text-sm font-medium">
            {dragging ? "Drop to upload" : (
              <>
                Drop invoices or receipts here, or <span className="text-accent underline-offset-2 hover:underline">choose files</span>
              </>
            )}
          </p>
          <p className="mt-0.5 text-xs text-muted">PDF, JPG or PNG · up to 10 MB each</p>
        </div>
        <span className="hidden rounded-lg bg-accent px-3 py-1.5 text-sm font-medium text-accent-foreground sm:inline-block">
          {busy ? "Uploading…" : "Upload"}
        </span>
        <input ref={inputRef} type="file" accept={ACCEPT_ATTR} multiple hidden onChange={onInputChange} />
      </div>

      {items.length > 0 && (
        <div className="mt-3">
          <ul className="divide-y divide-line">
            {items.map((item) => (
              <UploadRow key={item.id} item={item} />
            ))}
          </ul>
          {!busy && finished.length > 0 && (
            <button
              type="button"
              onClick={() => setItems([])}
              className="mt-2 text-xs font-medium text-muted hover:text-foreground"
            >
              Clear list
            </button>
          )}
        </div>
      )}
    </section>
  );
}

function UploadRow({ item }: { item: UploadItem }) {
  const isError = item.state === "error";
  const isDone = item.state === "done";

  return (
    <li className="flex items-center gap-3 py-2.5">
      {/* The file's type, with a small done / error mark on its corner */}
      <span className="relative shrink-0">
        <FileTypeIcon filename={item.name} />
        {(isDone || isError) && (
          <span
            className={`absolute -bottom-1 -right-1.5 flex size-4 items-center justify-center rounded-full text-white ring-2 ring-white ${
              isError ? "bg-red-600" : "bg-teal-600"
            }`}
          >
            {isError ? <AlertIcon className="size-2.5" /> : <CheckIcon className="size-2.5" />}
          </span>
        )}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-3">
          <p className="truncate text-sm font-medium" title={item.name}>
            {item.name}
          </p>
          <span className="shrink-0 text-xs tabular-nums text-muted">
            {item.state === "uploading" ? `${item.progress}%` : formatBytes(item.size)}
          </span>
        </div>
        {item.state === "uploading" || item.state === "queued" ? (
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-subtle" role="progressbar" aria-valuenow={item.progress} aria-valuemin={0} aria-valuemax={100} aria-label={`Uploading ${item.name}`}>
            <div className="h-full rounded-full bg-accent transition-[width] duration-200" style={{ width: `${item.progress}%` }} />
          </div>
        ) : (
          <p className={`mt-0.5 text-xs ${isError ? "text-red-600" : item.message ? "text-amber-700" : "text-muted"}`}>
            {item.message ?? "Uploaded"}
          </p>
        )}
      </div>
    </li>
  );
}
