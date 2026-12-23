import type { Metadata } from "next";
import Link from "next/link";
import GoogleSignInButton from "../sign-in/google-sign-in-button";

export const metadata: Metadata = {
  title: "Customer sign in",
};

export default function CustomerSignInPage() {
  return (
    <main className="auth-shell">
      <section className="auth-card" aria-labelledby="customer-sign-in-title">
        <div className="auth-brand">
          <span className="brand-mark" aria-hidden="true">
            g
          </span>
          <span>goodtailor</span>
        </div>
        <p className="eyebrow">Your tailoring, in one place</p>
        <h1 id="customer-sign-in-title">Customer account</h1>
        <p className="auth-description">
          Sign in with Google to manage your Goodtailor customer account and linked businesses.
          Your first Google sign-in creates your Goodtailor identity.
        </p>
        <GoogleSignInButton callbackURL="/account" />
        <p className="auth-account-switch">
          Are you a tailor or business? <Link href="/auth/sign-in">Sign in to your workspace</Link>
        </p>
      </section>
    </main>
  );
}
