import { hasBusinessPermission, type BusinessPermission } from "./permissions";

export type MeasurementPermission = "read_shared";

const permissionMap: Record<MeasurementPermission, BusinessPermission> = {
  read_shared: "measurements:read_shared",
};

export function canAccessMeasurements(
  role: string,
  permission: MeasurementPermission,
): boolean {
  return hasBusinessPermission(role, permissionMap[permission]);
}
