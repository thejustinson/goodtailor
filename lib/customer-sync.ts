"use client";

import {
  isCustomerApiRecord,
  type CustomerApiRecord,
} from "@/lib/customer-domain";
import {
  getLocalDatabase,
  type CustomerOperation,
} from "@/lib/local-db";

export type CustomerSyncResult = {
  error: string | null;
  conflictCustomerId: string | null;
};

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

async function saveOperationError(
  operation: CustomerOperation,
  message: string,
  conflictCustomer?: CustomerApiRecord,
) {
  const database = getLocalDatabase();
  await database.transaction(
    "rw",
    database.customers,
    database.customerOperations,
    async () => {
      await database.customerOperations.update(operation.id, {
        lastError: message,
        ...(conflictCustomer ? { conflictCustomer } : {}),
      });
      await database.customers.update(operationCustomerId(operation), {
        syncState: "error",
      });
    },
  );
}

export async function cacheSyncedCustomers(customers: CustomerApiRecord[]) {
  const database = getLocalDatabase();
  const operations = await database.customerOperations.toArray();
  const queuedCustomerIds = new Set(operations.map(operationCustomerId));

  await database.transaction("rw", database.customers, async () => {
    for (const customer of customers) {
      if (!queuedCustomerIds.has(customer.id)) {
        await database.customers.put({
          ...customer,
          archivedAt: customer.archivedAt ?? null,
          syncState: "synced",
        });
      }
    }
  });
}

export async function syncQueuedCustomerOperations(
  businessId: string,
): Promise<CustomerSyncResult> {
  const database = getLocalDatabase();
  const operations = await database.customerOperations
    .where("businessId")
    .equals(businessId)
    .sortBy("createdAt");

  for (const operation of operations) {
    try {
      let response: Response;
      switch (operation.kind) {
        case undefined:
        case "create":
          response = await fetch("/api/customers/sync", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              operationId: operation.id,
              businessId: operation.businessId,
              customer: operation.customer,
            }),
          });
          break;
        case "update":
          response = await fetch(
            `/api/customers/${encodeURIComponent(operationCustomerId(operation))}`,
            {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                operationId: operation.id,
                expectedRevision: operation.expectedRevision,
                action: "update",
                changes: operation.changes,
              }),
            },
          );
          break;
        case "archive":
        case "unarchive":
          response = await fetch(
            `/api/customers/${encodeURIComponent(operationCustomerId(operation))}`,
            {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                operationId: operation.id,
                expectedRevision: operation.expectedRevision,
                action: operation.kind,
              }),
            },
          );
          break;
      }

      const result = (await response.json().catch(() => null)) as
        | { error?: string; code?: string; customer?: unknown }
        | null;
      if (!response.ok) {
        const conflictCustomer =
          response.status === 409 &&
          result?.code === "revision_conflict" &&
          isCustomerApiRecord(result.customer)
            ? result.customer
            : undefined;
        const message = result?.error || "A customer change could not be synced.";
        await saveOperationError(operation, message, conflictCustomer);
        return {
          error: message,
          conflictCustomerId: conflictCustomer?.id ?? null,
        };
      }

      const syncedCustomer = result?.customer;
      if (!isCustomerApiRecord(syncedCustomer)) {
        throw new Error("The server returned an invalid customer record.");
      }

      await database.transaction(
        "rw",
        database.customers,
        database.customerOperations,
        async () => {
          await database.customers.put({
            ...syncedCustomer,
            archivedAt: syncedCustomer.archivedAt ?? null,
            syncState: "synced",
          });
          await database.customerOperations.delete(operation.id);
        },
      );
    } catch {
      const message = "A customer change could not sync. It is still saved on this device.";
      await saveOperationError(operation, message);
      return {
        error: message,
        conflictCustomerId: null,
      };
    }
  }

  return { error: null, conflictCustomerId: null };
}
