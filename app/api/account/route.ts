import { auth } from "@/lib/auth/server";
import { sql } from "@/lib/db";
import { parseUserProfileValues } from "@/lib/user-profile-domain";

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function defaultDisplayName(name: unknown, email: unknown): string {
  if (typeof name === "string" && name.trim()) {
    return name.trim().slice(0, 160);
  }
  if (typeof email === "string" && email.includes("@")) {
    return email.slice(0, email.indexOf("@")).slice(0, 160) || "Goodtailor user";
  }
  return "Goodtailor user";
}

export async function GET() {
  const { data: session } = await auth.getSession();
  if (!session?.user) {
    return Response.json({ error: "Sign in to view your account." }, { status: 401 });
  }

  try {
    await sql`
      INSERT INTO user_profiles (user_id, display_name)
      VALUES (
        ${session.user.id},
        ${defaultDisplayName(session.user.name, session.user.email)}
      )
      ON CONFLICT (user_id) DO NOTHING
    `;

    const [profileRows, linkedCustomers] = await Promise.all([
      sql`
        SELECT
          user_id AS "userId",
          display_name AS "displayName",
          phone,
          updated_at::text AS "updatedAt"
        FROM user_profiles
        WHERE user_id = ${session.user.id}
        LIMIT 1
      `,
      sql`
        SELECT
          links.id::text AS id,
          links.linked_at::text AS "linkedAt",
          businesses.id::text AS "businessId",
          businesses.name AS "businessName",
          customers.id::text AS "customerId",
          customers.name AS "customerName"
        FROM customer_account_links AS links
        INNER JOIN businesses ON businesses.id = links.business_id
        INNER JOIN customers
          ON customers.business_id = links.business_id
          AND customers.id = links.customer_id
        WHERE links.user_id = ${session.user.id}
          AND links.unlinked_at IS NULL
        ORDER BY links.linked_at DESC, links.id
      `,
    ]);

    if (!profileRows[0]) {
      throw new Error("The user profile could not be loaded.");
    }

    return Response.json(
      {
        profile: profileRows[0],
        email: typeof session.user.email === "string" ? session.user.email : "",
        linkedCustomers,
      },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch {
    console.error("Customer account read failed.");
    return Response.json(
      { error: "We could not load your account. Please try again." },
      { status: 500 },
    );
  }
}

export async function PATCH(request: Request) {
  const { data: session } = await auth.getSession();
  if (!session?.user) {
    return Response.json({ error: "Sign in to update your account." }, { status: 401 });
  }

  let input: unknown;
  try {
    input = await request.json();
  } catch {
    return Response.json({ error: "The request body must be valid JSON." }, { status: 400 });
  }
  if (!isRecord(input)) {
    return Response.json({ error: "Check your profile details and try again." }, { status: 400 });
  }

  const profile = parseUserProfileValues(input);
  if (!profile) {
    return Response.json({ error: "Check your profile details and try again." }, { status: 400 });
  }

  try {
    const rows = await sql`
      INSERT INTO user_profiles (user_id, display_name, phone)
      VALUES (${session.user.id}, ${profile.displayName}, ${profile.phone})
      ON CONFLICT (user_id) DO UPDATE
      SET
        display_name = EXCLUDED.display_name,
        phone = EXCLUDED.phone,
        updated_at = now()
      RETURNING
        user_id AS "userId",
        display_name AS "displayName",
        phone,
        updated_at::text AS "updatedAt"
    `;
    return Response.json(
      { profile: rows[0] },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch {
    console.error("Customer account update failed.");
    return Response.json(
      { error: "We could not save your profile. Your changes are still available to retry." },
      { status: 500 },
    );
  }
}
