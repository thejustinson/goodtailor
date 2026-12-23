import { randomUUID } from "node:crypto";
import { auth } from "@/lib/auth/server";
import { getBusinessContext } from "@/lib/businesses";
import { sql } from "@/lib/db";
import { canInviteRole, hasBusinessPermission } from "@/lib/permissions";

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

type RouteContext = {
  params: Promise<{ invitationId: string }>;
};

export async function DELETE(_request: Request, { params }: RouteContext) {
  const { data: session } = await auth.getSession();
  if (!session?.user) {
    return Response.json(
      { error: "Sign in to revoke staff invitations." },
      { status: 401 },
    );
  }

  const { invitationId } = await params;
  if (!uuidPattern.test(invitationId)) {
    return Response.json({ error: "Invitation not found." }, { status: 404 });
  }

  const { activeBusiness } = await getBusinessContext(session.user.id);
  if (!activeBusiness) {
    return Response.json(
      { error: "Create or select a business first." },
      { status: 409 },
    );
  }
  if (!hasBusinessPermission(activeBusiness.role, "team:invite")) {
    return Response.json(
      { error: "Your role cannot revoke staff invitations." },
      { status: 403 },
    );
  }

  try {
    const existing = await sql`
      SELECT id::text AS id, role
      FROM business_invitations
      WHERE id = ${invitationId}::uuid
        AND business_id = ${activeBusiness.id}::uuid
        AND revoked_at IS NULL
        AND accepted_at IS NULL
        AND expires_at > now()
      LIMIT 1
    `;
    if (!existing[0]) {
      return Response.json(
        { error: "Pending invitation not found." },
        { status: 404 },
      );
    }

    if (!canInviteRole(activeBusiness.role, String(existing[0].role))) {
      return Response.json(
        { error: "Your role cannot revoke an invitation for that role." },
        { status: 403 },
      );
    }

    const eventId = randomUUID();
    const revoked = await sql`
      WITH revoked_invitation AS (
        UPDATE business_invitations
        SET
          revoked_at = now(),
          revoked_by_user_id = ${session.user.id}
        WHERE id = ${invitationId}::uuid
          AND business_id = ${activeBusiness.id}::uuid
          AND revoked_at IS NULL
          AND accepted_at IS NULL
          AND expires_at > now()
        RETURNING id, role, label
      ),
      audit_event AS (
        INSERT INTO business_events (
          id,
          business_id,
          actor_user_id,
          event_type,
          target_invitation_id,
          metadata
        )
        SELECT
          ${eventId}::uuid,
          ${activeBusiness.id}::uuid,
          ${session.user.id},
          'invitation_revoked',
          revoked_invitation.id,
          jsonb_build_object(
            'role', revoked_invitation.role,
            'label', revoked_invitation.label
          )
        FROM revoked_invitation
      )
      SELECT id::text AS id FROM revoked_invitation
    `;

    if (!revoked[0]) {
      return Response.json(
        { error: "This invitation is no longer pending." },
        { status: 409 },
      );
    }

    return new Response(null, {
      status: 204,
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch {
    console.error("Business invitation revocation failed.");
    return Response.json(
      { error: "We could not revoke this invitation. Please try again." },
      { status: 500 },
    );
  }
}
