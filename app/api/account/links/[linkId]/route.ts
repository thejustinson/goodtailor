import { auth } from "@/lib/auth/server";
import { sql } from "@/lib/db";

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ linkId: string }> },
) {
  const { data: session } = await auth.getSession();
  if (!session?.user) {
    return Response.json({ error: "Sign in to manage your linked businesses." }, { status: 401 });
  }

  const { linkId } = await params;
  if (!uuidPattern.test(linkId)) {
    return Response.json({ error: "The linked customer record was not found." }, { status: 404 });
  }

  try {
    const rows = await sql`
      WITH unlinked AS (
        UPDATE customer_account_links
        SET
          unlinked_at = now(),
          unlinked_by_user_id = ${session.user.id}
        WHERE id = ${linkId}::uuid
          AND user_id = ${session.user.id}
          AND unlinked_at IS NULL
        RETURNING id, user_id
      ),
      revoked_grants AS (
        UPDATE customer_measurement_grants AS grants
        SET
          revoked_at = now(),
          revoked_by_user_id = ${session.user.id}
        FROM unlinked
        WHERE grants.account_link_id = unlinked.id
          AND grants.user_id = unlinked.user_id
          AND grants.revoked_at IS NULL
        RETURNING grants.id
      ),
      owned_link AS (
        SELECT id
        FROM customer_account_links
        WHERE id = ${linkId}::uuid
          AND user_id = ${session.user.id}
      )
      SELECT id::text AS id FROM owned_link
    `;
    if (!rows[0]) {
      return Response.json(
        { error: "The linked customer record was not found." },
        { status: 404 },
      );
    }
    return Response.json({ success: true });
  } catch {
    console.error("Customer account unlink failed.");
    return Response.json(
      { error: "We could not unlink this business. Please try again." },
      { status: 500 },
    );
  }
}
