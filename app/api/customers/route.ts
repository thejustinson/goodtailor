import { auth } from "@/lib/auth/server";
import { getBusinessContext } from "@/lib/businesses";
import { canAccessCustomers } from "@/lib/customer-permissions";
import { sql } from "@/lib/db";

const pageSize = 100;
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function GET(request: Request) {
  const { data: session } = await auth.getSession();
  if (!session?.user) {
    return Response.json({ error: "Sign in to view customers." }, { status: 401 });
  }

  const { activeBusiness } = await getBusinessContext(session.user.id);
  if (!activeBusiness) {
    return Response.json({ error: "Create or select a business first." }, { status: 409 });
  }
  if (!canAccessCustomers(activeBusiness.role, "read")) {
    return Response.json({ error: "Your role cannot view customers." }, { status: 403 });
  }

  const cursor = new URL(request.url).searchParams.get("cursor");
  const includeArchived = new URL(request.url).searchParams.get("includeArchived") === "true";
  let rows;

  if (cursor) {
    const [createdAt, id, ...extra] = cursor.split("|");
    if (
      extra.length > 0 ||
      !createdAt ||
      !Number.isFinite(Date.parse(createdAt)) ||
      !id ||
      !uuidPattern.test(id)
    ) {
      return Response.json({ error: "The customer page cursor is invalid." }, { status: 400 });
    }
    rows = await sql`
      SELECT
        id::text AS id,
        business_id::text AS "businessId",
        name,
        phone,
        email,
        address,
        preferences,
        notes,
        archived_at::text AS "archivedAt",
        created_at::text AS "createdAt",
        updated_at::text AS "updatedAt",
        revision
      FROM customers
      WHERE business_id = ${activeBusiness.id}::uuid
        AND (${includeArchived} OR archived_at IS NULL)
        AND (created_at, id) < (${createdAt}::timestamptz, ${id}::uuid)
      ORDER BY created_at DESC, id DESC
      LIMIT ${pageSize + 1}
    `;
  } else {
    rows = await sql`
      SELECT
        id::text AS id,
        business_id::text AS "businessId",
        name,
        phone,
        email,
        address,
        preferences,
        notes,
        archived_at::text AS "archivedAt",
        created_at::text AS "createdAt",
        updated_at::text AS "updatedAt",
        revision
      FROM customers
      WHERE business_id = ${activeBusiness.id}::uuid
        AND (${includeArchived} OR archived_at IS NULL)
      ORDER BY created_at DESC, id DESC
      LIMIT ${pageSize + 1}
    `;
  }

  const customers = rows.slice(0, pageSize);
  const hasMore = rows.length > pageSize;
  const last = customers[customers.length - 1];

  return Response.json({
    customers,
    nextCursor: hasMore && last ? `${last.createdAt}|${last.id}` : null,
  });
}
