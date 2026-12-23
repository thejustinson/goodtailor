import { hasBusinessPermission, type BusinessPermission } from "./permissions";

export type CustomerPermission =
  | "read"
  | "create"
  | "update"
  | "archive"
  | "link";

const permissionMap: Record<CustomerPermission, BusinessPermission> = {
  read: "customers:read",
  create: "customers:create",
  update: "customers:update",
  archive: "customers:archive",
  link: "customers:link",
};

export function canAccessCustomers(
  role: string,
  permission: CustomerPermission,
): boolean {
  return hasBusinessPermission(role, permissionMap[permission]);
}
