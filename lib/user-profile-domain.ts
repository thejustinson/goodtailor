export type UserProfileValues = {
  displayName: string;
  phone: string | null;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

export function parseUserProfileValues(value: unknown): UserProfileValues | null {
  if (!isRecord(value) || typeof value.displayName !== "string") {
    return null;
  }

  const displayName = value.displayName.trim();
  const phone =
    value.phone === null || value.phone === ""
      ? null
      : typeof value.phone === "string"
        ? value.phone.trim() || null
        : undefined;

  if (
    displayName.length < 1 ||
    displayName.length > 160 ||
    phone === undefined ||
    (phone !== null && phone.length > 80) ||
    Object.keys(value).some((key) => key !== "displayName" && key !== "phone")
  ) {
    return null;
  }

  return { displayName, phone };
}
