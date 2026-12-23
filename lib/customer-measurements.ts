import "server-only";

import { sql } from "@/lib/db";

export async function listCustomerMeasurementProfiles(userId: string) {
  return sql`
    SELECT
      profiles.id::text AS id,
      profiles.name,
      profiles.garment_type AS "garmentType",
      profiles.current_revision AS "currentRevision",
      profiles.updated_at::text AS "updatedAt",
      revisions.unit,
      revisions.measurements,
      COALESCE((
        SELECT jsonb_agg(
          jsonb_build_object(
            'businessId', businesses.id::text,
            'businessName', businesses.name
          )
          ORDER BY businesses.name
        )
        FROM customer_measurement_grants AS grants
        INNER JOIN customer_account_links AS links
          ON links.id = grants.account_link_id
          AND links.unlinked_at IS NULL
        INNER JOIN businesses ON businesses.id = grants.business_id
        WHERE grants.profile_id = profiles.id
          AND grants.revoked_at IS NULL
      ), '[]'::jsonb) AS "sharedBusinesses"
    FROM customer_measurement_profiles AS profiles
    INNER JOIN customer_measurement_revisions AS revisions
      ON revisions.profile_id = profiles.id
      AND revisions.revision_number = profiles.current_revision
    WHERE profiles.user_id = ${userId}
    ORDER BY profiles.updated_at DESC, profiles.id
  `;
}

export async function getCustomerMeasurementProfile(
  userId: string,
  profileId: string,
  historyBefore: number | null = null,
) {
  const rows = await sql`
    SELECT
      profiles.id::text AS id,
      profiles.name,
      profiles.garment_type AS "garmentType",
      profiles.current_revision AS "currentRevision",
      profiles.updated_at::text AS "updatedAt",
      current_revision.unit,
      current_revision.measurements,
      COALESCE((
        SELECT jsonb_agg(
          jsonb_build_object(
            'revision', history.revision_number,
            'unit', history.unit,
            'measurements', history.measurements,
            'createdAt', history.created_at::text
          )
          ORDER BY history.revision_number DESC
        )
        FROM (
          SELECT
            revisions.revision_number,
            revisions.unit,
            revisions.measurements,
            revisions.created_at
          FROM customer_measurement_revisions AS revisions
          WHERE revisions.profile_id = profiles.id
            AND (
              ${historyBefore}::integer IS NULL
              OR revisions.revision_number < ${historyBefore}::integer
            )
          ORDER BY revisions.revision_number DESC
          LIMIT 25
        ) AS history
      ), '[]'::jsonb) AS history,
      EXISTS (
        SELECT 1
        FROM customer_measurement_revisions AS older
        WHERE older.profile_id = profiles.id
          AND (
            ${historyBefore}::integer IS NULL
            OR older.revision_number < ${historyBefore}::integer
          )
        ORDER BY older.revision_number DESC
        LIMIT 1
        OFFSET 25
      ) AS "hasMoreHistory",
      COALESCE((
        SELECT jsonb_agg(
          jsonb_build_object(
            'businessId', businesses.id::text,
            'businessName', businesses.name
          )
          ORDER BY businesses.name
        )
        FROM customer_measurement_grants AS grants
        INNER JOIN customer_account_links AS links
          ON links.id = grants.account_link_id
          AND links.unlinked_at IS NULL
        INNER JOIN businesses ON businesses.id = grants.business_id
        WHERE grants.profile_id = profiles.id
          AND grants.revoked_at IS NULL
      ), '[]'::jsonb) AS "sharedBusinesses"
    FROM customer_measurement_profiles AS profiles
    INNER JOIN customer_measurement_revisions AS current_revision
      ON current_revision.profile_id = profiles.id
      AND current_revision.revision_number = profiles.current_revision
    WHERE profiles.user_id = ${userId}
      AND profiles.id = ${profileId}::uuid
    LIMIT 1
  `;
  return rows[0] ?? null;
}
