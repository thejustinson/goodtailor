import { createHash, randomUUID } from "node:crypto";
import { auth } from "@/lib/auth/server";
import { sql } from "@/lib/db";
import { listCustomerMeasurementProfiles, getCustomerMeasurementProfile } from "@/lib/customer-measurements";
import { parseMeasurementProfileInput } from "@/lib/measurement-domain";

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

export async function GET() {
  const { data: session } = await auth.getSession();
  if (!session?.user) {
    return Response.json({ error: "Sign in to view your measurements." }, { status: 401 });
  }

  try {
    const profiles = await listCustomerMeasurementProfiles(session.user.id);
    return Response.json(
      { profiles },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch {
    console.error("Customer measurement list read failed.");
    return Response.json(
      { error: "We could not load your measurement profiles. Please try again." },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  const { data: session } = await auth.getSession();
  if (!session?.user) {
    return Response.json({ error: "Sign in to add a measurement profile." }, { status: 401 });
  }

  let input: unknown;
  try {
    input = await request.json();
  } catch {
    return Response.json({ error: "The request body must be valid JSON." }, { status: 400 });
  }
  if (!isRecord(input) || typeof input.clientOperationId !== "string" ||
      !uuidPattern.test(input.clientOperationId)) {
    return Response.json({ error: "Check the measurement profile and try again." }, { status: 400 });
  }

  const profile = parseMeasurementProfileInput({
    name: input.name,
    garmentType: input.garmentType,
    unit: input.unit,
    measurements: input.measurements,
  });
  if (!profile) {
    return Response.json(
      { error: "Enter a profile name and at least one valid measurement." },
      { status: 400 },
    );
  }

  const requestHash = createHash("sha256")
    .update(JSON.stringify({ userId: session.user.id, ...profile }))
    .digest("hex");
  const profileId = randomUUID();

  try {
    const inserted = await sql`
      WITH new_profile AS (
        INSERT INTO customer_measurement_profiles (
          id,
          user_id,
          client_operation_id,
          creation_request_hash,
          name,
          garment_type,
          current_revision
        )
        VALUES (
          ${profileId}::uuid,
          ${session.user.id},
          ${input.clientOperationId}::uuid,
          ${requestHash},
          ${profile.name},
          ${profile.garmentType},
          1
        )
        ON CONFLICT (client_operation_id) DO NOTHING
        RETURNING id, user_id
      ),
      new_revision AS (
        INSERT INTO customer_measurement_revisions (
          profile_id,
          revision_number,
          unit,
          measurements,
          created_by_user_id
        )
        SELECT
          new_profile.id,
          1,
          ${profile.unit},
          ${JSON.stringify(profile.measurements)}::jsonb,
          new_profile.user_id
        FROM new_profile
        RETURNING profile_id
      )
      SELECT new_profile.id::text AS id
      FROM new_profile
      INNER JOIN new_revision ON new_revision.profile_id = new_profile.id
    `;

    let createdProfileId =
      typeof inserted[0]?.id === "string" ? inserted[0].id : null;
    if (!createdProfileId) {
      const replay = await sql`
        SELECT
          id::text AS id,
          user_id AS "userId",
          creation_request_hash AS "requestHash"
        FROM customer_measurement_profiles
        WHERE client_operation_id = ${input.clientOperationId}::uuid
        LIMIT 1
      `;
      if (
        typeof replay[0]?.id !== "string" ||
        replay[0]?.userId !== session.user.id ||
        replay[0]?.requestHash !== requestHash
      ) {
        return Response.json(
          { error: "This profile operation was already used. Refresh and try again." },
          { status: 409 },
        );
      }
      createdProfileId = replay[0].id;
    }
    if (!createdProfileId) {
      throw new Error("The new measurement profile could not be identified.");
    }

    const savedProfile = await getCustomerMeasurementProfile(
      session.user.id,
      createdProfileId,
    );
    if (!savedProfile) {
      throw new Error("The new measurement profile could not be loaded.");
    }

    return Response.json(
      { profile: savedProfile },
      {
        status: inserted[0] ? 201 : 200,
        headers: { "Cache-Control": "private, no-store" },
      },
    );
  } catch {
    console.error("Customer measurement profile creation failed.");
    return Response.json(
      { error: "We could not save this measurement profile. Please retry it." },
      { status: 500 },
    );
  }
}
