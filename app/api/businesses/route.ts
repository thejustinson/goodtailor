import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { auth } from "@/lib/auth/server";
import {
  activeBusinessCookie,
  type BusinessType,
  getBusinessContext,
} from "@/lib/businesses";
import { sql } from "@/lib/db";

const businessTypes = new Set<BusinessType>([
  "independent_tailor",
  "tailoring_shop",
  "fashion_house",
]);

export async function POST(request: Request) {
  const { data: session } = await auth.getSession();
  if (!session?.user) {
    return Response.json({ error: "Sign in to create a business." }, { status: 401 });
  }

  let input: unknown;
  try {
    input = await request.json();
  } catch {
    return Response.json({ error: "The request body must be valid JSON." }, { status: 400 });
  }

  if (!input || typeof input !== "object") {
    return Response.json({ error: "Enter a business name and type." }, { status: 400 });
  }

  const body = input as Record<string, unknown>;
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const businessType =
    typeof body.businessType === "string" ? body.businessType : "";

  if (name.length < 2 || name.length > 100 || !businessTypes.has(businessType as BusinessType)) {
    return Response.json(
      { error: "Enter a business name and choose a business type." },
      { status: 400 },
    );
  }

  try {
    const { businesses } = await getBusinessContext(session.user.id);
    if (businesses.length > 0) {
      return Response.json(
        { error: "A business is already linked to this account." },
        { status: 409 },
      );
    }

    const businessId = randomUUID();
    const created = await sql`
      WITH new_business AS (
        INSERT INTO businesses (id, name, business_type, created_by_user_id)
        VALUES (
          ${businessId}::uuid,
          ${name},
          ${businessType},
          ${session.user.id}
        )
        RETURNING id
      )
      INSERT INTO business_memberships (business_id, user_id, role)
      SELECT id, ${session.user.id}, 'owner'
      FROM new_business
      RETURNING business_id::text AS id
    `;

    if (created.length !== 1) {
      throw new Error("Business and owner membership were not created together.");
    }

    (await cookies()).set(activeBusinessCookie, businessId, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    });

    return Response.json({ businessId }, { status: 201 });
  } catch {
    console.error("Business setup failed.");
    return Response.json(
      { error: "We could not create the business. Please try again." },
      { status: 500 },
    );
  }
}
