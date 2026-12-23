CREATE TABLE businesses (
  id uuid PRIMARY KEY,
  name text NOT NULL CHECK (length(btrim(name)) BETWEEN 2 AND 100),
  business_type text NOT NULL CHECK (
    business_type IN ('independent_tailor', 'tailoring_shop', 'fashion_house')
  ),
  created_by_user_id text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE business_memberships (
  business_id uuid NOT NULL REFERENCES businesses (id) ON DELETE CASCADE,
  user_id text NOT NULL,
  role text NOT NULL CHECK (
    role IN ('owner', 'administrator', 'manager', 'tailor_staff', 'accountant')
  ),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (business_id, user_id)
);

CREATE INDEX business_memberships_user_id_idx
  ON business_memberships (user_id, created_at);

CREATE TABLE customers (
  id uuid PRIMARY KEY,
  business_id uuid NOT NULL REFERENCES businesses (id) ON DELETE CASCADE,
  name text NOT NULL CHECK (length(btrim(name)) BETWEEN 1 AND 160),
  phone text,
  email text,
  address text,
  preferences text,
  notes text,
  client_operation_id uuid NOT NULL UNIQUE,
  created_by_user_id text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  revision integer NOT NULL DEFAULT 1 CHECK (revision > 0),
  UNIQUE (business_id, id)
);

CREATE INDEX customers_business_created_idx
  ON customers (business_id, created_at DESC, id DESC);

CREATE INDEX customers_business_name_idx
  ON customers (business_id, lower(name));

CREATE TABLE schema_migrations (
  id text PRIMARY KEY,
  applied_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO schema_migrations (id)
VALUES ('0001_businesses_and_customers');
