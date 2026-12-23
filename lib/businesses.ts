import "server-only";

import { cookies } from "next/headers";
import { sql } from "@/lib/db";
import type { BusinessSummary, BusinessType } from "@/lib/business-types";

export const activeBusinessCookie = "goodtailor-active-business";

export type { BusinessSummary, BusinessType } from "@/lib/business-types";

export async function getBusinessContext(userId: string): Promise<{
  businesses: BusinessSummary[];
  activeBusiness: BusinessSummary | null;
}> {
  const rows = await sql`
    SELECT
      b.id::text AS id,
      b.name,
      b.business_type AS "businessType",
      m.role
    FROM business_memberships AS m
    INNER JOIN businesses AS b ON b.id = m.business_id
    WHERE m.user_id = ${userId}
      AND m.status = 'active'
    ORDER BY m.created_at, b.name
  `;
  const businesses = rows.map((row) => ({
    id: String(row.id),
    name: String(row.name),
    businessType: row.businessType as BusinessType,
    role: String(row.role),
  }));
  const selectedId = (await cookies()).get(activeBusinessCookie)?.value;
  const activeBusiness =
    businesses.find((business) => business.id === selectedId) ??
    businesses[0] ??
    null;

  return { businesses, activeBusiness };
}
