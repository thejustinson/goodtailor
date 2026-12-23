"use client";

import { Plus, RefreshCw, Search, X } from "lucide-react";
import Link from "next/link";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";
import {
  getLocalDatabase,
  type CustomerCreateOperation,
  type CustomerRecord,
} from "@/lib/local-db";
import {
  cacheSyncedCustomers,
  syncQueuedCustomerOperations,
} from "@/lib/customer-sync";

type SyncState = "loading" | "online" | "offline" | "pending" | "syncing" | "error";
type ApiCustomer = Omit<CustomerRecord, "syncState">;
type CustomerPage = {
  customers: ApiCustomer[];
  nextCursor: string | null;
};

const syncLabels: Record<SyncState, string> = {
  loading: "Loading customers",
  online: "Online",
  offline: "Offline",
  pending: "Changes pending",
  syncing: "Syncing",
  error: "Sync error",
};

async function loadCustomerPage(
  cursor: string | null,
  includeArchived: boolean,
): Promise<CustomerPage> {
  const search = new URLSearchParams();
  if (cursor) {
    search.set("cursor", cursor);
  }
  if (includeArchived) {
    search.set("includeArchived", "true");
  }
  const queryString = search.toString();
  const query = queryString ? `?${queryString}` : "";
  const response = await fetch(`/api/customers${query}`, { cache: "no-store" });
  if (!response.ok) {
    throw new Error("We could not refresh customers from the server.");
  }
  const result = (await response.json()) as CustomerPage;
  if (!Array.isArray(result.customers) || !(result.nextCursor === null || typeof result.nextCursor === "string")) {
    throw new Error("The server returned an invalid customer list.");
  }

  await cacheSyncedCustomers(result.customers);
  return result;
}

export default function CustomerWorkspace({
  businessId,
  canCreate,
}: {
  businessId: string;
  canCreate: boolean;
}) {
  const [customers, setCustomers] = useState<CustomerRecord[]>([]);
  const [search, setSearch] = useState("");
  const [syncState, setSyncState] = useState<SyncState>("loading");
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [showArchived, setShowArchived] = useState(false);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const syncInProgress = useRef(false);

  const refreshLocal = useCallback(async () => {
    const database = getLocalDatabase();
    const [records, operations] = await Promise.all([
      database.customers.where("businessId").equals(businessId).toArray(),
      database.customerOperations.where("businessId").equals(businessId).toArray(),
    ]);
    const queuedIds = new Map<string, CustomerRecord["syncState"]>(
      operations.map((operation) => {
        switch (operation.kind) {
          case "update":
          case "archive":
          case "unarchive":
            return [
              operation.customerId,
              operation.lastError ? "error" : "pending",
            ] as const;
          default:
            return [
              operation.customer.id,
              operation.lastError ? "error" : "pending",
            ] as const;
        }
      }),
    );
    setCustomers(
      records
        .map((record) => ({
          ...record,
          archivedAt: record.archivedAt ?? null,
          syncState: queuedIds.get(record.id) ?? record.syncState,
        }))
        .sort((left, right) => left.name.localeCompare(right.name)),
    );
    return operations.length;
  }, [businessId]);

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
      const syncResult = await syncQueuedCustomerOperations(businessId);
      const page = await loadCustomerPage(null, showArchived);
      setNextCursor(page.nextCursor);
      const queuedCount = await refreshLocal();

      if (syncResult.error) {
        setErrorMessage(syncResult.error);
        setSyncState("error");
      } else {
        setSyncState(queuedCount > 0 ? "pending" : "online");
      }
    } catch {
      const queuedCount = await refreshLocal().catch(() => 0);
      setErrorMessage(
        queuedCount > 0
          ? "Customers are saved on this device, but syncing failed. Retry when you are online."
          : "We could not refresh customers. Your saved customer records remain on this device.",
      );
      setSyncState(navigator.onLine ? "error" : "offline");
    } finally {
      syncInProgress.current = false;
    }
  }, [businessId, refreshLocal, showArchived]);

  useEffect(() => {
    let active = true;
    const database = getLocalDatabase();

    async function initialize() {
      try {
        await database.settings.put({ id: "activeBusinessId", value: businessId });
        const queuedCount = await refreshLocal();
        if (!active) {
          return;
        }
        if (!navigator.onLine) {
          setSyncState("offline");
        } else {
          setSyncState(queuedCount > 0 ? "pending" : "online");
          await syncNow();
        }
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

    const retryOnReconnect = () => {
      setSyncState("syncing");
      void syncNow();
    };
    const markOffline = () => setSyncState("offline");
    const refreshOnFocus = () => {
      if (document.visibilityState === "visible") {
        void syncNow();
      }
    };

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
  }, [businessId, refreshLocal, syncNow]);

  const visibleCustomers = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase();
    return customers.filter((customer) => {
      if (showArchived !== Boolean(customer.archivedAt)) {
        return false;
      }
      if (!normalizedSearch) {
        return true;
      }
      return [customer.name, customer.phone, customer.email]
        .filter(Boolean)
        .some((value) => value?.toLocaleLowerCase().includes(normalizedSearch));
    });
  }, [customers, search, showArchived]);

  async function loadMoreCustomers() {
    if (!nextCursor || isLoadingMore || !navigator.onLine) {
      return;
    }
    setIsLoadingMore(true);
    setErrorMessage(null);
    try {
      const page = await loadCustomerPage(nextCursor, showArchived);
      setNextCursor(page.nextCursor);
      await refreshLocal();
    } catch {
      setErrorMessage("We could not load more customers. Try again when you are online.");
      setSyncState(navigator.onLine ? "error" : "offline");
    } finally {
      setIsLoadingMore(false);
    }
  }

  async function addCustomer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSaving(true);
    setErrorMessage(null);
    const form = event.currentTarget;
    const formData = new FormData(form);
    const customer: CustomerCreateOperation["customer"] = {
      id: crypto.randomUUID(),
      name: String(formData.get("name") ?? "").trim(),
      phone: String(formData.get("phone") ?? "").trim() || null,
      email: String(formData.get("email") ?? "").trim() || null,
      address: String(formData.get("address") ?? "").trim() || null,
      preferences: String(formData.get("preferences") ?? "").trim() || null,
      notes: String(formData.get("notes") ?? "").trim() || null,
    };
    if (!customer.name) {
      setErrorMessage("Enter a customer name.");
      setIsSaving(false);
      return;
    }
    const now = new Date().toISOString();
    const operation: CustomerCreateOperation = {
      id: crypto.randomUUID(),
      businessId,
      kind: "create",
      customerId: customer.id,
      customer,
      createdAt: now,
    };

    try {
      const database = getLocalDatabase();
      await database.transaction(
        "rw",
        database.customers,
        database.customerOperations,
        async () => {
          await database.customers.add({
            ...customer,
            businessId,
            createdAt: now,
            updatedAt: now,
            archivedAt: null,
            revision: 1,
            syncState: "pending",
          });
          await database.customerOperations.add(operation);
        },
      );
      setFormOpen(false);
      form.reset();
      setSyncState(navigator.onLine ? "pending" : "offline");
      await refreshLocal();
      if (navigator.onLine) {
        await syncNow();
      }
    } catch {
      setErrorMessage("The customer was not saved. Your entries are still in the form.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <section className="customer-workspace" aria-labelledby="customer-list-title">
      <div className="customer-toolbar">
        <div className={`customer-sync-status status-${syncState}`} role="status" aria-live="polite">
          <span className="customer-sync-dot" aria-hidden="true" />
          {syncLabels[syncState]}
        </div>
        {(syncState === "pending" || syncState === "error") && (
          <button
            className="text-button customer-retry-button"
            type="button"
            onClick={() => void syncNow()}
          >
            <RefreshCw size={15} aria-hidden="true" />
            Retry sync
          </button>
        )}
      </div>

      {errorMessage && (
        <p className="customer-error" role="alert">
          {errorMessage}
        </p>
      )}

      <div className="customer-actions">
        <label className="customer-search">
          <Search size={18} aria-hidden="true" />
          <span className="sr-only">Search customers</span>
          <input
            type="search"
            placeholder="Search by name, phone or email"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </label>
        {canCreate && (
          <button
            className="primary-button"
            type="button"
            onClick={() => setFormOpen((isOpen) => !isOpen)}
          >
            {formOpen ? <X size={18} /> : <Plus size={18} />}
            {formOpen ? "Close" : "Add customer"}
          </button>
        )}
      </div>

      <div className="customer-list-filter">
        <button
          className="text-button"
          type="button"
          aria-pressed={showArchived}
          onClick={() => {
            setShowArchived((show) => !show);
            setNextCursor(null);
          }}
        >
          {showArchived ? "Hide archived" : "Show archived"}
        </button>
      </div>

      {formOpen && canCreate && (
        <form className="customer-form" onSubmit={addCustomer}>
          <div className="customer-form-heading">
            <div>
              <p className="eyebrow">New record</p>
              <h2>Add a customer</h2>
            </div>
          </div>
          <div className="customer-form-grid">
            <label>
              Name
              <input name="name" autoComplete="name" required maxLength={160} />
            </label>
            <label>
              Phone
              <input name="phone" type="tel" autoComplete="tel" maxLength={80} />
            </label>
            <label>
              Email
              <input name="email" type="email" autoComplete="email" maxLength={254} />
            </label>
            <label>
              Address
              <input name="address" autoComplete="street-address" maxLength={500} />
            </label>
            <label>
              Preferences
              <input name="preferences" maxLength={2000} />
            </label>
            <label className="customer-notes-field">
              Notes
              <textarea name="notes" rows={3} maxLength={4000} />
            </label>
          </div>
          <div className="customer-form-actions">
            <button
              className="secondary-button"
              type="button"
              onClick={() => setFormOpen(false)}
              disabled={isSaving}
            >
              Cancel
            </button>
            <button className="primary-button" type="submit" disabled={isSaving}>
              {isSaving ? "Saving..." : "Save customer"}
            </button>
          </div>
          <p className="customer-form-note">
            Saved on this device first, then synced when a connection is available.
          </p>
        </form>
      )}

      <div className="customer-list-heading">
        <h2 id="customer-list-title">Customer list</h2>
        <span>{customers.length} saved on this device</span>
      </div>

      {isLoading ? (
        <div className="customer-list-skeleton" aria-hidden="true">
          {Array.from({ length: 4 }, (_, index) => (
            <div className="customer-skeleton-card" key={index}>
              <span className="skeleton-block" />
              <span className="skeleton-block" />
            </div>
          ))}
        </div>
      ) : visibleCustomers.length === 0 ? (
        <div className="empty-state customer-empty-state">
          <h3>{search ? "No matching customers" : "No customers yet"}</h3>
          <p>
            {search
              ? "Try a different name, phone number or email."
              : "Add your first customer to start building their tailoring history."}
          </p>
          {!search && canCreate && (
            <button className="primary-button" type="button" onClick={() => setFormOpen(true)}>
              <Plus size={18} aria-hidden="true" />
              Add first customer
            </button>
          )}
        </div>
      ) : (
        <ul className="customer-list">
          {visibleCustomers.map((customer) => (
            <li key={customer.id}>
              <article className="customer-card">
                <div className="customer-card-heading">
                  <h3>
                    <Link className="customer-name-link" href={`/customers/${customer.id}`}>
                      {customer.name}
                    </Link>
                  </h3>
                  {customer.syncState !== "synced" && (
                    <span className={`customer-record-sync status-${customer.syncState}`}>
                      {customer.syncState === "error" ? "Sync error" : "Pending sync"}
                    </span>
                  )}
                  {customer.archivedAt && (
                    <span className="customer-record-sync status-offline">Archived</span>
                  )}
                </div>
                <div className="customer-contact">
                  {customer.phone && <a href={`tel:${customer.phone}`}>{customer.phone}</a>}
                  {customer.email && <a href={`mailto:${customer.email}`}>{customer.email}</a>}
                </div>
                {customer.address && <p className="customer-detail">{customer.address}</p>}
                {customer.preferences && (
                  <p className="customer-detail">Preferences: {customer.preferences}</p>
                )}
                {customer.notes && <p className="customer-notes">{customer.notes}</p>}
              </article>
            </li>
          ))}
        </ul>
      )}

      {nextCursor && (
        <button
          className="secondary-button customer-load-more"
          type="button"
          onClick={() => void loadMoreCustomers()}
          disabled={isLoadingMore || !navigator.onLine}
        >
          {isLoadingMore ? "Loading..." : "Load more customers"}
        </button>
      )}
    </section>
  );
}
