import { createHash, randomBytes, randomUUID } from "node:crypto";
import { auth } from "@/lib/auth/server";
import { parseStaffInvitationInput } from "@/lib/business-domain";
import { getBusinessContext } from "@/lib/businesses";
import { sql } from "@/lib/db";
import { canInviteRole, hasBusinessPermission } from "@/lib/permissions";

export async function POST(request: Request) {
  const { data: session } = await auth.getSession();
  if (!session?.user) {
    return Response.json(
      { error: "Sign in to invite staff members." },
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
  if (!hasBusinessPermission(activeBusiness.role, "team:invite")) {
    return Response.json(
      { error: "Your role cannot invite staff members." },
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

  const parsed = parseStaffInvitationInput(input);
  if (!parsed) {
    return Response.json(
      { error: "Choose a valid role and optional label (up to 120 characters)." },
      { status: 400 },
    );
  }

  if (!canInviteRole(activeBusiness.role, parsed.role)) {
    return Response.json(
      { error: "Your role cannot invite someone with that permission level." },
      { status: 403 },
    );
  }

  const token = randomBytes(32).toString("base64url");
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const invitationId = randomUUID();
  const eventId = randomUUID();

  try {
    const inserted = await sql`
      WITH new_invitation AS (
        INSERT INTO business_invitations (
          id,
          business_id,
          role,
          label,
          token_hash,
          created_by_user_id,
          expires_at
        )
        VALUES (
          ${invitationId}::uuid,
          ${activeBusiness.id}::uuid,
          ${parsed.role},
          ${parsed.label},
          ${tokenHash},
          ${session.user.id},
          now() + interval '7 days'
        )
        RETURNING
          id::text AS id,
          role,
          label,
          created_at::text AS "createdAt",
          expires_at::text AS "expiresAt"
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
          'invitation_created',
          new_invitation.id::uuid,
          jsonb_build_object(
            'role', new_invitation.role,
            'label', new_invitation.label
          )
        FROM new_invitation
      )
      SELECT * FROM new_invitation
    `;

    if (!inserted[0]) {
      throw new Error("Staff invitation could not be created.");
    }

    return Response.json(
      {
        invitation: inserted[0],
        token,
      },
      {
        status: 201,
        headers: { "Cache-Control": "private, no-store" },
      },
    );
  } catch {
    console.error("Business staff invitation creation failed.");
    return Response.json(
      { error: "We could not create the staff invitation. Please try again." },
      { status: 500 },
    );
  }
}
