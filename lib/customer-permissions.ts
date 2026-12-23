export type CustomerPermission = "read" | "create" | "update" | "archive";

type BusinessRole =
  | "owner"
  | "administrator"
  | "manager"
  | "tailor_staff"
  | "accountant";

const customerPermissions: Record<BusinessRole, readonly CustomerPermission[]> = {
  owner: ["read", "create", "update", "archive"],
  administrator: ["read", "create", "update", "archive"],
  manager: ["read", "create", "update", "archive"],
  tailor_staff: ["read", "create", "update", "archive"],
  accountant: ["read"],
};

function isBusinessRole(role: string): role is BusinessRole {
  switch (role) {
    case "owner":
    case "administrator":
    case "manager":
    case "tailor_staff":
    case "accountant":
      return true;
    default:
      return false;
  }
}

export function canAccessCustomers(
  role: string,
  permission: CustomerPermission,
): boolean {
  return isBusinessRole(role) && customerPermissions[role].includes(permission);
}
