import type { Metadata } from "next";
import LoginForm from "./login-form";

export const metadata: Metadata = {
  title: "Log in · Receiptry",
};

export default function LoginPage() {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-16">
      <div className="w-full max-w-sm">
        <h1 className="text-2xl font-semibold">Receiptry</h1>
        <p className="mt-1 text-sm text-neutral-500">Log in to review your invoices.</p>
        <LoginForm />
      </div>
    </main>
  );
}
