import { createHash, randomBytes, randomUUID } from "node:crypto";
import { auth } from "@/lib/auth/server";
import { canAccessCustomers } from "@/lib/customer-permissions";
import { getBusinessContext } from "@/lib/businesses";
import { sql } from "@/lib/db";

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

type RouteContext = {
  params: Promise<{ customerId: string }>;
};

async function getAccountLinkStatus(businessId: string, customerId: string) {
  const rows = await sql`
    SELECT
      customers.archived_at IS NULL AS "isActive",
      (
        SELECT links.linked_at::text
        FROM customer_account_links AS links
        WHERE links.business_id = customers.business_id
          AND links.customer_id = customers.id
          AND links.unlinked_at IS NULL
        LIMIT 1
      ) AS "linkedAt",
      (
        SELECT invitations.expires_at::text
        FROM customer_link_invitations AS invitations
        WHERE invitations.business_id = customers.business_id
          AND invitations.customer_id = customers.id
          AND invitations.revoked_at IS NULL
          AND invitations.expires_at > now()
          AND NOT EXISTS (
            SELECT 1
            FROM customer_account_links AS accepted
            WHERE accepted.invitation_id = invitations.id
          )
        ORDER BY invitations.created_at DESC
        LIMIT 1
      ) AS "pendingExpiresAt"
    FROM customers
    WHERE customers.business_id = ${businessId}::uuid
      AND customers.id = ${customerId}::uuid
    LIMIT 1
  `;
  return rows[0] ?? null;
}

export async function GET(
  _request: Request,
  { params }: RouteContext,
) {
  const { data: session } = await auth.getSession();
  if (!session?.user) {
    return Response.json({ error: "Sign in to view customer account status." }, { status: 401 });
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
    const status = await getAccountLinkStatus(activeBusiness.id, customerId);
    if (!status) {
      return Response.json({ error: "Customer not found." }, { status: 404 });
    }

    return Response.json({
      status: status.linkedAt
        ? "linked"
        : status.pendingExpiresAt
          ? "pending"
          : "not_linked",
      isActive: status.isActive,
      linkedAt: status.linkedAt,
      pendingExpiresAt: status.pendingExpiresAt,
    }, { headers: { "Cache-Control": "private, no-store" } });
  } catch {
    console.error("Customer account-link status read failed.");
    return Response.json(
      { error: "We could not load account-link status. Please try again." },
      { status: 500 },
    );
  }
}

export async function POST(
  _request: Request,
  { params }: RouteContext,
) {
  const { data: session } = await auth.getSession();
  if (!session?.user) {
    return Response.json({ error: "Sign in to invite a customer to link an account." }, { status: 401 });
  }

  const { customerId } = await params;
  if (!uuidPattern.test(customerId)) {
    return Response.json({ error: "Customer not found." }, { status: 404 });
  }

  const { activeBusiness } = await getBusinessContext(session.user.id);
  if (!activeBusiness) {
    return Response.json({ error: "Create or select a business first." }, { status: 409 });
  }
  if (!canAccessCustomers(activeBusiness.role, "link")) {
    return Response.json(
      { error: "Your role cannot create customer account links." },
      { status: 403 },
    );
  }

  const token = randomBytes(32).toString("base64url");
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const invitationId = randomUUID();

  try {
    const [, inserted] = await sql.transaction([
      sql`
        UPDATE customer_link_invitations
        SET revoked_at = now()
        WHERE business_id = ${activeBusiness.id}::uuid
          AND customer_id = ${customerId}::uuid
          AND revoked_at IS NULL
          AND expires_at > now()
          AND NOT EXISTS (
            SELECT 1
            FROM customer_account_links AS accepted
            WHERE accepted.invitation_id = customer_link_invitations.id
          )
          AND EXISTS (
            SELECT 1
            FROM customers
            WHERE customers.business_id = ${activeBusiness.id}::uuid
              AND customers.id = ${customerId}::uuid
              AND customers.archived_at IS NULL
          )
      `,
      sql`
        INSERT INTO customer_link_invitations (
          id,
          business_id,
          customer_id,
          token_hash,
          created_by_user_id,
          expires_at
        )
        SELECT
          ${invitationId}::uuid,
          customers.business_id,
          customers.id,
          ${tokenHash},
          ${session.user.id},
          now() + interval '7 days'
        FROM customers
        WHERE customers.business_id = ${activeBusiness.id}::uuid
          AND customers.id = ${customerId}::uuid
          AND customers.archived_at IS NULL
          AND NOT EXISTS (
            SELECT 1
            FROM customer_account_links AS links
            WHERE links.business_id = customers.business_id
              AND links.customer_id = customers.id
              AND links.unlinked_at IS NULL
          )
        RETURNING expires_at::text AS "expiresAt"
      `,
    ]);

    if (!inserted[0]) {
      const currentStatus = await getAccountLinkStatus(
        activeBusiness.id,
        customerId,
      );
      if (!currentStatus) {
        return Response.json({ error: "Customer not found." }, { status: 404 });
      }
      if (currentStatus.linkedAt) {
        return Response.json(
          { error: "This customer record is already linked to an account." },
          { status: 409 },
        );
      }
      return Response.json(
        { error: "Archived customer records cannot be linked to an account." },
        { status: 409 },
      );
    }

    return Response.json(
      {
        token,
        expiresAt: inserted[0].expiresAt,
      },
      {
        status: 201,
        headers: { "Cache-Control": "private, no-store" },
      },
    );
  } catch {
    console.error("Customer account-link invitation creation failed.");
    return Response.json(
      { error: "We could not create the account link. Please try again." },
      { status: 500 },
    );
  }
}
