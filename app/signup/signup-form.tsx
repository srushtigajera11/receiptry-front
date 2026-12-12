"use client";

import { useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { useRouter } from "next/navigation";
import PasswordInput from "../_components/password-input";
import { useSlowHint, WakingNote } from "../_components/auth-helpers";

type Field = "organizationName" | "email" | "password";

const INPUT_CLASS =
  "min-h-11 rounded-xl border border-line bg-card px-3 py-2 font-normal text-foreground outline-none transition-colors focus:border-accent focus:ring-2 focus:ring-accent/20 aria-invalid:border-red-400";

export default function SignupForm() {
  const router = useRouter();
  const [values, setValues] = useState<Record<Field, string>>({ organizationName: "", email: "", password: "" });
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<Field, string>>>({});
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const slow = useSlowHint(submitting);

  function update(field: Field, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
    setFieldErrors((current) => ({ ...current, [field]: undefined }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setFieldErrors({});
    setSubmitting(true);

    try {
      // Relative URL: next.config.ts rewrites /api/* to the Express API
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => null);
        const fields = data?.error?.fields as Partial<Record<Field, string>> | undefined;
        if (fields && Object.keys(fields).length > 0) setFieldErrors(fields);
        else setError(data?.error?.message ?? "Sign-up failed. Please try again.");
        return;
      }

      // The API has already started the session: go straight to the workspace
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Could not reach the server. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="mt-6 flex flex-col gap-4">
      <TextField
        field="organizationName"
        label="Business name"
        autoComplete="organization"
        value={values.organizationName}
        error={fieldErrors.organizationName}
        onChange={update}
        maxLength={100}
      />
      <TextField
        field="email"
        label="Work email"
        type="email"
        autoComplete="email"
        value={values.email}
        error={fieldErrors.email}
        onChange={update}
      />
      <TextField
        field="password"
        label="Password"
        type="password"
        autoComplete="new-password"
        value={values.password}
        error={fieldErrors.password}
        hint="At least 8 characters."
        onChange={update}
      />

      <WakingNote show={slow} />

      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="btn-step min-h-11 rounded-xl bg-accent px-3 py-2 text-sm font-medium text-accent-foreground hover:bg-accent-hover disabled:opacity-60"
      >
        {submitting ? "Creating account…" : "Create account"}
      </button>
    </form>
  );
}

function TextField({
  field,
  label,
  type = "text",
  autoComplete,
  value,
  error,
  hint,
  maxLength,
  onChange,
}: {
  field: Field;
  label: string;
  type?: string;
  autoComplete: string;
  value: string;
  error?: string;
  hint?: string;
  maxLength?: number;
  onChange: (field: Field, value: string) => void;
}) {
  const describedBy = error ? `${field}-error` : hint ? `${field}-hint` : undefined;
  const inputProps = {
    name: field,
    autoComplete,
    required: true,
    maxLength,
    value,
    onChange: (e: ChangeEvent<HTMLInputElement>) => onChange(field, e.target.value),
    "aria-invalid": error ? true : undefined,
    "aria-describedby": describedBy,
    className: INPUT_CLASS,
  };

  return (
    <label className="flex flex-col gap-1 text-sm font-medium">
      {label}
      {type === "password" ? (
        <PasswordInput {...inputProps} />
      ) : (
        <input {...inputProps} type={type} />
      )}
      {error ? (
        <span id={`${field}-error`} role="alert" className="text-xs font-normal text-red-600">
          {error}
        </span>
      ) : hint ? (
        <span id={`${field}-hint`} className="text-xs font-normal text-muted">
          {hint}
        </span>
      ) : null}
    </label>
  );
}
