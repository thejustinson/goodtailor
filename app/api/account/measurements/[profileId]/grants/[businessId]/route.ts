import { randomUUID } from "node:crypto";
import { auth } from "@/lib/auth/server";
import { sql } from "@/lib/db";

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

type RouteContext = {
  params: Promise<{ profileId: string; businessId: string }>;
};

export async function PUT(_request: Request, { params }: RouteContext) {
  const { data: session } = await auth.getSession();
  if (!session?.user) {
    return Response.json({ error: "Sign in to share your measurements." }, { status: 401 });
  }

  const { profileId, businessId } = await params;
  if (!uuidPattern.test(profileId) || !uuidPattern.test(businessId)) {
    return Response.json(
      { error: "The profile or connected business was not found." },
      { status: 404 },
    );
  }

  try {
    const grantId = randomUUID();
    const rows = await sql`
      WITH owned_profile AS (
        SELECT id, user_id
        FROM customer_measurement_profiles
        WHERE id = ${profileId}::uuid
          AND user_id = ${session.user.id}
      ),
      active_link AS (
        SELECT
          links.id,
          links.business_id,
          links.customer_id,
          links.user_id
        FROM customer_account_links AS links
        INNER JOIN owned_profile
          ON owned_profile.user_id = links.user_id
        WHERE links.business_id = ${businessId}::uuid
          AND links.unlinked_at IS NULL
      ),
      inserted_grant AS (
        INSERT INTO customer_measurement_grants (
          id,
          profile_id,
          user_id,
          business_id,
          customer_id,
          account_link_id,
          granted_by_user_id
        )
        SELECT
          ${grantId}::uuid,
          owned_profile.id,
          owned_profile.user_id,
          active_link.business_id,
          active_link.customer_id,
          active_link.id,
          owned_profile.user_id
        FROM owned_profile
        INNER JOIN active_link ON active_link.user_id = owned_profile.user_id
        ON CONFLICT (profile_id, account_link_id)
          WHERE revoked_at IS NULL
        DO NOTHING
        RETURNING id
      )
      SELECT id::text AS id
      FROM inserted_grant
      UNION ALL
      SELECT grants.id::text AS id
      FROM customer_measurement_grants AS grants
      INNER JOIN owned_profile
        ON owned_profile.id = grants.profile_id
      INNER JOIN active_link
        ON active_link.id = grants.account_link_id
      WHERE grants.revoked_at IS NULL
      LIMIT 1
    `;

    if (!rows[0]) {
      return Response.json(
        { error: "Link this business record to your account before sharing a profile." },
        { status: 404 },
      );
    }

    return Response.json(
      { shared: true },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch {
    console.error("Customer measurement grant creation failed.");
    return Response.json(
      { error: "We could not share this profile. Please try again." },
      { status: 500 },
    );
  }
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  const { data: session } = await auth.getSession();
  if (!session?.user) {
    return Response.json({ error: "Sign in to manage measurement sharing." }, { status: 401 });
  }

  const { profileId, businessId } = await params;
  if (!uuidPattern.test(profileId) || !uuidPattern.test(businessId)) {
    return Response.json(
      { error: "The profile or connected business was not found." },
      { status: 404 },
    );
  }

  try {
    await sql`
      UPDATE customer_measurement_grants AS grants
      SET
        revoked_at = now(),
        revoked_by_user_id = ${session.user.id}
      FROM customer_measurement_profiles AS profiles,
        customer_account_links AS links
      WHERE grants.profile_id = profiles.id
        AND grants.account_link_id = links.id
        AND profiles.id = ${profileId}::uuid
        AND profiles.user_id = ${session.user.id}
        AND grants.business_id = ${businessId}::uuid
        AND grants.user_id = ${session.user.id}
        AND grants.revoked_at IS NULL
    `;
    return new Response(null, {
      status: 204,
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch {
    console.error("Customer measurement grant revocation failed.");
    return Response.json(
      { error: "We could not stop sharing this profile. Please try again." },
      { status: 500 },
    );
  }
}
