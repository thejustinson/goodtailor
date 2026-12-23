ALTER TABLE businesses
  ADD COLUMN description text CHECK (description IS NULL OR length(description) <= 500),
  ADD COLUMN contact_phone text CHECK (contact_phone IS NULL OR length(contact_phone) <= 80),
  ADD COLUMN contact_email text CHECK (contact_email IS NULL OR length(contact_email) <= 254),
  ADD COLUMN address text CHECK (address IS NULL OR length(address) <= 300),
  ADD COLUMN updated_at timestamptz NOT NULL DEFAULT now();

ALTER TABLE business_memberships
  ADD COLUMN status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'removed')),
  ADD COLUMN updated_at timestamptz NOT NULL DEFAULT now(),
  ADD COLUMN removed_at timestamptz,
  ADD COLUMN removed_by_user_id text,
  ADD CONSTRAINT business_memberships_removal_consistency CHECK (
    (status = 'active' AND removed_at IS NULL AND removed_by_user_id IS NULL)
    OR (status = 'removed' AND removed_at IS NOT NULL AND removed_by_user_id IS NOT NULL)
  );

CREATE INDEX business_memberships_active_user_idx
  ON business_memberships (user_id, created_at)
  WHERE status = 'active';

CREATE TABLE business_invitations (
  id uuid PRIMARY KEY,
  business_id uuid NOT NULL REFERENCES businesses (id) ON DELETE CASCADE,
  role text NOT NULL CHECK (
    role IN ('administrator', 'manager', 'tailor_staff', 'accountant')
  ),
  label text CHECK (label IS NULL OR length(btrim(label)) BETWEEN 1 AND 120),
  token_hash text NOT NULL UNIQUE CHECK (token_hash ~ '^[0-9a-f]{64}$'),
  created_by_user_id text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  revoked_at timestamptz,
  revoked_by_user_id text,
  accepted_at timestamptz,
  accepted_by_user_id text,
  CHECK (expires_at > created_at),
  CHECK (
    (revoked_at IS NULL AND revoked_by_user_id IS NULL)
    OR (revoked_at IS NOT NULL AND revoked_by_user_id IS NOT NULL AND revoked_at >= created_at)
  ),
  CHECK (
    (accepted_at IS NULL AND accepted_by_user_id IS NULL)
    OR (accepted_at IS NOT NULL AND accepted_by_user_id IS NOT NULL AND accepted_at >= created_at)
  ),
  CHECK (revoked_at IS NULL OR accepted_at IS NULL)
);

CREATE INDEX business_invitations_business_created_idx
  ON business_invitations (business_id, created_at DESC);

CREATE TABLE business_events (
  id uuid PRIMARY KEY,
  business_id uuid NOT NULL REFERENCES businesses (id) ON DELETE CASCADE,
  actor_user_id text NOT NULL,
  event_type text NOT NULL CHECK (
    event_type IN (
      'business_updated',
      'invitation_created',
      'invitation_revoked',
      'invitation_accepted',
      'member_role_changed',
      'member_removed',
      'member_restored'
    )
  ),
  target_user_id text,
  target_invitation_id uuid REFERENCES business_invitations (id) ON DELETE SET NULL,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX business_events_business_created_idx
  ON business_events (business_id, created_at DESC, id DESC);

INSERT INTO schema_migrations (id)
VALUES ('0005_business_invitations_and_settings');
