import type { Metadata } from "next";
import Link from "next/link";
import Logo from "../_components/logo";
import GlassBackdrop from "../_components/glass-backdrop";
import LoginForm from "./login-form";

export const metadata: Metadata = {
  title: "Log in · Receiptry",
};

export default function LoginPage() {
  return (
    <main className="glass flex flex-1 items-center justify-center px-4 py-16">
      <GlassBackdrop />
      <div className="w-full max-w-sm">
        <div className="mb-6 flex justify-center">
          <Logo />
        </div>
        <div className="glass-card-in rounded-3xl border border-line bg-card p-7 shadow-sm">
          <h1 className="glass-title text-lg font-semibold">Log in</h1>
          <p className="mt-1 text-sm text-muted">Review, correct and approve your invoices.</p>
          <LoginForm />
        </div>
        <p className="mt-4 text-center text-sm text-muted">
          New to Receiptry?{" "}
          <Link href="/signup" className="font-medium text-foreground underline-offset-4 hover:underline">
            Create an account
          </Link>
        </p>
        <p className="mt-2 text-center text-xs text-muted">
          Demo account: <span className="font-medium text-foreground">demo@receiptry.com</span> /{" "}
          <span className="font-medium text-foreground">demo1234</span>
        </p>
      </div>
    </main>
  );
}
