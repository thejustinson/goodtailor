ALTER TABLE customer_account_links
  ADD CONSTRAINT customer_account_links_measurement_scope_unique
  UNIQUE (id, business_id, customer_id, user_id);

CREATE TABLE customer_measurement_profiles (
  id uuid PRIMARY KEY,
  user_id text NOT NULL,
  client_operation_id uuid NOT NULL UNIQUE,
  creation_request_hash text NOT NULL CHECK (creation_request_hash ~ '^[0-9a-f]{64}$'),
  name text NOT NULL CHECK (length(btrim(name)) BETWEEN 1 AND 120),
  garment_type text NOT NULL CHECK (
    garment_type IN ('shirt', 'trousers', 'dress', 'suit', 'traditional', 'custom')
  ),
  current_revision integer NOT NULL CHECK (current_revision > 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (id, user_id)
);

CREATE INDEX customer_measurement_profiles_user_updated_idx
  ON customer_measurement_profiles (user_id, updated_at DESC, id);

CREATE TABLE customer_measurement_revisions (
  profile_id uuid NOT NULL,
  revision_number integer NOT NULL CHECK (revision_number > 0),
  unit text NOT NULL CHECK (unit IN ('cm', 'in')),
  measurements jsonb NOT NULL CHECK (
    jsonb_typeof(measurements) = 'array'
    AND jsonb_array_length(measurements) BETWEEN 1 AND 40
  ),
  created_by_user_id text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (profile_id, created_by_user_id)
    REFERENCES customer_measurement_profiles (id, user_id)
    ON DELETE RESTRICT,
  PRIMARY KEY (profile_id, revision_number)
);

ALTER TABLE customer_measurement_profiles
  ADD CONSTRAINT customer_measurement_profiles_current_revision_fk
  FOREIGN KEY (id, current_revision)
  REFERENCES customer_measurement_revisions (profile_id, revision_number)
  DEFERRABLE INITIALLY DEFERRED;

CREATE TABLE customer_measurement_grants (
  id uuid PRIMARY KEY,
  profile_id uuid NOT NULL,
  user_id text NOT NULL,
  business_id uuid NOT NULL,
  customer_id uuid NOT NULL,
  account_link_id uuid NOT NULL,
  granted_by_user_id text NOT NULL,
  granted_at timestamptz NOT NULL DEFAULT now(),
  revoked_at timestamptz,
  revoked_by_user_id text,
  FOREIGN KEY (profile_id, user_id)
    REFERENCES customer_measurement_profiles (id, user_id)
    ON DELETE RESTRICT,
  FOREIGN KEY (account_link_id, business_id, customer_id, user_id)
    REFERENCES customer_account_links (id, business_id, customer_id, user_id)
    ON DELETE RESTRICT,
  CHECK (granted_by_user_id = user_id),
  CHECK (
    (revoked_at IS NULL AND revoked_by_user_id IS NULL)
    OR (revoked_at IS NOT NULL AND revoked_by_user_id = user_id)
  ),
  CHECK (revoked_at IS NULL OR revoked_at >= granted_at)
);

CREATE UNIQUE INDEX customer_measurement_grants_active_profile_link_idx
  ON customer_measurement_grants (profile_id, account_link_id)
  WHERE revoked_at IS NULL;

CREATE INDEX customer_measurement_grants_business_customer_idx
  ON customer_measurement_grants (business_id, customer_id, profile_id)
  WHERE revoked_at IS NULL;

INSERT INTO schema_migrations (id)
VALUES ('0004_customer_measurements_and_grants');
