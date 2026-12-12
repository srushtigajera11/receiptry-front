import type { Metadata } from "next";
import Link from "next/link";
import AuthShell from "../_components/auth-shell";
import { DemoButton } from "../_components/auth-helpers";
import SignupForm from "./signup-form";

export const metadata: Metadata = {
  title: "Create account · Receiptry",
  description: "Create a private Receiptry workspace for your business's invoices and receipts.",
};

export default function SignupPage() {
  return (
    <AuthShell
      title="Create your workspace"
      subtitle="A private workspace for your business's invoices and receipts. Nobody outside it can see them."
      panel={{
        heading: "What happens after you sign up",
        steps: [
          "Upload a PDF, JPG or PNG, up to 10 MB.",
          "Receiptry reads the supplier, GSTIN, tax and totals.",
          "Check each value against the original, then approve.",
          "Export approved expenses as CSV for your accountant.",
        ],
      }}
      footer={
        <>
          <p>
            Already have an account?{" "}
            <Link href="/login" className="font-medium text-accent underline-offset-4 hover:underline">
              Log in
            </Link>
          </p>
          <DemoButton />
        </>
      }
    >
      <SignupForm />
    </AuthShell>
  );
}
