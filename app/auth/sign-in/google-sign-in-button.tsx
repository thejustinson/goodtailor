"use client";

import { useState } from "react";
import { authClient } from "@/lib/auth/client";

export default function GoogleSignInButton({
  callbackURL = "/",
}: {
  callbackURL?: string;
}) {
  const [pending, setPending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function signInWithGoogle() {
    setPending(true);
    setErrorMessage(null);

    try {
      const { error } = await authClient.signIn.social({
        provider: "google",
        callbackURL,
      });

      if (error) {
        setErrorMessage(error.message || "Google sign-in could not be started.");
      }
    } catch {
      setErrorMessage("Google sign-in could not be started. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="google-sign-in">
      <button
        className="google-sign-in-button"
        type="button"
        onClick={signInWithGoogle}
        disabled={pending}
      >
        <span className="google-mark" aria-hidden="true">
          G
        </span>
        <span>{pending ? "Connecting to Google..." : "Continue with Google"}</span>
      </button>
      {errorMessage && (
        <p className="auth-error" role="alert">
          {errorMessage}
        </p>
      )}
    </div>
  );
}
