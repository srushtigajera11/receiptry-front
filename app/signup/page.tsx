import type { Metadata } from "next";
import Link from "next/link";
import AuthShell from "../_components/auth-shell";
import SignupForm from "./signup-form";

export const metadata: Metadata = {
  title: "Create account · Receiptry",
};

export default function SignupPage() {
  return (
    <AuthShell
      title="Create your account"
      subtitle="A private workspace for your business's invoices and receipts."
      footer={
        <p>
          Already have an account?{" "}
          <Link href="/login" className="font-medium text-accent hover:underline">
            Log in
          </Link>
        </p>
      }
    >
      <SignupForm />
    </AuthShell>
  );
}
