"use client";

// Shared by the review screen's workflow actions: the API call helper,
// the supplier email links and the form pieces every dialog uses.

import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { CopyIcon, MailIcon } from "@/app/_components/icons";

// ---------------------------------------------------------------------------
// Shared
// ---------------------------------------------------------------------------

type Result = { ok: true; body: unknown } | { ok: false; message: string };

/** POSTs (or DELETEs) to the API; on 401 goes to the login page. */
export function useApi() {
  const router = useRouter();
  return async function call(path: string, options: { method?: string; body?: unknown } = {}): Promise<Result> {
    try {
      const response = await fetch(path, {
        method: options.method ?? "POST",
        headers: options.body ? { "Content-Type": "application/json" } : undefined,
        body: options.body ? JSON.stringify(options.body) : undefined,
      });
      if (response.status === 401) {
        router.push("/login");
        return { ok: false, message: "Please log in again." };
      }
      const body = response.status === 204 ? null : await response.json().catch(() => null);
      if (!response.ok) return { ok: false, message: (body as { error?: { message?: string } })?.error?.message ?? "Something went wrong." };
      return { ok: true, body };
    } catch {
      return { ok: false, message: "Could not reach the server." };
    }
  };
}

// Ways to send the message from the reviewer's own account. These are plain
// links the user clicks: a mail app can only be opened from a click (not after
// waiting on the server), and most people use webmail, where mailto: opens
// nothing. Gmail and Outlook open a ready-filled compose window in a new tab.
export type Email = { to: string | null; subject: string; message: string };

const encode = encodeURIComponent;

function mailtoLink({ to, subject, message }: Email) {
  return `mailto:${to ? encode(to) : ""}?subject=${encode(subject)}&body=${encode(message)}`;
}

function gmailLink({ to, subject, message }: Email) {
  return `https://mail.google.com/mail/?view=cm&fs=1&to=${encode(to ?? "")}&su=${encode(subject)}&body=${encode(message)}`;
}

function outlookLink({ to, subject, message }: Email) {
  return `https://outlook.office.com/mail/deeplink/compose?to=${encode(to ?? "")}&subject=${encode(subject)}&body=${encode(message)}`;
}

/** Gmail · Outlook · email app · copy, for sending (or re-sending) a supplier query. */
export function SendOptions({ email }: { email: Email }) {
  const [copied, setCopied] = useState(false);
  const link = `${buttonBase} border border-line bg-card text-foreground hover:bg-subtle`;
  return (
    <div className="flex flex-wrap gap-2">
      <a href={gmailLink(email)} target="_blank" rel="noopener noreferrer" className={link}>
        <MailIcon className="size-4" /> Gmail
      </a>
      <a href={outlookLink(email)} target="_blank" rel="noopener noreferrer" className={link}>
        <MailIcon className="size-4" /> Outlook
      </a>
      <a href={mailtoLink(email)} className={link} title="Your computer's default email app">
        <MailIcon className="size-4" /> Email app
      </a>
      <button
        type="button"
        className={link}
        onClick={async () =>
          setCopied(await copyText(`${email.to ? `To: ${email.to}\n` : ""}Subject: ${email.subject}\n\n${email.message}`))
        }
      >
        <CopyIcon className="size-4" /> {copied ? "Copied" : "Copy (for WhatsApp)"}
      </button>
    </div>
  );
}

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Clipboard API refused (unfocused page, older browser, plain http on a
    // LAN address): fall back to a hidden textarea and the copy command
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const copied = document.execCommand("copy");
    area.remove();
    return copied;
  }
}

export const buttonBase =
  "inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-1.5 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60";
export const secondary = `${buttonBase} border border-line bg-card text-foreground hover:bg-subtle`;
export const quiet = `${buttonBase} border border-line bg-card text-muted hover:bg-subtle hover:text-foreground`;

export const fieldClass =
  "w-full rounded-xl border border-line bg-card px-3 py-2 text-sm text-foreground outline-none transition-colors focus:border-accent focus:ring-2 focus:ring-accent/20";

export function Field({ label, hint, children }: { label: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-foreground">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  );
}

export function ErrorText({ message }: { message: string | null }) {
  return message ? (
    <p role="alert" className="mt-2 text-sm text-red-600">
      {message}
    </p>
  ) : null;
}

/** A required "why" box, used by approve-with-exception, accept, reopen. */
export function ReasonField({ value, onChange, label, placeholder }: { value: string; onChange: (v: string) => void; label: string; placeholder: string }) {
  return (
    <Field label={label} hint={`${value.length}/500 · saved in the history`}>
      <textarea
        value={value}
        onChange={(event) => onChange(event.target.value)}
        maxLength={500}
        rows={3}
        placeholder={placeholder}
        className={fieldClass}
        autoFocus
      />
    </Field>
  );
}
