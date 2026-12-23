import type { BusinessType } from "./business-types";
import type { BusinessRole, InvitableBusinessRole } from "./permissions";
import { isInvitableBusinessRole } from "./permissions";

export const businessTypes: readonly BusinessType[] = [
  "independent_tailor",
  "tailoring_shop",
  "fashion_house",
];

export type BusinessSettingsInput = {
  name: string;
  businessType: BusinessType;
  description: string | null;
  contactPhone: string | null;
  contactEmail: string | null;
  address: string | null;
};

export type BusinessSettingsView = BusinessSettingsInput & {
  id: string;
  role: BusinessRole;
  updatedAt: string;
};

export type BusinessMemberView = {
  userId: string;
  displayName: string;
  role: BusinessRole;
  status: "active" | "removed";
  createdAt: string;
  removedAt: string | null;
};

export type BusinessInvitationView = {
  id: string;
  role: InvitableBusinessRole;
  label: string | null;
  createdAt: string;
  expiresAt: string;
};

export type BusinessEventType =
  | "business_updated"
  | "invitation_created"
  | "invitation_revoked"
  | "invitation_accepted"
  | "member_role_changed"
  | "member_removed"
  | "member_restored";

export type BusinessEventView = {
  id: string;
  eventType: BusinessEventType;
  actorName: string;
  targetName: string | null;
  metadata: Record<string, unknown>;
  createdAt: string;
};

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

export function isBusinessType(value: unknown): value is BusinessType {
  return (
    typeof value === "string" &&
    (businessTypes as readonly string[]).includes(value)
  );
}

function normalizeOptionalString(
  value: unknown,
  maxLength: number,
): string | null | undefined {
  if (value === null || value === undefined) {
    return null;
  }
  if (typeof value !== "string") {
    return undefined;
  }
  const trimmed = value.trim();
  if (trimmed.length === 0) {
    return null;
  }
  if (trimmed.length > maxLength) {
    return undefined;
  }
  return trimmed;
}

export function parseBusinessSettingsInput(
  value: unknown,
): BusinessSettingsInput | null {
  if (!isRecord(value)) {
    return null;
  }
  const allowedKeys = new Set([
    "name",
    "businessType",
    "description",
    "contactPhone",
    "contactEmail",
    "address",
  ]);
  if (Object.keys(value).some((key) => !allowedKeys.has(key))) {
    return null;
  }

  if (typeof value.name !== "string") {
    return null;
  }
  const name = value.name.trim();
  if (name.length < 2 || name.length > 100) {
    return null;
  }

  if (!isBusinessType(value.businessType)) {
    return null;
  }

  const description = normalizeOptionalString(value.description, 500);
  const contactPhone = normalizeOptionalString(value.contactPhone, 80);
  const contactEmail = normalizeOptionalString(value.contactEmail, 254);
  const address = normalizeOptionalString(value.address, 300);

  if (
    description === undefined ||
    contactPhone === undefined ||
    contactEmail === undefined ||
    address === undefined
  ) {
    return null;
  }

  if (contactEmail !== null && !emailPattern.test(contactEmail)) {
    return null;
  }

  return {
    name,
    businessType: value.businessType,
    description,
    contactPhone,
    contactEmail,
    address,
  };
}

export function parseStaffInvitationInput(
  value: unknown,
): { role: InvitableBusinessRole; label: string | null } | null {
  if (!isRecord(value)) {
    return null;
  }
  if (
    Object.keys(value).some((key) => key !== "role" && key !== "label") ||
    typeof value.role !== "string" ||
    !isInvitableBusinessRole(value.role)
  ) {
    return null;
  }
  const label = normalizeOptionalString(value.label, 120);
  if (label === undefined) {
    return null;
  }
  return {
    role: value.role,
    label,
  };
}

export function isStaffInviteToken(value: unknown): value is string {
  return typeof value === "string" && /^[A-Za-z0-9_-]{43}$/.test(value);
}
