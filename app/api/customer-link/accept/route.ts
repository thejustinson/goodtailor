import { createHash, randomUUID } from "node:crypto";
import { auth } from "@/lib/auth/server";
import { sql } from "@/lib/db";

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

export async function POST(request: Request) {
  const { data: session } = await auth.getSession();
  if (!session?.user) {
    return Response.json({ error: "Sign in before accepting this link." }, { status: 401 });
  }

  let input: unknown;
  try {
    input = await request.json();
  } catch {
    return Response.json({ error: "The invitation is invalid or expired." }, { status: 400 });
  }
  if (
    !isRecord(input) ||
    typeof input.token !== "string" ||
    !/^[A-Za-z0-9_-]{43}$/.test(input.token)
  ) {
    return Response.json({ error: "The invitation is invalid or expired." }, { status: 400 });
  }

  const tokenHash = createHash("sha256").update(input.token).digest("hex");
  const linkId = randomUUID();

  try {
    const inserted = await sql`
      WITH eligible_invitation AS (
        SELECT
          invitations.id,
          invitations.business_id,
          invitations.customer_id
        FROM customer_link_invitations AS invitations
        INNER JOIN customers
          ON customers.business_id = invitations.business_id
          AND customers.id = invitations.customer_id
        WHERE invitations.token_hash = ${tokenHash}
          AND invitations.revoked_at IS NULL
          AND invitations.expires_at > now()
          AND customers.archived_at IS NULL
          AND NOT EXISTS (
            SELECT 1
            FROM customer_account_links AS existing
            WHERE existing.business_id = invitations.business_id
              AND existing.unlinked_at IS NULL
              AND (
                existing.customer_id = invitations.customer_id
                OR existing.user_id = ${session.user.id}
              )
          )
      ),
      created_link AS (
        INSERT INTO customer_account_links (
          id,
          business_id,
          customer_id,
          user_id,
          invitation_id
        )
        SELECT
          ${linkId}::uuid,
          eligible_invitation.business_id,
          eligible_invitation.customer_id,
          ${session.user.id},
          eligible_invitation.id
        FROM eligible_invitation
        ON CONFLICT DO NOTHING
        RETURNING
          id,
          business_id,
          customer_id,
          user_id,
          linked_at
      )
      SELECT
        created_link.id::text AS id,
        created_link.linked_at::text AS "linkedAt",
        businesses.name AS "businessName",
        customers.id::text AS "customerId",
        customers.name AS "customerName"
      FROM created_link
      INNER JOIN businesses ON businesses.id = created_link.business_id
      INNER JOIN customers
        ON customers.business_id = created_link.business_id
        AND customers.id = created_link.customer_id
    `;

    const existing = inserted[0]
      ? inserted
      : await sql`
          SELECT
            links.id::text AS id,
            links.linked_at::text AS "linkedAt",
            businesses.name AS "businessName",
            customers.id::text AS "customerId",
            customers.name AS "customerName"
          FROM customer_account_links AS links
          INNER JOIN businesses ON businesses.id = links.business_id
          INNER JOIN customers
            ON customers.business_id = links.business_id
            AND customers.id = links.customer_id
          WHERE links.invitation_id = (
            SELECT id
            FROM customer_link_invitations
            WHERE token_hash = ${tokenHash}
            LIMIT 1
          )
            AND links.user_id = ${session.user.id}
            AND links.unlinked_at IS NULL
          LIMIT 1
        `;

    if (!existing[0]) {
      return Response.json(
        { error: "This invitation is invalid, expired, revoked, or already used." },
        { status: 409 },
      );
    }

    return Response.json(
      { link: existing[0] },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch {
    console.error("Customer account-link acceptance failed.");
    return Response.json(
      { error: "We could not accept this invitation. Please try again." },
      { status: 500 },
    );
  }
}
