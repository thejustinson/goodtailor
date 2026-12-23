ALTER TABLE customers
  ADD COLUMN archived_at timestamptz;

CREATE TABLE customer_events (
  operation_id uuid PRIMARY KEY,
  business_id uuid NOT NULL,
  customer_id uuid NOT NULL,
  actor_user_id text NOT NULL,
  event_type text NOT NULL CHECK (
    event_type IN ('created', 'updated', 'archived', 'unarchived')
  ),
  request_hash text CHECK (
    request_hash IS NULL OR request_hash ~ '^[0-9a-f]{64}$'
  ),
  from_revision integer,
  to_revision integer NOT NULL CHECK (to_revision > 0),
  changed_fields text[] NOT NULL DEFAULT ARRAY[]::text[],
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (business_id, customer_id)
    REFERENCES customers (business_id, id)
    ON DELETE RESTRICT,
  CHECK (
    (from_revision IS NULL AND event_type = 'created')
    OR (
      from_revision IS NOT NULL
      AND from_revision > 0
      AND to_revision = from_revision + 1
    )
  )
);

CREATE INDEX customer_events_business_customer_created_idx
  ON customer_events (business_id, customer_id, created_at DESC);

INSERT INTO customer_events (
  operation_id,
  business_id,
  customer_id,
  actor_user_id,
  event_type,
  from_revision,
  to_revision,
  changed_fields,
  created_at
)
SELECT
  client_operation_id,
  business_id,
  id,
  created_by_user_id,
  'created',
  NULL,
  revision,
  ARRAY['name', 'phone', 'email', 'address', 'preferences', 'notes'],
  created_at
FROM customers
ON CONFLICT (operation_id) DO NOTHING;

INSERT INTO schema_migrations (id)
VALUES ('0002_customer_archiving_and_audit');
