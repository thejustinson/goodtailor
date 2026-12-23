export const businessRoles = [
  "owner",
  "administrator",
  "manager",
  "tailor_staff",
  "accountant",
] as const;

export type BusinessRole = (typeof businessRoles)[number];

export const invitableBusinessRoles = [
  "administrator",
  "manager",
  "tailor_staff",
  "accountant",
] as const;

export type InvitableBusinessRole = (typeof invitableBusinessRoles)[number];

export const businessRoleLabels: Record<BusinessRole, string> = {
  owner: "Owner",
  administrator: "Administrator",
  manager: "Manager",
  tailor_staff: "Tailor / Staff",
  accountant: "Accountant",
};

export type BusinessPermission =
  | "customers:read"
  | "customers:create"
  | "customers:update"
  | "customers:archive"
  | "customers:link"
  | "measurements:read_shared"
  | "business:read"
  | "business:update"
  | "team:read"
  | "team:invite"
  | "team:manage";

const rolePermissions: Record<BusinessRole, readonly BusinessPermission[]> = {
  owner: [
    "customers:read",
    "customers:create",
    "customers:update",
    "customers:archive",
    "customers:link",
    "measurements:read_shared",
    "business:read",
    "business:update",
    "team:read",
    "team:invite",
    "team:manage",
  ],
  administrator: [
    "customers:read",
    "customers:create",
    "customers:update",
    "customers:archive",
    "customers:link",
    "measurements:read_shared",
    "business:read",
    "business:update",
    "team:read",
    "team:invite",
    "team:manage",
  ],
  manager: [
    "customers:read",
    "customers:create",
    "customers:update",
    "customers:archive",
    "customers:link",
    "measurements:read_shared",
    "business:read",
    "team:read",
  ],
  tailor_staff: [
    "customers:read",
    "customers:create",
    "customers:update",
    "customers:archive",
    "measurements:read_shared",
    "business:read",
  ],
  accountant: [
    "customers:read",
    "business:read",
  ],
};

export function isBusinessRole(role: string): role is BusinessRole {
  return (businessRoles as readonly string[]).includes(role);
}

export function isInvitableBusinessRole(
  role: string,
): role is InvitableBusinessRole {
  return (invitableBusinessRoles as readonly string[]).includes(role);
}

export function hasBusinessPermission(
  role: string,
  permission: BusinessPermission,
): boolean {
  return isBusinessRole(role) && rolePermissions[role].includes(permission);
}

export function getAssignableRoles(actorRole: string): readonly InvitableBusinessRole[] {
  if (!isBusinessRole(actorRole)) {
    return [];
  }
  if (actorRole === "owner") {
    return invitableBusinessRoles;
  }
  if (actorRole === "administrator") {
    return ["manager", "tailor_staff", "accountant"];
  }
  return [];
}

export function canInviteRole(actorRole: string, targetRole: string): boolean {
  return (getAssignableRoles(actorRole) as readonly string[]).includes(targetRole);
}

export function canChangeMemberRole(
  actorRole: string,
  actorUserId: string,
  targetUserId: string,
  currentTargetRole: string,
  nextTargetRole: string,
): boolean {
  if (actorUserId === targetUserId) {
    return false;
  }
  if (!isBusinessRole(actorRole) || !isBusinessRole(currentTargetRole)) {
    return false;
  }
  if (currentTargetRole === "owner") {
    return false;
  }
  const assignable = getAssignableRoles(actorRole) as readonly string[];
  return assignable.includes(currentTargetRole) && assignable.includes(nextTargetRole);
}

export function canRemoveMember(
  actorRole: string,
  actorUserId: string,
  targetUserId: string,
  currentTargetRole: string,
): boolean {
  if (actorUserId === targetUserId) {
    return false;
  }
  if (!isBusinessRole(actorRole) || !isBusinessRole(currentTargetRole)) {
    return false;
  }
  if (currentTargetRole === "owner") {
    return false;
  }
  return (getAssignableRoles(actorRole) as readonly string[]).includes(
    currentTargetRole,
  );
}
