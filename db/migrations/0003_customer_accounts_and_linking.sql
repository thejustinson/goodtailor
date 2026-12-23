CREATE TABLE user_profiles (
  user_id text PRIMARY KEY,
  display_name text NOT NULL CHECK (length(btrim(display_name)) BETWEEN 1 AND 160),
  phone text CHECK (phone IS NULL OR length(phone) <= 80),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE customer_link_invitations (
  id uuid PRIMARY KEY,
  business_id uuid NOT NULL,
  customer_id uuid NOT NULL,
  token_hash text NOT NULL UNIQUE CHECK (token_hash ~ '^[0-9a-f]{64}$'),
  created_by_user_id text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  revoked_at timestamptz,
  FOREIGN KEY (business_id, customer_id)
    REFERENCES customers (business_id, id)
    ON DELETE RESTRICT,
  CHECK (expires_at > created_at),
  CHECK (revoked_at IS NULL OR revoked_at >= created_at)
);

CREATE INDEX customer_link_invitations_business_customer_idx
  ON customer_link_invitations (business_id, customer_id, created_at DESC);

CREATE TABLE customer_account_links (
  id uuid PRIMARY KEY,
  business_id uuid NOT NULL,
  customer_id uuid NOT NULL,
  user_id text NOT NULL,
  invitation_id uuid NOT NULL UNIQUE
    REFERENCES customer_link_invitations (id)
    ON DELETE RESTRICT,
  linked_at timestamptz NOT NULL DEFAULT now(),
  unlinked_at timestamptz,
  unlinked_by_user_id text,
  FOREIGN KEY (business_id, customer_id)
    REFERENCES customers (business_id, id)
    ON DELETE RESTRICT,
  CHECK (
    (unlinked_at IS NULL AND unlinked_by_user_id IS NULL)
    OR (unlinked_at IS NOT NULL AND unlinked_by_user_id IS NOT NULL)
  ),
  CHECK (unlinked_at IS NULL OR unlinked_at >= linked_at)
);

CREATE UNIQUE INDEX customer_account_links_active_customer_idx
  ON customer_account_links (business_id, customer_id)
  WHERE unlinked_at IS NULL;

CREATE UNIQUE INDEX customer_account_links_active_user_idx
  ON customer_account_links (business_id, user_id)
  WHERE unlinked_at IS NULL;

INSERT INTO schema_migrations (id)
VALUES ('0003_customer_accounts_and_linking');
