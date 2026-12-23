import { cookies } from "next/headers";
import { auth } from "@/lib/auth/server";
import { activeBusinessCookie } from "@/lib/businesses";
import { sql } from "@/lib/db";

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function POST(request: Request) {
  const { data: session } = await auth.getSession();
  if (!session?.user) {
    return Response.json({ error: "Sign in to switch businesses." }, { status: 401 });
  }

  let input: unknown;
  try {
    input = await request.json();
  } catch {
    return Response.json({ error: "The request body must be valid JSON." }, { status: 400 });
  }

  const businessId =
    input && typeof input === "object" && "businessId" in input
      ? input.businessId
      : null;
  if (typeof businessId !== "string" || !uuidPattern.test(businessId)) {
    return Response.json({ error: "Choose a valid business." }, { status: 400 });
  }

  try {
    const membership = await sql`
      SELECT 1
      FROM business_memberships
      WHERE business_id = ${businessId}::uuid
        AND user_id = ${session.user.id}
        AND status = 'active'
      LIMIT 1
    `;

    if (membership.length === 0) {
      return Response.json({ error: "You do not belong to that business." }, { status: 403 });
    }

    (await cookies()).set(activeBusinessCookie, businessId, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    });

    return Response.json({ success: true });
  } catch {
    console.error("Business switch failed.");
    return Response.json(
      { error: "We could not switch businesses. Please try again." },
      { status: 500 },
    );
  }
}
