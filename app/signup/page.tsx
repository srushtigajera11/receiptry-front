import type { Metadata } from "next";
import Link from "next/link";
import Logo from "../_components/logo";
import GlassBackdrop from "../_components/glass-backdrop";
import SignupForm from "./signup-form";

export const metadata: Metadata = {
  title: "Create account · Receiptry",
};

export default function SignupPage() {
  return (
    <main className="glass flex flex-1 items-center justify-center px-4 py-16">
      <GlassBackdrop />
      <div className="w-full max-w-sm">
        <div className="mb-6 flex justify-center">
          <Logo />
        </div>
        <div className="glass-card-in rounded-3xl border border-line bg-card p-7 shadow-sm">
          <h1 className="glass-title text-lg font-semibold">Create your account</h1>
          <p className="mt-1 text-sm text-muted">
            Get a private workspace for your business&apos;s invoices and receipts.
          </p>
          <SignupForm />
        </div>
        <p className="mt-4 text-center text-sm text-muted">
          Already have an account?{" "}
          <Link href="/login" className="font-medium text-foreground underline-offset-4 hover:underline">
            Log in
          </Link>
        </p>
      </div>
    </main>
  );
}
