"use client";

import Link from "next/link";
import { useState } from "react";

type AcceptedLink = {
  businessName: string;
  customerName: string;
  linkedAt: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function isAcceptedLink(value: unknown): value is AcceptedLink {
  return (
    isRecord(value) &&
    typeof value.businessName === "string" &&
    typeof value.customerName === "string" &&
    typeof value.linkedAt === "string"
  );
}

export default function CustomerLinkAcceptance({
  token,
  email,
}: {
  token: string;
  email: string;
}) {
  const [acceptedLink, setAcceptedLink] = useState<AcceptedLink | null>(null);
  const [isAccepting, setIsAccepting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function acceptInvitation() {
    setIsAccepting(true);
    setErrorMessage(null);
    try {
      const response = await fetch("/api/customer-link/accept", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      const result = (await response.json().catch(() => null)) as
        | { link?: unknown; error?: string }
        | null;
      if (!response.ok) {
        throw new Error(result?.error || "This invitation could not be accepted.");
      }
      if (!isAcceptedLink(result?.link)) {
        throw new Error("The server returned an invalid customer link.");
      }
      setAcceptedLink(result.link);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "This invitation could not be accepted.",
      );
    } finally {
      setIsAccepting(false);
    }
  }

  if (acceptedLink) {
    return (
      <>
        <p className="eyebrow">Account connected</p>
        <h1>Customer record linked</h1>
        <p className="auth-description">
          {acceptedLink.customerName} at {acceptedLink.businessName} is now linked to your
          account.
        </p>
        <Link className="primary-button customer-link-account-button" href="/account">
          Go to my account
        </Link>
      </>
    );
  }

  return (
    <>
      <p className="eyebrow">Customer account</p>
      <h1>Review this link</h1>
      <p className="auth-description">
        You are signed in as <strong>{email}</strong>. Accepting will connect one customer
        record from a tailoring business to this Goodtailor account. It will not give the
        business access to any other customer records or measurements.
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
        {isAccepting ? "Accepting..." : "Accept and link my account"}
      </button>
      <Link className="customer-link-cancel" href="/account">
        Cancel and return to my account
      </Link>
    </>
  );
}
