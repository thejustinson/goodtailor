import { createHash } from "node:crypto";
import { auth } from "@/lib/auth/server";
import { parseCustomerChanges } from "@/lib/customer-domain";
import { canAccessCustomers } from "@/lib/customer-permissions";
import { getBusinessContext } from "@/lib/businesses";
import { sql } from "@/lib/db";

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const eventTypeByAction = {
  update: "updated",
  archive: "archived",
  unarchive: "unarchived",
} as const;
type CustomerAction = keyof typeof eventTypeByAction;

type CustomerRouteContext = {
  params: Promise<{ customerId: string }>;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function isCustomerAction(value: unknown): value is CustomerAction {
  return (
    typeof value === "string" &&
    Object.prototype.hasOwnProperty.call(eventTypeByAction, value)
  );
}

async function getActiveCustomer(
  businessId: string,
  customerId: string,
) {
  const rows = await sql`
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
    WHERE business_id = ${businessId}::uuid
      AND id = ${customerId}::uuid
    LIMIT 1
  `;
  return rows[0] ?? null;
}

async function findOperation(operationId: string) {
  const rows = await sql`
    SELECT
      business_id::text AS "businessId",
      customer_id::text AS "customerId",
      actor_user_id AS "actorUserId",
      event_type AS "eventType",
      request_hash AS "requestHash"
    FROM customer_events
    WHERE operation_id = ${operationId}::uuid
    LIMIT 1
  `;
  return rows[0] ?? null;
}

async function customerResponse(
  businessId: string,
  customerId: string,
  userId: string,
) {
  const customer = await getActiveCustomer(businessId, customerId);
  if (!customer) {
    return null;
  }
  const events = await sql`
    SELECT
      event_type AS "eventType",
      changed_fields AS "changedFields",
      created_at::text AS "createdAt",
      CASE
        WHEN actor_user_id = ${userId} THEN 'You'
        ELSE 'Team member'
      END AS "actorLabel"
    FROM customer_events
    WHERE business_id = ${businessId}::uuid
      AND customer_id = ${customerId}::uuid
    ORDER BY created_at DESC, operation_id DESC
    LIMIT 50
  `;
  return { customer, events };
}

export async function GET(
  _request: Request,
  { params }: CustomerRouteContext,
) {
  const { data: session } = await auth.getSession();
  if (!session?.user) {
    return Response.json({ error: "Sign in to view this customer." }, { status: 401 });
  }

  const { customerId } = await params;
  if (!uuidPattern.test(customerId)) {
    return Response.json({ error: "Customer not found." }, { status: 404 });
  }

  const { activeBusiness } = await getBusinessContext(session.user.id);
  if (!activeBusiness) {
    return Response.json({ error: "Create or select a business first." }, { status: 409 });
  }
  if (!canAccessCustomers(activeBusiness.role, "read")) {
    return Response.json({ error: "Your role cannot view customers." }, { status: 403 });
  }

  try {
    const result = await customerResponse(
      activeBusiness.id,
      customerId,
      session.user.id,
    );
    if (!result) {
      return Response.json({ error: "Customer not found." }, { status: 404 });
    }
    return Response.json(result);
  } catch {
    console.error("Customer detail read failed.");
    return Response.json(
      { error: "We could not load this customer. Please try again." },
      { status: 500 },
    );
  }
}

export async function PATCH(
  request: Request,
  { params }: CustomerRouteContext,
) {
  const { data: session } = await auth.getSession();
  if (!session?.user) {
    return Response.json({ error: "Sign in to update this customer." }, { status: 401 });
  }

  const { customerId } = await params;
  if (!uuidPattern.test(customerId)) {
    return Response.json({ error: "Customer not found." }, { status: 404 });
  }

  let input: unknown;
  try {
    input = await request.json();
  } catch {
    return Response.json({ error: "The request body must be valid JSON." }, { status: 400 });
  }
  if (!isRecord(input)) {
    return Response.json({ error: "The customer change is invalid." }, { status: 400 });
  }

  const { operationId, expectedRevision, action } = input;
  if (
    typeof operationId !== "string" ||
    !uuidPattern.test(operationId) ||
    !Number.isInteger(expectedRevision) ||
    Number(expectedRevision) < 1 ||
    !isCustomerAction(action)
  ) {
    return Response.json({ error: "Check the customer change and try again." }, { status: 400 });
  }
  const customerAction = action;
  const changes =
    customerAction === "update" ? parseCustomerChanges(input.changes) : null;
  if (
    (customerAction === "update" && !changes) ||
    (customerAction !== "update" && input.changes !== undefined)
  ) {
    return Response.json({ error: "Check the customer details and try again." }, { status: 400 });
  }

  const { activeBusiness } = await getBusinessContext(session.user.id);
  if (!activeBusiness) {
    return Response.json({ error: "Create or select a business first." }, { status: 409 });
  }
  const permission = customerAction === "update" ? "update" : "archive";
  if (!canAccessCustomers(activeBusiness.role, permission)) {
    return Response.json(
      { error: "Your role cannot make this customer change." },
      { status: 403 },
    );
  }

  const requestHash = createHash("sha256")
    .update(
      JSON.stringify({
        businessId: activeBusiness.id,
        customerId,
        userId: session.user.id,
        action: customerAction,
        expectedRevision,
        changes,
      }),
    )
    .digest("hex");
  const eventType = eventTypeByAction[customerAction];

  try {
    const previousOperation = await findOperation(operationId);
    if (previousOperation) {
      const isExactReplay =
        previousOperation.businessId === activeBusiness.id &&
        previousOperation.customerId === customerId &&
        previousOperation.actorUserId === session.user.id &&
        previousOperation.eventType === eventType &&
        previousOperation.requestHash === requestHash;
      if (!isExactReplay) {
        return Response.json(
          { error: "This operation ID was already used for a different change." },
          { status: 409 },
        );
      }

      const result = await customerResponse(
        activeBusiness.id,
        customerId,
        session.user.id,
      );
      return result
        ? Response.json(result)
        : Response.json({ error: "Customer not found." }, { status: 404 });
    }

    const hasName = changes !== null && Object.hasOwn(changes, "name");
    const hasPhone = changes !== null && Object.hasOwn(changes, "phone");
    const hasEmail = changes !== null && Object.hasOwn(changes, "email");
    const hasAddress = changes !== null && Object.hasOwn(changes, "address");
    const hasPreferences = changes !== null && Object.hasOwn(changes, "preferences");
    const hasNotes = changes !== null && Object.hasOwn(changes, "notes");
    const changedFields =
      customerAction === "update"
        ? [
            ...(hasName ? ["name"] : []),
            ...(hasPhone ? ["phone"] : []),
            ...(hasEmail ? ["email"] : []),
            ...(hasAddress ? ["address"] : []),
            ...(hasPreferences ? ["preferences"] : []),
            ...(hasNotes ? ["notes"] : []),
          ]
        : ["archivedAt"];
    const updateRows = await sql`
      WITH updated AS (
        UPDATE customers
        SET
          name = CASE WHEN ${hasName} THEN ${changes?.name ?? null}::text ELSE name END,
          phone = CASE WHEN ${hasPhone} THEN ${changes?.phone ?? null}::text ELSE phone END,
          email = CASE WHEN ${hasEmail} THEN ${changes?.email ?? null}::text ELSE email END,
          address = CASE WHEN ${hasAddress} THEN ${changes?.address ?? null}::text ELSE address END,
          preferences = CASE WHEN ${hasPreferences} THEN ${changes?.preferences ?? null}::text ELSE preferences END,
          notes = CASE WHEN ${hasNotes} THEN ${changes?.notes ?? null}::text ELSE notes END,
          archived_at = CASE
            WHEN ${customerAction === "archive"} THEN now()
            WHEN ${customerAction === "unarchive"} THEN NULL
            ELSE archived_at
          END,
          updated_at = now(),
          revision = revision + 1
        WHERE business_id = ${activeBusiness.id}::uuid
          AND id = ${customerId}::uuid
          AND revision = ${expectedRevision}
          AND (
            ${customerAction === "update"}
            OR (${customerAction === "archive"} AND archived_at IS NULL)
            OR (${customerAction === "unarchive"} AND archived_at IS NOT NULL)
          )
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
          from_revision,
          to_revision,
          changed_fields
        )
        SELECT
          ${operationId}::uuid,
          updated.business_id,
          updated.id,
          ${session.user.id},
          ${eventType},
          ${requestHash},
          ${expectedRevision},
          updated.revision,
          ARRAY_REMOVE(ARRAY[
            CASE WHEN ${hasName} THEN 'name' END,
            CASE WHEN ${hasPhone} THEN 'phone' END,
            CASE WHEN ${hasEmail} THEN 'email' END,
            CASE WHEN ${hasAddress} THEN 'address' END,
            CASE WHEN ${hasPreferences} THEN 'preferences' END,
            CASE WHEN ${hasNotes} THEN 'notes' END,
            CASE WHEN ${customerAction !== "update"} THEN 'archivedAt' END
          ]::text[], NULL)
        FROM updated
        RETURNING operation_id
      )
      SELECT
        updated.id::text AS id,
        updated.business_id::text AS "businessId",
        updated.name,
        updated.phone,
        updated.email,
        updated.address,
        updated.preferences,
        updated.notes,
        updated.archived_at::text AS "archivedAt",
        updated.created_at::text AS "createdAt",
        updated.updated_at::text AS "updatedAt",
        updated.revision
      FROM updated
      INNER JOIN inserted_event ON TRUE
    `;

    if (updateRows[0]) {
      return Response.json({
        customer: updateRows[0],
        events: [
          {
            eventType,
            changedFields,
            createdAt: updateRows[0].updatedAt,
            actorLabel: "You",
          },
        ],
      });
    }

    const operationAfterRace = await findOperation(operationId);
    if (
      operationAfterRace?.businessId === activeBusiness.id &&
      operationAfterRace.customerId === customerId &&
      operationAfterRace.actorUserId === session.user.id &&
      operationAfterRace.eventType === eventType &&
      operationAfterRace.requestHash === requestHash
    ) {
      const result = await customerResponse(
        activeBusiness.id,
        customerId,
        session.user.id,
      );
      return result
        ? Response.json(result)
        : Response.json({ error: "Customer not found." }, { status: 404 });
    }

    const currentCustomer = await getActiveCustomer(activeBusiness.id, customerId);
    if (!currentCustomer) {
      return Response.json({ error: "Customer not found." }, { status: 404 });
    }
    return Response.json(
      {
        error: "This customer changed elsewhere. Review the latest record before retrying.",
        code: "revision_conflict",
        customer: currentCustomer,
      },
      { status: 409 },
    );
  } catch {
    console.error("Customer mutation failed; the local operation remains queued.");
    return Response.json(
      { error: "We could not save this customer change. It remains saved on this device." },
      { status: 500 },
    );
  }
}
