"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { parseUserProfileValues, type UserProfileValues } from "@/lib/user-profile-domain";
import CustomerMeasurements from "./customer-measurements";

type LinkedCustomer = {
  id: string;
  linkedAt: string;
  businessId: string;
  businessName: string;
  customerId: string;
  customerName: string;
};

type AccountProfile = UserProfileValues & {
  userId: string;
  updatedAt: string;
};

type AccountResponse = {
  profile: AccountProfile;
  email: string;
  linkedCustomers: LinkedCustomer[];
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function isAccountProfile(value: unknown): value is AccountProfile {
  return (
    isRecord(value) &&
    typeof value.userId === "string" &&
    typeof value.displayName === "string" &&
    (value.phone === null || typeof value.phone === "string") &&
    typeof value.updatedAt === "string"
  );
}

function isLinkedCustomer(value: unknown): value is LinkedCustomer {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.linkedAt === "string" &&
    typeof value.businessId === "string" &&
    typeof value.businessName === "string" &&
    typeof value.customerId === "string" &&
    typeof value.customerName === "string"
  );
}

function isAccountResponse(value: unknown): value is AccountResponse {
  return (
    isRecord(value) &&
    isAccountProfile(value.profile) &&
    typeof value.email === "string" &&
    Array.isArray(value.linkedCustomers) &&
    value.linkedCustomers.every(isLinkedCustomer)
  );
}

export default function CustomerAccountPortal({ email }: { email: string }) {
  const [profile, setProfile] = useState<AccountProfile | null>(null);
  const [draft, setDraft] = useState<UserProfileValues | null>(null);
  const [linkedCustomers, setLinkedCustomers] = useState<LinkedCustomer[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [unlinkingId, setUnlinkingId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadAccount = useCallback(async () => {
    const response = await fetch("/api/account", { cache: "no-store" });
    const result = (await response.json().catch(() => null)) as
      | (AccountResponse & { error?: string })
      | { error?: string }
      | null;
    if (!response.ok) {
      throw new Error(
        result && "error" in result
          ? result.error || "We could not load your account."
          : "We could not load your account.",
      );
    }
    if (!isAccountResponse(result)) {
      throw new Error("The server returned an invalid account profile.");
    }

    setProfile(result.profile);
    setDraft({
      displayName: result.profile.displayName,
      phone: result.profile.phone,
    });
    setLinkedCustomers(result.linkedCustomers);
  }, []);

  useEffect(() => {
    let active = true;
    async function initialize() {
      try {
        await loadAccount();
      } catch (error) {
        if (active) {
          setErrorMessage(
            error instanceof Error ? error.message : "We could not load your account.",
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
  }, [loadAccount]);

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft) {
      return;
    }

    const values = parseUserProfileValues(draft);
    if (!values) {
      setErrorMessage("Enter a name and a valid phone number.");
      return;
    }

    setIsSaving(true);
    setErrorMessage(null);
    setNotice(null);
    try {
      const response = await fetch("/api/account", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const result = (await response.json().catch(() => null)) as
        | { profile?: unknown; error?: string }
        | null;
      if (!response.ok) {
        throw new Error(result?.error || "We could not save your profile.");
      }
      if (!isAccountProfile(result?.profile)) {
        throw new Error("The server returned an invalid profile.");
      }
      const savedProfile = result.profile;
      setProfile(savedProfile);
      setDraft({ displayName: savedProfile.displayName, phone: savedProfile.phone });
      setNotice("Your profile is up to date.");
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "We could not save your profile.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function unlinkCustomer(link: LinkedCustomer) {
    if (
      !window.confirm(
        `Disconnect your Goodtailor account from ${link.businessName}? Their customer record will remain intact, and this will revoke access to your shared measurement profiles.`,
      )
    ) {
      return;
    }

    setUnlinkingId(link.id);
    setErrorMessage(null);
    setNotice(null);
    try {
      const response = await fetch(`/api/account/links/${encodeURIComponent(link.id)}`, {
        method: "DELETE",
      });
      const result = (await response.json().catch(() => null)) as
        | { error?: string }
        | null;
      if (!response.ok) {
        throw new Error(result?.error || "We could not disconnect this business.");
      }
      setLinkedCustomers((current) => current.filter((item) => item.id !== link.id));
      setNotice(`Your account is no longer linked to ${link.businessName}.`);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "We could not disconnect this business.",
      );
    } finally {
      setUnlinkingId(null);
    }
  }

  if (isLoading) {
    return (
      <section className="customer-account-skeleton" aria-busy="true">
        <span className="skeleton-block" />
        <span className="skeleton-block" />
        <span className="skeleton-block" />
      </section>
    );
  }

  return (
    <section className="customer-account" aria-labelledby="customer-account-title">
      <header className="customer-account-heading">
        <div>
          <p className="eyebrow">Customer account</p>
          <h1 id="customer-account-title">My account</h1>
          <p>Manage your profile and the tailoring businesses linked to you.</p>
          <p className="customer-account-offline-note">
            Profile changes and account links currently require an internet connection.
          </p>
        </div>
      </header>

      {errorMessage && (
        <p className="customer-error" role="alert">
          {errorMessage}
        </p>
      )}
      {notice && (
        <p className="customer-account-notice" role="status">
          {notice}
        </p>
      )}

      <section className="customer-account-card" aria-labelledby="account-profile-title">
        <div className="customer-account-section-heading">
          <div>
            <p className="eyebrow">Personal details</p>
            <h2 id="account-profile-title">Your profile</h2>
          </div>
        </div>
        {profile && draft ? (
          <form className="customer-account-form" onSubmit={saveProfile}>
            <label>
              Name
              <input
                autoComplete="name"
                required
                maxLength={160}
                value={draft.displayName}
                onChange={(event) =>
                  setDraft({ ...draft, displayName: event.target.value })
                }
              />
            </label>
            <label>
              Email
              <input type="email" autoComplete="email" value={email} readOnly />
              <small>Email is managed by your Google sign-in.</small>
            </label>
            <label>
              Phone
              <input
                type="tel"
                autoComplete="tel"
                maxLength={80}
                value={draft.phone ?? ""}
                onChange={(event) =>
                  setDraft({ ...draft, phone: event.target.value || null })
                }
              />
            </label>
            <button className="primary-button" type="submit" disabled={isSaving}>
              {isSaving ? "Saving..." : "Save profile"}
            </button>
          </form>
        ) : (
          <p className="customer-account-empty">Your profile could not be loaded.</p>
        )}
      </section>

      <section className="customer-account-card" aria-labelledby="linked-businesses-title">
        <div className="customer-account-section-heading">
          <div>
            <p className="eyebrow">Connected records</p>
            <h2 id="linked-businesses-title">Linked businesses</h2>
          </div>
          <span>{linkedCustomers.length} linked</span>
        </div>
        {linkedCustomers.length ? (
          <ul className="customer-account-links">
            {linkedCustomers.map((link) => (
              <li key={link.id}>
                <div>
                  <strong>{link.businessName}</strong>
                  <span>
                    Customer record: {link.customerName} · linked{" "}
                    {new Date(link.linkedAt).toLocaleDateString()}
                  </span>
                </div>
                <button
                  className="secondary-button"
                  type="button"
                  onClick={() => void unlinkCustomer(link)}
                  disabled={unlinkingId !== null}
                >
                  {unlinkingId === link.id ? "Disconnecting..." : "Disconnect"}
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="customer-account-empty">
            No businesses are linked yet. A business can share a secure one-time link for you
            to accept.
          </p>
        )}
      </section>

      <CustomerMeasurements
        businesses={linkedCustomers.map(({ businessId, businessName }) => ({
          businessId,
          businessName,
        }))}
      />
    </section>
  );
}
