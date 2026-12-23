"use client";

import { useCallback, useEffect, useState } from "react";

type LinkStatus = {
  status: "linked" | "pending" | "not_linked";
  isActive: boolean;
  linkedAt: string | null;
  pendingExpiresAt: string | null;
};

function isLinkStatus(value: unknown): value is LinkStatus {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return false;
  }
  const result = value as Record<string, unknown>;
  return (
    (result.status === "linked" ||
      result.status === "pending" ||
      result.status === "not_linked") &&
    typeof result.isActive === "boolean" &&
    (result.linkedAt === null || typeof result.linkedAt === "string") &&
    (result.pendingExpiresAt === null ||
      typeof result.pendingExpiresAt === "string")
  );
}

export default function CustomerAccountLinkControl({
  customerId,
}: {
  customerId: string;
}) {
  const [status, setStatus] = useState<LinkStatus | null>(null);
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [copied, setCopied] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadStatus = useCallback(async () => {
    const response = await fetch(
      `/api/customers/${encodeURIComponent(customerId)}/account-link`,
      { cache: "no-store" },
    );
    const result = (await response.json().catch(() => null)) as
      | (LinkStatus & { error?: string })
      | { error?: string }
      | null;
    if (!response.ok) {
      throw new Error(
        result && "error" in result
          ? result.error || "We could not load account-link status."
          : "We could not load account-link status.",
      );
    }
    if (!isLinkStatus(result)) {
      throw new Error("The server returned an invalid account-link status.");
    }
    setStatus(result);
  }, [customerId]);

  useEffect(() => {
    let active = true;
    async function initialize() {
      try {
        await loadStatus();
      } catch (error) {
        if (active) {
          setErrorMessage(
            error instanceof Error
              ? error.message
              : "We could not load account-link status.",
          );
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }
    void initialize();
    return () => {
      active = false;
    };
  }, [loadStatus]);

  async function createInvite() {
    setIsCreating(true);
    setErrorMessage(null);
    setCopied(false);
    try {
      const response = await fetch(
        `/api/customers/${encodeURIComponent(customerId)}/account-link`,
        { method: "POST" },
      );
      const result = (await response.json().catch(() => null)) as
        | { token?: unknown; expiresAt?: unknown; error?: string }
        | null;
      if (!response.ok) {
        throw new Error(result?.error || "We could not create the account link.");
      }
      if (
        typeof result?.token !== "string" ||
        !/^[A-Za-z0-9_-]{43}$/.test(result.token) ||
        typeof result.expiresAt !== "string"
      ) {
        throw new Error("The server returned an invalid invitation.");
      }
      const url = new URL("/customer-link", window.location.origin);
      url.searchParams.set("token", result.token);
      setShareUrl(url.toString());
      await loadStatus();
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "We could not create the account link.",
      );
    } finally {
      setIsCreating(false);
    }
  }

  async function copyInvite() {
    if (!shareUrl) {
      return;
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
    } catch {
      setErrorMessage("Copy was unavailable. Select and copy the invitation link instead.");
    }
  }

  return (
    <section className="customer-account-link-card" aria-labelledby="customer-link-title">
      <div>
        <p className="eyebrow">Customer account</p>
        <h2 id="customer-link-title">Link a Goodtailor account</h2>
        <p>
          Invite this customer to connect their Goodtailor account. They must sign in and
          accept before any records are linked.
        </p>
      </div>

      {errorMessage && (
        <p className="customer-error" role="alert">
          {errorMessage}
        </p>
      )}

      {isLoading ? (
        <span className="skeleton-block customer-link-skeleton" aria-label="Loading link status" />
      ) : !status ? (
        <p className="customer-link-pending">Account-link status is unavailable right now.</p>
      ) : status?.status === "linked" ? (
        <p className="customer-account-linked" role="status">
          Account linked on {new Date(status.linkedAt || "").toLocaleDateString()}.
        </p>
      ) : (
        <>
          {status?.status === "pending" && (
            <p className="customer-link-pending">
              An invitation is pending until{" "}
              {new Date(status.pendingExpiresAt || "").toLocaleDateString()}. Creating a new
              link will invalidate the previous one.
            </p>
          )}
          {shareUrl && (
            <div className="customer-link-share">
              <label htmlFor={`customer-link-url-${customerId}`}>One-time invitation link</label>
              <input
                id={`customer-link-url-${customerId}`}
                readOnly
                value={shareUrl}
                onFocus={(event) => event.currentTarget.select()}
              />
              <p>It expires in seven days and can only be accepted once.</p>
            </div>
          )}
          <div className="customer-account-link-actions">
            {shareUrl && (
              <button
                className="secondary-button"
                type="button"
                onClick={() => void copyInvite()}
              >
                {copied ? "Link copied" : "Copy invitation link"}
              </button>
            )}
            {status?.isActive && (
              <button
                className="primary-button"
                type="button"
                onClick={() => void createInvite()}
                disabled={isCreating}
              >
                {isCreating
                  ? "Creating link..."
                  : status.status === "pending"
                    ? "Create a replacement link"
                    : "Create invitation link"}
              </button>
            )}
          </div>
          {!status?.isActive && (
            <p className="customer-link-pending">
              Archived customer records cannot be linked to an account.
            </p>
          )}
        </>
      )}
    </section>
  );
}
