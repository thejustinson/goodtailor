import { randomUUID } from "node:crypto";
import { auth } from "@/lib/auth/server";
import { parseBusinessSettingsInput } from "@/lib/business-domain";
import { getBusinessContext } from "@/lib/businesses";
import { sql } from "@/lib/db";
import { hasBusinessPermission } from "@/lib/permissions";

export async function GET() {
  const { data: session } = await auth.getSession();
  if (!session?.user) {
    return Response.json(
      { error: "Sign in to view business settings." },
      { status: 401 },
    );
  }

  const { activeBusiness } = await getBusinessContext(session.user.id);
  if (!activeBusiness) {
    return Response.json(
      { error: "Create or select a business first." },
      { status: 409 },
    );
  }
  if (!hasBusinessPermission(activeBusiness.role, "business:read")) {
    return Response.json(
      { error: "Your role cannot view business settings." },
      { status: 403 },
    );
  }

  try {
    const rows = await sql`
      SELECT
        b.id::text AS id,
        b.name,
        b.business_type AS "businessType",
        b.description,
        b.contact_phone AS "contactPhone",
        b.contact_email AS "contactEmail",
        b.address,
        b.updated_at::text AS "updatedAt",
        m.role
      FROM businesses AS b
      INNER JOIN business_memberships AS m
        ON m.business_id = b.id
        AND m.user_id = ${session.user.id}
        AND m.status = 'active'
      WHERE b.id = ${activeBusiness.id}::uuid
      LIMIT 1
    `;
    if (!rows[0]) {
      return Response.json({ error: "Business not found." }, { status: 404 });
    }
    return Response.json(
      { business: rows[0] },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch {
    console.error("Business settings read failed.");
    return Response.json(
      { error: "We could not load business settings. Please try again." },
      { status: 500 },
    );
  }
}

export async function PATCH(request: Request) {
  const { data: session } = await auth.getSession();
  if (!session?.user) {
    return Response.json(
      { error: "Sign in to update business settings." },
      { status: 401 },
    );
  }

  const { activeBusiness } = await getBusinessContext(session.user.id);
  if (!activeBusiness) {
    return Response.json(
      { error: "Create or select a business first." },
      { status: 409 },
    );
  }
  if (!hasBusinessPermission(activeBusiness.role, "business:update")) {
    return Response.json(
      { error: "Your role cannot update business settings." },
      { status: 403 },
    );
  }

  let input: unknown;
  try {
    input = await request.json();
  } catch {
    return Response.json(
      { error: "The request body must be valid JSON." },
      { status: 400 },
    );
  }

  const parsed = parseBusinessSettingsInput(input);
  if (!parsed) {
    return Response.json(
      { error: "Enter a valid business name, type, and contact details." },
      { status: 400 },
    );
  }

  try {
    const eventId = randomUUID();
    const rows = await sql`
      WITH updated_business AS (
        UPDATE businesses
        SET
          name = ${parsed.name},
          business_type = ${parsed.businessType},
          description = ${parsed.description},
          contact_phone = ${parsed.contactPhone},
          contact_email = ${parsed.contactEmail},
          address = ${parsed.address},
          updated_at = now()
        WHERE id = ${activeBusiness.id}::uuid
        RETURNING
          id::text AS id,
          name,
          business_type AS "businessType",
          description,
          contact_phone AS "contactPhone",
          contact_email AS "contactEmail",
          address,
          updated_at::text AS "updatedAt"
      ),
      audit_event AS (
        INSERT INTO business_events (
          id,
          business_id,
          actor_user_id,
          event_type,
          metadata
        )
        SELECT
          ${eventId}::uuid,
          ${activeBusiness.id}::uuid,
          ${session.user.id},
          'business_updated',
          jsonb_build_object(
            'name', updated_business.name,
            'businessType', updated_business."businessType"
          )
        FROM updated_business
      )
      SELECT
        updated_business.*,
        ${activeBusiness.role}::text AS role
      FROM updated_business
    `;

    if (!rows[0]) {
      return Response.json({ error: "Business not found." }, { status: 404 });
    }

    return Response.json(
      { business: rows[0] },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch {
    console.error("Business settings update failed.");
    return Response.json(
      { error: "We could not save business settings. Please try again." },
      { status: 500 },
    );
  }
}
