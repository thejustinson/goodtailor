"use client";

import Link from "next/link";
import { useState } from "react";
import { businessRoleLabels, isBusinessRole } from "@/lib/permissions";

type AcceptedMembership = {
  businessId: string;
  businessName: string;
  role: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function isAcceptedMembership(value: unknown): value is AcceptedMembership {
  return (
    isRecord(value) &&
    typeof value.businessId === "string" &&
    typeof value.businessName === "string" &&
    typeof value.role === "string"
  );
}

export default function StaffInviteAcceptance({
  token,
  email,
}: {
  token: string;
  email: string;
}) {
  const [membership, setMembership] = useState<AcceptedMembership | null>(null);
  const [isAccepting, setIsAccepting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function acceptInvitation() {
    setIsAccepting(true);
    setErrorMessage(null);
    try {
      const response = await fetch("/api/staff-invite/accept", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      const result = (await response.json().catch(() => null)) as
        | { membership?: unknown; error?: string }
        | null;
      if (!response.ok) {
        throw new Error(result?.error || "This invitation could not be accepted.");
      }
      if (!isAcceptedMembership(result?.membership)) {
        throw new Error("The server returned an invalid membership.");
      }
      setMembership(result.membership);
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "This invitation could not be accepted.",
      );
    } finally {
      setIsAccepting(false);
    }
  }

  if (membership) {
    const roleLabel = isBusinessRole(membership.role)
      ? businessRoleLabels[membership.role]
      : membership.role;
    return (
      <>
        <p className="eyebrow">Team membership active</p>
        <h1>Welcome to {membership.businessName}</h1>
        <p className="auth-description">
          Your account is now an active <strong>{roleLabel}</strong> member of{" "}
          <strong>{membership.businessName}</strong>.
        </p>
        <Link className="primary-button customer-link-account-button" href="/">
          Open business workspace
        </Link>
      </>
    );
  }

  return (
    <>
      <p className="eyebrow">Team invitation</p>
      <h1>Review this invitation</h1>
      <p className="auth-description">
        You are signed in as <strong>{email}</strong>. Accepting will add your existing
        Goodtailor identity to this business without creating a duplicate account.
      </p>
      {errorMessage && (
        <p className="customer-error" role="alert">
          {errorMessage}
        </p>
      )}
      <button
        className="primary-button customer-link-account-button"
        type="button"
        onClick={() => void acceptInvitation()}
        disabled={isAccepting}
      >
        {isAccepting ? "Accepting..." : "Accept and join team"}
      </button>
      <Link className="customer-link-cancel" href="/">
        Cancel and return to workspace
      </Link>
    </>
  );
}
