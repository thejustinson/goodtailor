"use client";

import { ArrowLeft, RefreshCw, Save } from "lucide-react";
import Link from "next/link";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import {
  customerChangesBetween,
  customerValueFields,
  isCustomerApiRecord,
  parseCustomerValues,
  type CustomerApiRecord,
  type CustomerRecord,
  type CustomerValues,
} from "@/lib/customer-domain";
import { syncQueuedCustomerOperations } from "@/lib/customer-sync";
import {
  getLocalDatabase,
  type CustomerArchiveOperation,
  type CustomerOperation,
  type CustomerUpdateOperation,
} from "@/lib/local-db";

type CustomerEvent = {
  eventType: string;
  changedFields: string[];
  createdAt: string;
  actorLabel: string;
};

type ProfileResponse = {
  customer: CustomerApiRecord;
  events: CustomerEvent[];
};

type SyncState = "loading" | "online" | "offline" | "pending" | "syncing" | "error";

const fieldLabels: Record<keyof CustomerValues, string> = {
  name: "Name",
  phone: "Phone",
  email: "Email",
  address: "Address",
  preferences: "Preferences",
  notes: "Notes",
};

const eventLabels: Record<string, string> = {
  created: "Customer added",
  updated: "Customer details updated",
  archived: "Customer archived",
  unarchived: "Customer restored",
};

function customerValues(customer: CustomerValues): CustomerValues {
  return {
    name: customer.name,
    phone: customer.phone,
    email: customer.email,
    address: customer.address,
    preferences: customer.preferences,
    notes: customer.notes,
  };
}

function operationCustomerId(operation: CustomerOperation): string {
  switch (operation.kind) {
    case "update":
    case "archive":
    case "unarchive":
      return operation.customerId;
    default:
      return operation.customer.id;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function isProfileResponse(value: unknown): value is ProfileResponse {
  if (
    !isRecord(value) ||
    !isCustomerApiRecord(value.customer) ||
    !Array.isArray(value.events)
  ) {
    return false;
  }
  return value.events.every(
    (event) =>
      isRecord(event) &&
      typeof event.eventType === "string" &&
      Array.isArray(event.changedFields) &&
      event.changedFields.every((field) => typeof field === "string") &&
      typeof event.createdAt === "string" &&
      typeof event.actorLabel === "string",
  );
}

export default function CustomerProfile({
  businessId,
  customerId,
  canUpdate,
  canArchive,
}: {
  businessId: string;
  customerId: string;
  canUpdate: boolean;
  canArchive: boolean;
}) {
  const [customer, setCustomer] = useState<CustomerRecord | null>(null);
  const [events, setEvents] = useState<CustomerEvent[]>([]);
  const [operation, setOperation] = useState<CustomerOperation | null>(null);
  const [draft, setDraft] = useState<CustomerValues | null>(null);
  const [syncState, setSyncState] = useState<SyncState>("loading");
  const [isLoading, setIsLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const syncInProgress = useRef(false);

  const setSyncedCustomer = useCallback(
    async (result: ProfileResponse) => {
      const database = getLocalDatabase();
      const queuedOperations = await database.customerOperations
        .where("businessId")
        .equals(businessId)
        .toArray();
      const matchingOperation = queuedOperations.find(
        (queued) => operationCustomerId(queued) === customerId,
      );
      if (matchingOperation) {
        setOperation(matchingOperation);
        const local = await database.customers.get(customerId);
        if (local?.businessId === businessId) {
          setCustomer({ ...local, archivedAt: local.archivedAt ?? null });
        }
        return;
      }

      const record: CustomerRecord = {
        ...result.customer,
        archivedAt: result.customer.archivedAt ?? null,
        syncState: "synced",
      };
      await database.customers.put(record);
      setCustomer(record);
      setEvents(result.events);
      setOperation(null);
    },
    [businessId, customerId],
  );

  const fetchProfile = useCallback(async () => {
    const response = await fetch(`/api/customers/${encodeURIComponent(customerId)}`, {
      cache: "no-store",
    });
    const result = (await response.json().catch(() => null)) as
      | (ProfileResponse & { error?: string })
      | { error?: string }
      | null;
    if (!response.ok) {
      throw new Error(result && "error" in result ? result.error : "We could not load this customer.");
    }
    if (!isProfileResponse(result)) {
      throw new Error("The server returned an invalid customer profile.");
    }
    await setSyncedCustomer(result);
  }, [customerId, setSyncedCustomer]);

  const syncNow = useCallback(async () => {
    if (syncInProgress.current) {
      return;
    }
    if (!navigator.onLine) {
      setSyncState("offline");
      return;
    }

    syncInProgress.current = true;
    setSyncState("syncing");
    setErrorMessage(null);
    try {
      const result = await syncQueuedCustomerOperations(businessId);
      if (result.error) {
        setSyncState("error");
        setErrorMessage(result.error);
        const database = getLocalDatabase();
        const queuedOperations = await database.customerOperations
          .where("businessId")
          .equals(businessId)
          .toArray();
        const matchingOperation = queuedOperations.find(
          (queued) => operationCustomerId(queued) === customerId,
        );
        if (matchingOperation) {
          setOperation(matchingOperation);
          const local = await database.customers.get(customerId);
          if (local?.businessId === businessId) {
            setCustomer({ ...local, archivedAt: local.archivedAt ?? null });
          }
        }
        return;
      }

      await fetchProfile();
      setSyncState("online");
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "We could not load this customer.",
      );
      setSyncState(navigator.onLine ? "error" : "offline");
    } finally {
      syncInProgress.current = false;
    }
  }, [businessId, customerId, fetchProfile]);

  useEffect(() => {
    let active = true;

    async function initialize() {
      try {
        const database = getLocalDatabase();
        const [local, queuedOperations] = await Promise.all([
          database.customers.get(customerId),
          database.customerOperations
            .where("businessId")
            .equals(businessId)
            .toArray(),
        ]);
        if (!active) {
          return;
        }
        const matchingOperation = queuedOperations.find(
          (queued) => operationCustomerId(queued) === customerId,
        );
        if (local?.businessId === businessId) {
          setCustomer({ ...local, archivedAt: local.archivedAt ?? null });
        }
        if (matchingOperation) {
          setOperation(matchingOperation);
        }
        if (!navigator.onLine) {
          setSyncState("offline");
          if (!local || local.businessId !== businessId) {
            setErrorMessage("This customer is not saved on this device. Connect to load the profile.");
          }
          return;
        }
        await syncNow();
      } catch {
        if (active) {
          setErrorMessage("Local customer storage is unavailable in this browser.");
          setSyncState("error");
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    const retryOnReconnect = () => void syncNow();
    const refreshOnFocus = () => {
      if (document.visibilityState === "visible") {
        void syncNow();
      }
    };
    const markOffline = () => setSyncState("offline");

    void initialize();
    window.addEventListener("online", retryOnReconnect);
    window.addEventListener("offline", markOffline);
    window.addEventListener("focus", refreshOnFocus);
    return () => {
      active = false;
      window.removeEventListener("online", retryOnReconnect);
      window.removeEventListener("offline", markOffline);
      window.removeEventListener("focus", refreshOnFocus);
    };
  }, [businessId, customerId, syncNow]);

  async function saveCustomer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!customer || !draft || operation) {
      return;
    }

    setErrorMessage(null);
    const submitted = parseCustomerValues(draft);
    if (!submitted) {
      setErrorMessage("Check the customer details and correct any invalid fields.");
      return;
    }

    const changes = customerChangesBetween(customer, submitted);
    if (Object.keys(changes).length === 0) {
      setIsEditing(false);
      return;
    }

    setIsSaving(true);
    const nextOperation: CustomerUpdateOperation = {
      id: crypto.randomUUID(),
      businessId,
      customerId,
      kind: "update",
      expectedRevision: customer.revision,
      changes,
      createdAt: new Date().toISOString(),
    };
    const updatedCustomer: CustomerRecord = {
      ...customer,
      ...changes,
      syncState: "pending",
    };

    try {
      const database = getLocalDatabase();
      await database.transaction(
        "rw",
        database.customers,
        database.customerOperations,
        async () => {
          await database.customers.put(updatedCustomer);
          await database.customerOperations.add(nextOperation);
        },
      );
      setCustomer(updatedCustomer);
      setOperation(nextOperation);
      setIsEditing(false);
      setSyncState(navigator.onLine ? "pending" : "offline");
      if (navigator.onLine) {
        await syncNow();
      }
    } catch {
      setErrorMessage("The change was not saved. Your edits are still in the form.");
    } finally {
      setIsSaving(false);
    }
  }

  async function queueArchiveAction(action: "archive" | "unarchive") {
    if (!customer || operation || !canArchive) {
      return;
    }
    if (
      action === "archive" &&
      !window.confirm(`Archive ${customer.name}? You can restore this record later.`)
    ) {
      return;
    }

    setIsSaving(true);
    setErrorMessage(null);
    const now = new Date().toISOString();
    const nextOperation: CustomerArchiveOperation = {
      id: crypto.randomUUID(),
      businessId,
      customerId,
      kind: action,
      expectedRevision: customer.revision,
      createdAt: now,
    };
    const updatedCustomer: CustomerRecord = {
      ...customer,
      archivedAt: action === "archive" ? now : null,
      updatedAt: now,
      syncState: "pending",
    };

    try {
      const database = getLocalDatabase();
      await database.transaction(
        "rw",
        database.customers,
        database.customerOperations,
        async () => {
          await database.customers.put(updatedCustomer);
          await database.customerOperations.add(nextOperation);
        },
      );
      setCustomer(updatedCustomer);
      setOperation(nextOperation);
      setSyncState(navigator.onLine ? "pending" : "offline");
      if (navigator.onLine) {
        await syncNow();
      }
    } catch {
      setErrorMessage("The change was not saved. Please try again.");
    } finally {
      setIsSaving(false);
    }
  }

  async function resolveConflict(choice: "keep-local" | "use-server") {
    if (!operation?.conflictCustomer || !customer) {
      return;
    }
    const serverCustomer = operation.conflictCustomer;
    const database = getLocalDatabase();

    if (choice === "use-server") {
      if (!window.confirm("Discard your unsynced changes and use the server version?")) {
        return;
      }
    }

    setIsSaving(true);
    setErrorMessage(null);
    try {
      if (choice === "use-server") {
        await database.transaction(
          "rw",
          database.customers,
          database.customerOperations,
          async () => {
            await database.customerOperations.delete(operation.id);
            await database.customers.put({
              ...serverCustomer,
              syncState: "synced",
            });
          },
        );
        setCustomer({ ...serverCustomer, syncState: "synced" });
        setOperation(null);
        setSyncState("online");
        try {
          await fetchProfile();
        } catch {
          setErrorMessage(
            "The server version is restored locally, but its activity history could not be refreshed.",
          );
          setSyncState(navigator.onLine ? "error" : "offline");
        }
        return;
      }

      const rebasedOperation: CustomerOperation | null =
        operation.kind === "update"
          ? {
              ...operation,
              id: crypto.randomUUID(),
              expectedRevision: serverCustomer.revision,
              createdAt: new Date().toISOString(),
              lastError: undefined,
              conflictCustomer: undefined,
            }
          : operation.kind === "archive" || operation.kind === "unarchive"
            ? {
                ...operation,
                id: crypto.randomUUID(),
                expectedRevision: serverCustomer.revision,
                createdAt: new Date().toISOString(),
                lastError: undefined,
                conflictCustomer: undefined,
              }
            : null;

      if (!rebasedOperation) {
        return;
      }
      const updatedCustomer: CustomerRecord = {
        ...serverCustomer,
        ...(rebasedOperation.kind === "update" ? rebasedOperation.changes : {}),
        archivedAt:
          rebasedOperation.kind === "archive"
            ? new Date().toISOString()
            : rebasedOperation.kind === "unarchive"
              ? null
              : serverCustomer.archivedAt,
        syncState: "pending",
      };
      await database.transaction(
        "rw",
        database.customers,
        database.customerOperations,
        async () => {
          await database.customerOperations.delete(operation.id);
          await database.customerOperations.add(rebasedOperation);
          await database.customers.put(updatedCustomer);
        },
      );
      setOperation(rebasedOperation);
      setCustomer(updatedCustomer);
      setSyncState(navigator.onLine ? "pending" : "offline");
      if (navigator.onLine) {
        await syncNow();
      }
    } catch {
      setErrorMessage("We could not apply that choice. Your local change is still saved.");
      setSyncState(navigator.onLine ? "error" : "offline");
    } finally {
      setIsSaving(false);
    }
  }

  if (isLoading) {
    return (
      <section className="customer-profile-skeleton" aria-busy="true">
        <span className="skeleton-block" />
        <span className="skeleton-block" />
        <span className="skeleton-block" />
      </section>
    );
  }

  if (!customer) {
    return (
      <section className="customer-profile">
        <Link className="text-button" href="/customers">
          <ArrowLeft size={17} aria-hidden="true" />
          Back to customers
        </Link>
        <div className="empty-state customer-empty-state">
          <h1>Customer unavailable</h1>
          <p>{errorMessage || "Connect to load this customer profile."}</p>
        </div>
      </section>
    );
  }

  const hasPendingMutation = Boolean(operation);
  const isArchived = Boolean(customer.archivedAt);
  const statusLabel =
    syncState === "syncing"
      ? "Syncing"
      : syncState === "error"
        ? "Sync error"
        : syncState === "offline"
          ? "Offline"
          : syncState === "pending"
            ? "Changes pending"
            : "Online";

  return (
    <section className="customer-profile" aria-labelledby="customer-profile-title">
      <Link className="text-button customer-profile-back" href="/customers">
        <ArrowLeft size={17} aria-hidden="true" />
        Customers
      </Link>

      <header className="customer-profile-header">
        <div>
          <p className="eyebrow">Customer profile</p>
          <h1 id="customer-profile-title">{customer.name}</h1>
        </div>
        <span className={`customer-sync-status status-${syncState}`} role="status" aria-live="polite">
          <span className="customer-sync-dot" aria-hidden="true" />
          {statusLabel}
        </span>
      </header>

      {errorMessage && (
        <p className="customer-error" role="alert">
          {errorMessage}
        </p>
      )}

      {operation?.conflictCustomer && (
        <section className="customer-conflict" aria-labelledby="customer-conflict-title">
          <div>
            <p className="eyebrow">Needs your decision</p>
            <h2 id="customer-conflict-title">This record changed on another device</h2>
            <p>
              Your local change is still saved here. Choose which version to keep, or
              reapply only your changed fields to the latest record.
            </p>
          </div>
          {operation.kind === "update" && (
            <ul className="customer-conflict-fields">
              {customerValueFields.map((field) => {
                if (!Object.prototype.hasOwnProperty.call(operation.changes, field)) {
                  return null;
                }
                const localValue = operation.changes[field] ?? "—";
                const serverValue = operation.conflictCustomer?.[field] ?? "—";
                return (
                  <li key={field}>
                    <strong>{fieldLabels[field]}</strong>
                    <span>Server: {serverValue || "—"}</span>
                    <span>Your change: {localValue || "—"}</span>
                  </li>
                );
              })}
            </ul>
          )}
          <div className="customer-conflict-actions">
            <button
              className="secondary-button"
              type="button"
              onClick={() => void resolveConflict("use-server")}
              disabled={isSaving}
            >
              Discard my changes
            </button>
            <button
              className="primary-button"
              type="button"
              onClick={() => void resolveConflict("keep-local")}
              disabled={isSaving}
            >
              Reapply my changes
            </button>
          </div>
        </section>
      )}

      <section className="customer-profile-card" aria-label="Contact and customer details">
        {isArchived && (
          <p className="customer-archived-notice">
            Archived customer — this record is retained and can be restored.
          </p>
        )}

        {isEditing && draft ? (
          <form className="customer-form" onSubmit={saveCustomer}>
            <div className="customer-form-grid">
              <label>
                Name
                <input
                  autoComplete="name"
                  required
                  maxLength={160}
                  value={draft.name}
                  onChange={(event) => setDraft({ ...draft, name: event.target.value })}
                />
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
              <label>
                Email
                <input
                  type="email"
                  autoComplete="email"
                  maxLength={254}
                  value={draft.email ?? ""}
                  onChange={(event) =>
                    setDraft({ ...draft, email: event.target.value || null })
                  }
                />
              </label>
              <label>
                Address
                <input
                  autoComplete="street-address"
                  maxLength={500}
                  value={draft.address ?? ""}
                  onChange={(event) =>
                    setDraft({ ...draft, address: event.target.value || null })
                  }
                />
              </label>
              <label>
                Preferences
                <input
                  maxLength={2000}
                  value={draft.preferences ?? ""}
                  onChange={(event) =>
                    setDraft({ ...draft, preferences: event.target.value || null })
                  }
                />
              </label>
              <label className="customer-notes-field">
                Notes
                <textarea
                  rows={4}
                  maxLength={4000}
                  value={draft.notes ?? ""}
                  onChange={(event) =>
                    setDraft({ ...draft, notes: event.target.value || null })
                  }
                />
              </label>
            </div>
            <div className="customer-form-actions">
              <button
                className="secondary-button"
                type="button"
                onClick={() => setIsEditing(false)}
                disabled={isSaving}
              >
                Cancel
              </button>
              <button className="primary-button" type="submit" disabled={isSaving}>
                <Save size={17} aria-hidden="true" />
                {isSaving ? "Saving..." : "Save changes"}
              </button>
            </div>
          </form>
        ) : (
          <>
            <dl className="customer-profile-details">
              <div>
                <dt>Phone</dt>
                <dd>{customer.phone || "Not provided"}</dd>
              </div>
              <div>
                <dt>Email</dt>
                <dd>{customer.email || "Not provided"}</dd>
              </div>
              <div>
                <dt>Address</dt>
                <dd>{customer.address || "Not provided"}</dd>
              </div>
              <div>
                <dt>Preferences</dt>
                <dd>{customer.preferences || "Not provided"}</dd>
              </div>
              <div className="customer-profile-notes">
                <dt>Notes</dt>
                <dd>{customer.notes || "No notes"}</dd>
              </div>
            </dl>
            <div className="customer-profile-actions">
              {canUpdate && !isArchived && (
                <button
                  className="primary-button"
                  type="button"
                  onClick={() => {
                    if (customer.syncState !== "synced" || hasPendingMutation) {
                      setErrorMessage("Sync or resolve the pending change before editing again.");
                      return;
                    }
                    setDraft(customerValues(customer));
                    setIsEditing(true);
                  }}
                  disabled={hasPendingMutation || isSaving}
                >
                  Edit customer
                </button>
              )}
              {canArchive && (
                <button
                  className="secondary-button"
                  type="button"
                  onClick={() => void queueArchiveAction(isArchived ? "unarchive" : "archive")}
                  disabled={hasPendingMutation || isSaving}
                >
                  {isArchived ? "Restore customer" : "Archive customer"}
                </button>
              )}
              {syncState === "error" && (
                <button
                  className="text-button"
                  type="button"
                  onClick={() => void syncNow()}
                  disabled={isSaving}
                >
                  <RefreshCw size={15} aria-hidden="true" />
                  Retry sync
                </button>
              )}
            </div>
            <p className="customer-form-note">
              Changes are saved on this device first and sync when a connection is available.
            </p>
          </>
        )}
      </section>

      <section className="customer-activity" aria-labelledby="customer-activity-title">
        <div className="customer-list-heading">
          <h2 id="customer-activity-title">Customer history</h2>
        </div>
        {events.length ? (
          <ol className="customer-activity-list">
            {events.map((event, index) => (
              <li key={`${event.eventType}-${event.createdAt}-${index}`}>
                <span className="customer-activity-dot" aria-hidden="true" />
                <div>
                  <strong>
                    {eventLabels[event.eventType] || "Customer record changed"}
                    {event.eventType === "updated" && event.changedFields.length > 0
                      ? `: ${event.changedFields
                          .map((field) => fieldLabels[field as keyof CustomerValues] || field)
                          .join(", ")}`
                      : ""}
                  </strong>
                  <span>
                    {event.actorLabel} · {new Date(event.createdAt).toLocaleString()}
                  </span>
                </div>
              </li>
            ))}
          </ol>
        ) : (
          <p className="customer-detail">No activity recorded yet.</p>
        )}
      </section>
    </section>
  );
}
