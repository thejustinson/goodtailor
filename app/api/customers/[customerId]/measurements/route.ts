import { auth } from "@/lib/auth/server";
import { getBusinessContext } from "@/lib/businesses";
import { canAccessCustomers } from "@/lib/customer-permissions";
import { canAccessMeasurements } from "@/lib/measurement-permissions";
import { sql } from "@/lib/db";

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

type RouteContext = {
  params: Promise<{ customerId: string }>;
};

export async function GET(_request: Request, { params }: RouteContext) {
  const { data: session } = await auth.getSession();
  if (!session?.user) {
    return Response.json({ error: "Sign in to view customer measurements." }, { status: 401 });
  }

  const { customerId } = await params;
  if (!uuidPattern.test(customerId)) {
    return Response.json({ error: "Customer not found." }, { status: 404 });
  }

  const { activeBusiness } = await getBusinessContext(session.user.id);
  if (!activeBusiness) {
    return Response.json({ error: "Create or select a business first." }, { status: 409 });
  }
  if (
    !canAccessCustomers(activeBusiness.role, "read") ||
    !canAccessMeasurements(activeBusiness.role, "read_shared")
  ) {
    return Response.json(
      { error: "Your role cannot view shared measurements." },
      { status: 403 },
    );
  }

  try {
    const profiles = await sql`
      SELECT
        profiles.id::text AS id,
        profiles.name,
        profiles.garment_type AS "garmentType",
        profiles.current_revision AS "revision",
        revisions.unit,
        revisions.measurements,
        revisions.created_at::text AS "updatedAt"
      FROM customers
      INNER JOIN customer_account_links AS links
        ON links.business_id = customers.business_id
        AND links.customer_id = customers.id
        AND links.unlinked_at IS NULL
      INNER JOIN customer_measurement_grants AS grants
        ON grants.account_link_id = links.id
        AND grants.business_id = customers.business_id
        AND grants.customer_id = customers.id
        AND grants.user_id = links.user_id
        AND grants.revoked_at IS NULL
      INNER JOIN customer_measurement_profiles AS profiles
        ON profiles.id = grants.profile_id
        AND profiles.user_id = links.user_id
      INNER JOIN customer_measurement_revisions AS revisions
        ON revisions.profile_id = profiles.id
        AND revisions.revision_number = profiles.current_revision
      WHERE customers.business_id = ${activeBusiness.id}::uuid
        AND customers.id = ${customerId}::uuid
        AND customers.archived_at IS NULL
      ORDER BY profiles.name, profiles.id
    `;

    return Response.json(
      { profiles },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch {
    console.error("Shared customer measurement read failed.");
    return Response.json(
      { error: "We could not load shared measurements. Please try again." },
      { status: 500 },
    );
  }
}
