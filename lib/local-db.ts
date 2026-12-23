"use client";

import Dexie, { type Table } from "dexie";
import type {
  CustomerApiRecord,
  CustomerChanges,
  CustomerRecord,
  CustomerValues,
} from "@/lib/customer-domain";

export type { CustomerRecord } from "@/lib/customer-domain";

type CustomerOperationBase = {
  id: string;
  businessId: string;
  createdAt: string;
  lastError?: string;
  conflictCustomer?: CustomerApiRecord;
};

export type CustomerCreateOperation = CustomerOperationBase & {
  kind?: "create";
  customerId?: string;
  customer: CustomerValues & { id: string };
};

export type CustomerUpdateOperation = CustomerOperationBase & {
  kind: "update";
  customerId: string;
  expectedRevision: number;
  changes: CustomerChanges;
};

export type CustomerArchiveOperation = CustomerOperationBase & {
  kind: "archive" | "unarchive";
  customerId: string;
  expectedRevision: number;
};

export type CustomerOperation =
  | CustomerCreateOperation
  | CustomerUpdateOperation
  | CustomerArchiveOperation;

type LocalSetting = {
  id: string;
  value: string;
};

class GoodtailorDatabase extends Dexie {
  customers!: Table<CustomerRecord, string>;
  customerOperations!: Table<CustomerOperation, string>;
  settings!: Table<LocalSetting, string>;

  constructor() {
    super("goodtailor-local");
    this.version(1).stores({
      customers: "id,businessId,createdAt",
      customerOperations: "id,businessId,createdAt",
      settings: "id",
    });
  }
}

let database: GoodtailorDatabase | undefined;

export function getLocalDatabase(): GoodtailorDatabase {
  if (typeof indexedDB === "undefined") {
    throw new Error("Local storage is unavailable in this browser.");
  }
  database ??= new GoodtailorDatabase();
  return database;
}
