import { createHash } from "node:crypto";
import { auth } from "@/lib/auth/server";
import { parseCustomerCreate } from "@/lib/customer-domain";
import { canAccessCustomers } from "@/lib/customer-permissions";
import { sql } from "@/lib/db";

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

export async function POST(request: Request) {
  const { data: session } = await auth.getSession();
  if (!session?.user) {
    return Response.json({ error: "Sign in to sync customers." }, { status: 401 });
  }

  let input: unknown;
  try {
    input = await request.json();
  } catch {
    return Response.json({ error: "The request body must be valid JSON." }, { status: 400 });
  }

  if (!isRecord(input)) {
    return Response.json({ error: "The customer operation is invalid." }, { status: 400 });
  }
  const { operationId, businessId } = input;
  const customer = parseCustomerCreate(input.customer);
  if (
    typeof operationId !== "string" ||
    !uuidPattern.test(operationId) ||
    typeof businessId !== "string" ||
    !uuidPattern.test(businessId) ||
    !customer
  ) {
    return Response.json({ error: "Check the customer details and try again." }, { status: 400 });
  }

  try {
    const memberships = await sql`
      SELECT role
      FROM business_memberships
      WHERE business_id = ${businessId}::uuid
        AND user_id = ${session.user.id}
      LIMIT 1
    `;
    const role = memberships[0]?.role;
    if (typeof role !== "string") {
      return Response.json({ error: "You do not belong to that business." }, { status: 403 });
    }
    if (!canAccessCustomers(role, "create")) {
      return Response.json({ error: "Your role cannot add customers." }, { status: 403 });
    }

    const requestHash = createHash("sha256")
      .update(JSON.stringify({ businessId, customer }))
      .digest("hex");
    const [inserted, existing] = await sql.transaction([
      sql`
        WITH inserted AS (
          INSERT INTO customers (
            id,
            business_id,
            name,
            phone,
            email,
            address,
            preferences,
            notes,
            client_operation_id,
            created_by_user_id
          )
          VALUES (
            ${customer.id}::uuid,
            ${businessId}::uuid,
            ${customer.name},
            ${customer.phone},
            ${customer.email},
            ${customer.address},
            ${customer.preferences},
            ${customer.notes},
            ${operationId}::uuid,
            ${session.user.id}
          )
          ON CONFLICT DO NOTHING
          RETURNING
            id,
            business_id,
            name,
            phone,
            email,
            address,
            preferences,
            notes,
            archived_at,
            created_at,
            updated_at,
            revision
        ),
        inserted_event AS (
          INSERT INTO customer_events (
            operation_id,
            business_id,
            customer_id,
            actor_user_id,
            event_type,
            request_hash,
            to_revision,
            changed_fields
          )
          SELECT
            ${operationId}::uuid,
            inserted.business_id,
            inserted.id,
            ${session.user.id},
            'created',
            ${requestHash},
            inserted.revision,
            ARRAY['name', 'phone', 'email', 'address', 'preferences', 'notes']
          FROM inserted
          RETURNING operation_id
        )
        SELECT
          inserted.id::text AS id,
          inserted.business_id::text AS "businessId",
          inserted.name,
          inserted.phone,
          inserted.email,
          inserted.address,
          inserted.preferences,
          inserted.notes,
          inserted.archived_at::text AS "archivedAt",
          inserted.created_at::text AS "createdAt",
          inserted.updated_at::text AS "updatedAt",
          inserted.revision
        FROM inserted
        INNER JOIN inserted_event ON TRUE
      `,
      sql`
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
        WHERE client_operation_id = ${operationId}::uuid
          AND business_id = ${businessId}::uuid
          AND id = ${customer.id}::uuid
          AND created_by_user_id = ${session.user.id}
          AND name = ${customer.name}
          AND phone IS NOT DISTINCT FROM ${customer.phone}
          AND email IS NOT DISTINCT FROM ${customer.email}
          AND address IS NOT DISTINCT FROM ${customer.address}
          AND preferences IS NOT DISTINCT FROM ${customer.preferences}
          AND notes IS NOT DISTINCT FROM ${customer.notes}
        LIMIT 1
      `,
    ]);

    const savedCustomer = inserted[0] ?? existing[0];
    if (!savedCustomer) {
      return Response.json(
        { error: "This operation conflicts with an existing customer. It remains saved on this device." },
        { status: 409 },
      );
    }

    return Response.json({ customer: savedCustomer }, { status: inserted.length ? 201 : 200 });
  } catch {
    console.error("Customer sync failed; the local operation should remain queued.");
    return Response.json(
      { error: "We could not sync this customer. The local change is still saved." },
      { status: 500 },
    );
  }
}
