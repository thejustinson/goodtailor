import type { Metadata } from "next";
import Link from "next/link";
import GoogleSignInButton from "./google-sign-in-button";

export const metadata: Metadata = {
  title: "Sign in",
};

export default function SignInPage() {
  return (
    <main className="auth-shell">
      <section className="auth-card" aria-labelledby="sign-in-title">
        <div className="auth-brand">
          <span className="brand-mark" aria-hidden="true">
            g
          </span>
          <span>goodtailor</span>
        </div>
        <p className="eyebrow">Your workshop, in sync</p>
        <h1 id="sign-in-title">Welcome back</h1>
        <p className="auth-description">
          Sign in with Google to continue to your tailoring workspace.
        </p>
        <GoogleSignInButton />
        <p className="auth-note">
          Your business dashboard is only available after you sign in.
        </p>
        <p className="auth-account-switch">
          Are you a customer? <Link href="/auth/customer-sign-in">Sign in to your account</Link>
        </p>
      </section>
    </main>
  );
}
