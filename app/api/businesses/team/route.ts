import { auth } from "@/lib/auth/server";
import { getBusinessContext } from "@/lib/businesses";
import { sql } from "@/lib/db";
import { hasBusinessPermission } from "@/lib/permissions";

export async function GET() {
  const { data: session } = await auth.getSession();
  if (!session?.user) {
    return Response.json(
      { error: "Sign in to view your team." },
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
  if (!hasBusinessPermission(activeBusiness.role, "team:read")) {
    return Response.json(
      { error: "Your role cannot view team management." },
      { status: 403 },
    );
  }

  const canManageInvites = hasBusinessPermission(
    activeBusiness.role,
    "team:invite",
  );

  try {
    const members = await sql`
      SELECT
        m.user_id AS "userId",
        COALESCE(NULLIF(btrim(p.display_name), ''), 'Team member') AS "displayName",
        m.role,
        m.status,
        m.created_at::text AS "createdAt",
        m.removed_at::text AS "removedAt"
      FROM business_memberships AS m
      LEFT JOIN user_profiles AS p ON p.user_id = m.user_id
      WHERE m.business_id = ${activeBusiness.id}::uuid
      ORDER BY
        CASE m.status WHEN 'active' THEN 0 ELSE 1 END,
        CASE m.role
          WHEN 'owner' THEN 0
          WHEN 'administrator' THEN 1
          WHEN 'manager' THEN 2
          WHEN 'tailor_staff' THEN 3
          ELSE 4
        END,
        m.created_at ASC
    `;

    const invitations = canManageInvites
      ? await sql`
          SELECT
            id::text AS id,
            role,
            label,
            created_at::text AS "createdAt",
            expires_at::text AS "expiresAt"
          FROM business_invitations
          WHERE business_id = ${activeBusiness.id}::uuid
            AND revoked_at IS NULL
            AND accepted_at IS NULL
            AND expires_at > now()
          ORDER BY created_at DESC
        `
      : [];

    const events = await sql`
      SELECT
        e.id::text AS id,
        e.event_type AS "eventType",
        COALESCE(NULLIF(btrim(actor.display_name), ''), 'Team member') AS "actorName",
        CASE
          WHEN e.target_user_id IS NULL THEN NULL
          ELSE COALESCE(NULLIF(btrim(target.display_name), ''), 'Team member')
        END AS "targetName",
        e.metadata,
        e.created_at::text AS "createdAt"
      FROM business_events AS e
      LEFT JOIN user_profiles AS actor ON actor.user_id = e.actor_user_id
      LEFT JOIN user_profiles AS target ON target.user_id = e.target_user_id
      WHERE e.business_id = ${activeBusiness.id}::uuid
      ORDER BY e.created_at DESC, e.id DESC
      LIMIT 30
    `;

    return Response.json(
      {
        members,
        invitations,
        events,
        currentUserId: session.user.id,
        currentRole: activeBusiness.role,
      },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch {
    console.error("Business team read failed.");
    return Response.json(
      { error: "We could not load team details. Please try again." },
      { status: 500 },
    );
  }
}
