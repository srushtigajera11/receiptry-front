import type { Metadata } from "next";
import Link from "next/link";
import AuthShell from "../_components/auth-shell";
import LoginForm from "./login-form";

export const metadata: Metadata = {
  title: "Log in · Receiptry",
};

export default function LoginPage() {
  return (
    <AuthShell
      title="Log in"
      subtitle="Review, correct and approve your invoices."
      footer={
        <>
          <p>
            New to Receiptry?{" "}
            <Link href="/signup" className="font-medium text-accent hover:underline">
              Create an account
            </Link>
          </p>
          <p className="rounded-lg border border-line bg-card px-3 py-2 text-xs">
            Trying it out? Use the demo account <span className="font-medium text-foreground">demo@receiptry.com</span> with password{" "}
            <span className="font-medium text-foreground">demo1234</span>.
          </p>
        </>
      }
    >
      <LoginForm />
    </AuthShell>
  );
}
