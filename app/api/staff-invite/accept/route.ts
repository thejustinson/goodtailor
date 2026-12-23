import { createHash, randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { auth } from "@/lib/auth/server";
import { isStaffInviteToken } from "@/lib/business-domain";
import { activeBusinessCookie } from "@/lib/businesses";
import { sql } from "@/lib/db";

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

export async function POST(request: Request) {
  const { data: session } = await auth.getSession();
  if (!session?.user) {
    return Response.json(
      { error: "Sign in before accepting this staff invitation." },
      { status: 401 },
    );
  }

  let input: unknown;
  try {
    input = await request.json();
  } catch {
    return Response.json(
      { error: "The invitation is invalid or expired." },
      { status: 400 },
    );
  }

  if (!isRecord(input) || !isStaffInviteToken(input.token)) {
    return Response.json(
      { error: "The invitation is invalid or expired." },
      { status: 400 },
    );
  }

  const tokenHash = createHash("sha256").update(input.token).digest("hex");
  const fallbackName = (session.user.name?.trim() || "Team member").slice(0, 160);
  const eventId = randomUUID();

  try {
    // Check invitation state first for clean, accurate responses
    const invRows = await sql`
      SELECT
        i.id::text AS id,
        i.business_id::text AS "businessId",
        b.name AS "businessName",
        i.role,
        i.revoked_at AS "revokedAt",
        i.accepted_at AS "acceptedAt",
        i.accepted_by_user_id AS "acceptedByUserId",
        i.expires_at > now() AS "isUnexpired"
      FROM business_invitations AS i
      INNER JOIN businesses AS b ON b.id = i.business_id
      WHERE i.token_hash = ${tokenHash}
      LIMIT 1
    `;

    const invitation = invRows[0];
    if (!invitation) {
      return Response.json(
        { error: "This staff invitation is invalid, expired, revoked, or already used." },
        { status: 409 },
      );
    }

    // Idempotent replay by the same user
    if (
      invitation.acceptedAt !== null &&
      invitation.acceptedByUserId === session.user.id
    ) {
      (await cookies()).set(activeBusinessCookie, String(invitation.businessId), {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 365,
      });
      return Response.json(
        {
          membership: {
            businessId: invitation.businessId,
            businessName: invitation.businessName,
            role: invitation.role,
          },
        },
        { headers: { "Cache-Control": "private, no-store" } },
      );
    }

    if (
      invitation.revokedAt !== null ||
      invitation.acceptedAt !== null ||
      !invitation.isUnexpired
    ) {
      return Response.json(
        { error: "This staff invitation is invalid, expired, revoked, or already used." },
        { status: 409 },
      );
    }

    // Check existing membership status without overwriting an active membership
    const existingMember = await sql`
      SELECT status, role
      FROM business_memberships
      WHERE business_id = ${invitation.businessId}::uuid
        AND user_id = ${session.user.id}
      LIMIT 1
    `;
    if (existingMember[0]?.status === "active") {
      return Response.json(
        { error: "You are already an active member of this business." },
        { status: 409 },
      );
    }

    const wasRemoved = existingMember[0]?.status === "removed";
    const eventType = wasRemoved ? "member_restored" : "invitation_accepted";

    const accepted = await sql`
      WITH claimed_invitation AS (
        UPDATE business_invitations
        SET
          accepted_at = now(),
          accepted_by_user_id = ${session.user.id}
        WHERE id = ${invitation.id}::uuid
          AND revoked_at IS NULL
          AND accepted_at IS NULL
          AND expires_at > now()
          AND NOT EXISTS (
            SELECT 1
            FROM business_memberships AS existing
            WHERE existing.business_id = business_invitations.business_id
              AND existing.user_id = ${session.user.id}
              AND existing.status = 'active'
          )
        RETURNING id, business_id, role, label
      ),
      ensured_profile AS (
        INSERT INTO user_profiles (user_id, display_name)
        SELECT ${session.user.id}, ${fallbackName}
        FROM claimed_invitation
        ON CONFLICT (user_id) DO NOTHING
      ),
      upserted_membership AS (
        INSERT INTO business_memberships (
          business_id,
          user_id,
          role,
          status,
          updated_at,
          removed_at,
          removed_by_user_id
        )
        SELECT
          claimed_invitation.business_id,
          ${session.user.id},
          claimed_invitation.role,
          'active',
          now(),
          NULL,
          NULL
        FROM claimed_invitation
        ON CONFLICT (business_id, user_id) DO UPDATE
        SET
          role = EXCLUDED.role,
          status = 'active',
          updated_at = now(),
          removed_at = NULL,
          removed_by_user_id = NULL
        WHERE business_memberships.status = 'removed'
        RETURNING business_id, role
      ),
      audit_event AS (
        INSERT INTO business_events (
          id,
          business_id,
          actor_user_id,
          event_type,
          target_user_id,
          target_invitation_id,
          metadata
        )
        SELECT
          ${eventId}::uuid,
          claimed_invitation.business_id,
          ${session.user.id},
          ${eventType}::text,
          ${session.user.id},
          claimed_invitation.id,
          jsonb_build_object(
            'role', claimed_invitation.role,
            'label', claimed_invitation.label
          )
        FROM claimed_invitation
        INNER JOIN upserted_membership
          ON upserted_membership.business_id = claimed_invitation.business_id
      )
      SELECT
        upserted_membership.business_id::text AS "businessId",
        businesses.name AS "businessName",
        upserted_membership.role
      FROM upserted_membership
      INNER JOIN businesses ON businesses.id = upserted_membership.business_id
    `;

    if (!accepted[0]) {
      return Response.json(
        { error: "This staff invitation is invalid, expired, revoked, or already used." },
        { status: 409 },
      );
    }

    (await cookies()).set(activeBusinessCookie, String(accepted[0].businessId), {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    });

    return Response.json(
      { membership: accepted[0] },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch {
    console.error("Staff invitation acceptance failed.");
    return Response.json(
      { error: "We could not accept this invitation. Please try again." },
      { status: 500 },
    );
  }
}
