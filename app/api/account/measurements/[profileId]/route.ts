import { auth } from "@/lib/auth/server";
import { getCustomerMeasurementProfile } from "@/lib/customer-measurements";
import { sql } from "@/lib/db";
import {
  isMeasurementGarmentType,
  parseMeasurementProfileInput,
} from "@/lib/measurement-domain";

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

type RouteContext = {
  params: Promise<{ profileId: string }>;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

export async function GET(request: Request, { params }: RouteContext) {
  const { data: session } = await auth.getSession();
  if (!session?.user) {
    return Response.json({ error: "Sign in to view your measurements." }, { status: 401 });
  }

  const { profileId } = await params;
  if (!uuidPattern.test(profileId)) {
    return Response.json({ error: "Measurement profile not found." }, { status: 404 });
  }

  const beforeValue = new URL(request.url).searchParams.get("beforeRevision");
  let historyBefore: number | null = null;
  if (beforeValue !== null) {
    const parsedBefore = Number(beforeValue);
    if (
      !/^\d+$/.test(beforeValue) ||
      !Number.isSafeInteger(parsedBefore) ||
      parsedBefore < 1 ||
      parsedBefore > 2_147_483_647
    ) {
      return Response.json({ error: "The history cursor is invalid." }, { status: 400 });
    }
    historyBefore = parsedBefore;
  }

  try {
    const profile = await getCustomerMeasurementProfile(
      session.user.id,
      profileId,
      historyBefore,
    );
    if (!profile) {
      return Response.json({ error: "Measurement profile not found." }, { status: 404 });
    }
    return Response.json(
      { profile },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch {
    console.error("Customer measurement profile read failed.");
    return Response.json(
      { error: "We could not load this measurement profile. Please try again." },
      { status: 500 },
    );
  }
}

export async function PATCH(
  request: Request,
  { params }: RouteContext,
) {
  const { data: session } = await auth.getSession();
  if (!session?.user) {
    return Response.json({ error: "Sign in to update your measurements." }, { status: 401 });
  }

  const { profileId } = await params;
  if (!uuidPattern.test(profileId)) {
    return Response.json({ error: "Measurement profile not found." }, { status: 404 });
  }

  let input: unknown;
  try {
    input = await request.json();
  } catch {
    return Response.json({ error: "The request body must be valid JSON." }, { status: 400 });
  }
  if (
    !isRecord(input) ||
    Object.keys(input).some(
      (key) =>
        key !== "name" &&
        key !== "unit" &&
        key !== "measurements" &&
        key !== "expectedRevision",
    ) ||
    !Number.isSafeInteger(input.expectedRevision) ||
    Number(input.expectedRevision) < 1 ||
    Number(input.expectedRevision) >= 2_147_483_647
  ) {
    return Response.json(
      { error: "Check the measurement changes and try again." },
      { status: 400 },
    );
  }

  try {
    const existing = await sql`
      SELECT
        garment_type AS "garmentType",
        current_revision AS "currentRevision"
      FROM customer_measurement_profiles
      WHERE id = ${profileId}::uuid
        AND user_id = ${session.user.id}
      LIMIT 1
    `;
    if (!existing[0] || !isMeasurementGarmentType(existing[0].garmentType)) {
      return Response.json({ error: "Measurement profile not found." }, { status: 404 });
    }

    const profile = parseMeasurementProfileInput({
      name: input.name,
      garmentType: existing[0].garmentType,
      unit: input.unit,
      measurements: input.measurements,
    });
    if (!profile) {
      return Response.json(
        { error: "Enter a profile name and at least one valid measurement." },
        { status: 400 },
      );
    }

    const updated = await sql`
      WITH updated_profile AS (
        UPDATE customer_measurement_profiles
        SET
          name = ${profile.name},
          current_revision = current_revision + 1,
          updated_at = now()
        WHERE id = ${profileId}::uuid
          AND user_id = ${session.user.id}
          AND current_revision = ${input.expectedRevision}
        RETURNING id, user_id, current_revision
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
          updated_profile.id,
          updated_profile.current_revision,
          ${profile.unit},
          ${JSON.stringify(profile.measurements)}::jsonb,
          updated_profile.user_id
        FROM updated_profile
        RETURNING profile_id
      )
      SELECT updated_profile.id::text AS id
      FROM updated_profile
      INNER JOIN new_revision ON new_revision.profile_id = updated_profile.id
    `;

    if (!updated[0]) {
      const current = await sql`
        SELECT current_revision AS "currentRevision"
        FROM customer_measurement_profiles
        WHERE id = ${profileId}::uuid
          AND user_id = ${session.user.id}
        LIMIT 1
      `;
      if (!current[0]) {
        return Response.json({ error: "Measurement profile not found." }, { status: 404 });
      }
      return Response.json(
        {
          error: "This profile changed elsewhere. Reload it before saving again.",
          code: "revision_conflict",
          currentRevision: current[0].currentRevision,
        },
        { status: 409 },
      );
    }

    const savedProfile = await getCustomerMeasurementProfile(
      session.user.id,
      profileId,
    );
    if (!savedProfile) {
      throw new Error("The updated measurement profile could not be loaded.");
    }
    return Response.json(
      { profile: savedProfile },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch {
    console.error("Customer measurement profile update failed.");
    return Response.json(
      { error: "We could not save this measurement revision. Your previous version is unchanged." },
      { status: 500 },
    );
  }
}
