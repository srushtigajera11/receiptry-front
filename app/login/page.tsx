import type { Metadata } from "next";
import Link from "next/link";
import AuthShell from "../_components/auth-shell";
import { DemoButton } from "../_components/auth-helpers";
import LoginForm from "./login-form";

export const metadata: Metadata = {
  title: "Log in · Receiptry",
  description: "Log in to Receiptry, the invoice review workbench for Indian businesses.",
};

export default function LoginPage() {
  return (
    <AuthShell
      title="Log in to Receiptry"
      subtitle="Pick up the invoices waiting for your review."
      panel={{
        heading: "Every invoice checked against the original before it reaches your books.",
        text: "Receiptry reads the supplier, GSTIN, tax and totals from PDFs and photos, and shows where on the page each value came from.",
      }}
      footer={
        <>
          <p>
            New to Receiptry?{" "}
            <Link href="/signup" className="font-medium text-accent underline-offset-4 hover:underline">
              Create an account
            </Link>
          </p>
          <DemoButton />
        </>
      }
    >
      <LoginForm />
    </AuthShell>
  );
}
