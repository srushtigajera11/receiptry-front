"use client";

import { useRef, useState } from "react";
import type { ChangeEvent, DragEvent } from "react";
import { useRouter } from "next/navigation";
import { AlertIcon, CheckIcon, FileIcon, UploadIcon } from "../../_components/icons";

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

// XMLHttpRequest instead of fetch: fetch can't report upload progress.
function uploadFile(file: File, onProgress: (percent: number) => void): Promise<UploadResult> {
  return new Promise((resolve) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/documents");
    xhr.responseType = "json";

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(Math.round((event.loaded / event.total) * 100));
    };
    xhr.onload = () => {
      const body = xhr.response as
        | { duplicateOf?: { originalFilename: string } | null; error?: { message?: string } }
        | null;
      if (xhr.status === 201) {
        resolve({ ok: true, duplicateOf: body?.duplicateOf?.originalFilename ?? null });
      } else if (xhr.status === 401) {
        resolve({ ok: false, message: "Your session has expired.", unauthenticated: true });
      } else {
        resolve({ ok: false, message: body?.error?.message ?? `Upload failed (${xhr.status}).` });
      }
    };
    xhr.onerror = () => resolve({ ok: false, message: "Could not reach the server." });

    const form = new FormData();
    form.append("file", file);
    xhr.send(form);
  });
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
    <section className="rounded-xl border border-line bg-card p-4 shadow-sm">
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
        className={`flex cursor-pointer flex-col items-center gap-3 rounded-lg border-2 border-dashed px-6 py-8 text-center outline-none transition-colors focus-visible:ring-2 focus-visible:ring-accent sm:flex-row sm:text-left ${
          dragging ? "border-accent bg-accent-soft" : "border-line hover:border-accent/60 hover:bg-subtle/60"
        }`}
      >
        <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent">
          <UploadIcon className="size-5" />
        </span>
        <div className="flex-1">
          <p className="text-sm font-medium">
            {dragging ? "Drop to upload" : (
              <>
                Drag & drop invoices here, or <span className="text-accent">browse</span>
              </>
            )}
          </p>
          <p className="mt-0.5 text-xs text-muted">PDF, JPG or PNG · up to 10 MB each</p>
        </div>
        <span className="hidden rounded-lg bg-accent px-3 py-1.5 text-sm font-medium text-accent-foreground sm:inline-block">
          {busy ? "Uploading…" : "Upload files"}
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
      <span
        className={`flex size-8 shrink-0 items-center justify-center rounded-lg ${
          isError
            ? "bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-300"
            : isDone
              ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-300"
              : "bg-subtle text-muted"
        }`}
      >
        {isError ? <AlertIcon className="size-4" /> : isDone ? <CheckIcon className="size-4" /> : <FileIcon className="size-4" />}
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
          <p className={`mt-0.5 text-xs ${isError ? "text-rose-600 dark:text-rose-400" : item.message ? "text-amber-700 dark:text-amber-400" : "text-muted"}`}>
            {item.message ?? "Uploaded"}
          </p>
        )}
      </div>
    </li>
  );
}
