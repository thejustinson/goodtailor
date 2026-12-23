import { randomUUID } from "node:crypto";
import { auth } from "@/lib/auth/server";
import { getBusinessContext } from "@/lib/businesses";
import { sql } from "@/lib/db";
import {
  canChangeMemberRole,
  canRemoveMember,
  hasBusinessPermission,
  isInvitableBusinessRole,
} from "@/lib/permissions";

type RouteContext = {
  params: Promise<{ memberUserId: string }>;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

export async function PATCH(request: Request, { params }: RouteContext) {
  const { data: session } = await auth.getSession();
  if (!session?.user) {
    return Response.json(
      { error: "Sign in to manage team roles." },
      { status: 401 },
    );
  }

  const { memberUserId } = await params;
  const targetUserId = decodeURIComponent(memberUserId);
  if (!targetUserId || targetUserId.length > 200) {
    return Response.json({ error: "Team member not found." }, { status: 404 });
  }

  const { activeBusiness } = await getBusinessContext(session.user.id);
  if (!activeBusiness) {
    return Response.json(
      { error: "Create or select a business first." },
      { status: 409 },
    );
  }
  if (!hasBusinessPermission(activeBusiness.role, "team:manage")) {
    return Response.json(
      { error: "Your role cannot change team member roles." },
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

  if (
    !isRecord(input) ||
    Object.keys(input).some((key) => key !== "role") ||
    typeof input.role !== "string" ||
    !isInvitableBusinessRole(input.role)
  ) {
    return Response.json({ error: "Choose a valid role." }, { status: 400 });
  }
  const nextRole = input.role;

  try {
    const existing = await sql`
      SELECT role, status
      FROM business_memberships
      WHERE business_id = ${activeBusiness.id}::uuid
        AND user_id = ${targetUserId}
      LIMIT 1
    `;
    if (!existing[0] || existing[0].status !== "active") {
      return Response.json(
        { error: "Active team member not found." },
        { status: 404 },
      );
    }

    const currentRole = String(existing[0].role);
    if (
      !canChangeMemberRole(
        activeBusiness.role,
        session.user.id,
        targetUserId,
        currentRole,
        nextRole,
      )
    ) {
      return Response.json(
        { error: "Your role cannot assign or change this member's role." },
        { status: 403 },
      );
    }

    if (currentRole === nextRole) {
      return Response.json(
        { role: currentRole },
        { headers: { "Cache-Control": "private, no-store" } },
      );
    }

    const eventId = randomUUID();
    const updated = await sql`
      WITH updated_member AS (
        UPDATE business_memberships
        SET
          role = ${nextRole},
          updated_at = now()
        WHERE business_id = ${activeBusiness.id}::uuid
          AND user_id = ${targetUserId}
          AND status = 'active'
          AND role = ${currentRole}
        RETURNING user_id, role
      ),
      audit_event AS (
        INSERT INTO business_events (
          id,
          business_id,
          actor_user_id,
          event_type,
          target_user_id,
          metadata
        )
        SELECT
          ${eventId}::uuid,
          ${activeBusiness.id}::uuid,
          ${session.user.id},
          'member_role_changed',
          updated_member.user_id,
          jsonb_build_object(
            'fromRole', ${currentRole}::text,
            'toRole', updated_member.role
          )
        FROM updated_member
      )
      SELECT role FROM updated_member
    `;

    if (!updated[0]) {
      return Response.json(
        { error: "This member changed elsewhere. Reload and try again." },
        { status: 409 },
      );
    }

    return Response.json(
      { role: updated[0].role },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch {
    console.error("Team member role update failed.");
    return Response.json(
      { error: "We could not update this member's role. Please try again." },
      { status: 500 },
    );
  }
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  const { data: session } = await auth.getSession();
  if (!session?.user) {
    return Response.json(
      { error: "Sign in to remove team members." },
      { status: 401 },
    );
  }

  const { memberUserId } = await params;
  const targetUserId = decodeURIComponent(memberUserId);
  if (!targetUserId || targetUserId.length > 200) {
    return Response.json({ error: "Team member not found." }, { status: 404 });
  }

  const { activeBusiness } = await getBusinessContext(session.user.id);
  if (!activeBusiness) {
    return Response.json(
      { error: "Create or select a business first." },
      { status: 409 },
    );
  }
  if (!hasBusinessPermission(activeBusiness.role, "team:manage")) {
    return Response.json(
      { error: "Your role cannot remove team members." },
      { status: 403 },
    );
  }

  try {
    const existing = await sql`
      SELECT role, status
      FROM business_memberships
      WHERE business_id = ${activeBusiness.id}::uuid
        AND user_id = ${targetUserId}
      LIMIT 1
    `;
    if (!existing[0] || existing[0].status !== "active") {
      return Response.json(
        { error: "Active team member not found." },
        { status: 404 },
      );
    }

    const currentRole = String(existing[0].role);
    if (
      !canRemoveMember(
        activeBusiness.role,
        session.user.id,
        targetUserId,
        currentRole,
      )
    ) {
      return Response.json(
        { error: "Your role cannot remove this team member." },
        { status: 403 },
      );
    }

    const eventId = randomUUID();
    const removed = await sql`
      WITH removed_member AS (
        UPDATE business_memberships
        SET
          status = 'removed',
          removed_at = now(),
          removed_by_user_id = ${session.user.id},
          updated_at = now()
        WHERE business_id = ${activeBusiness.id}::uuid
          AND user_id = ${targetUserId}
          AND status = 'active'
          AND role = ${currentRole}
        RETURNING user_id, role
      ),
      audit_event AS (
        INSERT INTO business_events (
          id,
          business_id,
          actor_user_id,
          event_type,
          target_user_id,
          metadata
        )
        SELECT
          ${eventId}::uuid,
          ${activeBusiness.id}::uuid,
          ${session.user.id},
          'member_removed',
          removed_member.user_id,
          jsonb_build_object('role', removed_member.role)
        FROM removed_member
      )
      SELECT user_id AS "userId" FROM removed_member
    `;

    if (!removed[0]) {
      return Response.json(
        { error: "This member is no longer active." },
        { status: 409 },
      );
    }

    return new Response(null, {
      status: 204,
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch {
    console.error("Team member removal failed.");
    return Response.json(
      { error: "We could not remove this team member. Please try again." },
      { status: 500 },
    );
  }
}
