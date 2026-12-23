"use client";

import { LogOut } from "lucide-react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth/client";

export default function SignOutButton({ compact = false }: { compact?: boolean }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function signOut() {
    setPending(true);
    setErrorMessage(null);

    try {
      const { error } = await authClient.signOut();
      if (error) {
        setErrorMessage(error.message || "Could not sign out. Please try again.");
        return;
      }
      router.replace("/auth/sign-in");
    } catch {
      setErrorMessage("Could not sign out. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className={`sign-out-control${compact ? " compact" : ""}`}>
      <button
        className={compact ? "icon-button mobile-profile" : "sign-out-button"}
        type="button"
        aria-label={compact ? "Sign out" : undefined}
        disabled={pending}
        onClick={signOut}
      >
        <LogOut size={18} aria-hidden="true" />
        {!compact && <span>{pending ? "Signing out..." : "Sign out"}</span>}
      </button>
      {errorMessage && (
        <span className="sign-out-error" role="alert">
          {errorMessage}
        </span>
      )}
    </div>
  );
}
