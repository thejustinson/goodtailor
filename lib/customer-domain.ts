export type CustomerValues = {
  name: string;
  phone: string | null;
  email: string | null;
  address: string | null;
  preferences: string | null;
  notes: string | null;
};

export type CustomerChanges = Partial<CustomerValues>;

export type CustomerApiRecord = CustomerValues & {
  id: string;
  businessId: string;
  createdAt: string;
  updatedAt: string;
  archivedAt: string | null;
  revision: number;
};

export type CustomerRecord = CustomerApiRecord & {
  syncState: "pending" | "synced" | "error";
};

export const customerValueFields = [
  "name",
  "phone",
  "email",
  "address",
  "preferences",
  "notes",
] as const satisfies readonly (keyof CustomerValues)[];

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const fieldLimits: Record<Exclude<keyof CustomerValues, "name">, number> = {
  phone: 80,
  email: 254,
  address: 500,
  preferences: 2000,
  notes: 4000,
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function optionalText(
  value: unknown,
  maxLength: number,
): string | null | undefined {
  if (value === undefined || value === null || value === "") {
    return null;
  }
  if (typeof value !== "string") {
    return undefined;
  }
  const normalized = value.trim();
  return normalized.length <= maxLength ? normalized || null : undefined;
}

function normalizeEmail(email: string | null): string | null | undefined {
  if (email === null) {
    return null;
  }
  const normalized = email.toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)
    ? normalized
    : undefined;
}

export function parseCustomerValues(value: unknown): CustomerValues | null {
  if (!isRecord(value)) {
    return null;
  }

  const name = typeof value.name === "string" ? value.name.trim() : "";
  const phone = optionalText(value.phone, fieldLimits.phone);
  const emailValue = optionalText(value.email, fieldLimits.email);
  const address = optionalText(value.address, fieldLimits.address);
  const preferences = optionalText(value.preferences, fieldLimits.preferences);
  const notes = optionalText(value.notes, fieldLimits.notes);
  const email = normalizeEmail(emailValue ?? null);

  if (
    name.length < 1 ||
    name.length > 160 ||
    phone === undefined ||
    emailValue === undefined ||
    email === undefined ||
    address === undefined ||
    preferences === undefined ||
    notes === undefined
  ) {
    return null;
  }

  return { name, phone, email, address, preferences, notes };
}

export function parseCustomerCreate(
  value: unknown,
): (CustomerValues & { id: string }) | null {
  if (!isRecord(value) || typeof value.id !== "string" || !uuidPattern.test(value.id)) {
    return null;
  }
  const values = parseCustomerValues(value);
  return values ? { ...values, id: value.id } : null;
}

export function parseCustomerChanges(value: unknown): CustomerChanges | null {
  if (!isRecord(value)) {
    return null;
  }
  const keys = Object.keys(value);
  if (
    keys.length === 0 ||
    keys.some((key) => !customerValueFields.some((field) => field === key))
  ) {
    return null;
  }

  const changes: CustomerChanges = {};
  for (const field of customerValueFields) {
    if (!Object.prototype.hasOwnProperty.call(value, field)) {
      continue;
    }
    if (field === "name") {
      const name = typeof value.name === "string" ? value.name.trim() : "";
      if (name.length < 1 || name.length > 160) {
        return null;
      }
      changes.name = name;
      continue;
    }

    const text = optionalText(value[field], fieldLimits[field]);
    if (text === undefined) {
      return null;
    }
    if (field === "email") {
      const email = normalizeEmail(text);
      if (email === undefined) {
        return null;
      }
      changes.email = email;
    } else {
      switch (field) {
        case "phone":
          changes.phone = text;
          break;
        case "address":
          changes.address = text;
          break;
        case "preferences":
          changes.preferences = text;
          break;
        case "notes":
          changes.notes = text;
          break;
      }
    }
  }

  return changes;
}

export function customerChangesBetween(
  current: CustomerValues,
  submitted: CustomerValues,
): CustomerChanges {
  const changes: CustomerChanges = {};
  for (const field of customerValueFields) {
    if (current[field] !== submitted[field]) {
      switch (field) {
        case "name":
          changes.name = submitted.name;
          break;
        case "phone":
          changes.phone = submitted.phone;
          break;
        case "email":
          changes.email = submitted.email;
          break;
        case "address":
          changes.address = submitted.address;
          break;
        case "preferences":
          changes.preferences = submitted.preferences;
          break;
        case "notes":
          changes.notes = submitted.notes;
          break;
      }
    }
  }
  return changes;
}

export function isCustomerApiRecord(value: unknown): value is CustomerApiRecord {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.businessId === "string" &&
    typeof value.name === "string" &&
    (value.phone === null || typeof value.phone === "string") &&
    (value.email === null || typeof value.email === "string") &&
    (value.address === null || typeof value.address === "string") &&
    (value.preferences === null || typeof value.preferences === "string") &&
    (value.notes === null || typeof value.notes === "string") &&
    typeof value.createdAt === "string" &&
    typeof value.updatedAt === "string" &&
    (value.archivedAt === null || typeof value.archivedAt === "string") &&
    Number.isInteger(value.revision) &&
    Number(value.revision) > 0
  );
}
