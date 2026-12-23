# goodtailor

A mobile-first business management application for independent tailors, tailoring shops,
and fashion houses.

## Getting started

Install dependencies and start the local development server:

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Authentication

The dashboard requires a Neon Auth session. Configure a Neon branch with Managed Auth
enabled, then add `NEON_AUTH_BASE_URL` and a private `NEON_AUTH_COOKIE_SECRET` (at
least 32 characters) to `.env.local`. Keep the secret out of source control.

Google sign-in is provided by Neon Auth. Neon’s shared Google OAuth credentials are for
development and pre-production testing only; configure your own Google OAuth
credentials in Neon Auth before opening the app to end users.

## Customers

After signing in, create or select a business before opening the Customers page. Customer
records are scoped to that business and are cached in IndexedDB. New customers are saved
locally first with a stable operation ID, then synced to Neon when the app is online.
Sync retries on app start, reconnection, and window focus; the Customers page also offers
a manual retry and shows pending/error status.

Previously loaded customers and queued additions remain available while the Customers
page is open offline. The first signed-in visit and a cold offline launch still require
connectivity; offline routing for a new app launch is not yet available.

Customer profiles support editing, archiving, restoration, and an audit history.
These changes are saved locally first and queued with stable operation IDs. Revision
checks detect edits made on another device; conflicting changes are preserved until a
team member explicitly reapplies the local change or chooses the server version.

Apply all migrations in order to each new Neon branch before using the business or
customer routes:

- [`db/migrations/0001_businesses_and_customers.sql`](./db/migrations/0001_businesses_and_customers.sql)
- [`db/migrations/0002_customer_archiving_and_audit.sql`](./db/migrations/0002_customer_archiving_and_audit.sql)
- [`db/migrations/0003_customer_accounts_and_linking.sql`](./db/migrations/0003_customer_accounts_and_linking.sql)
- [`db/migrations/0004_customer_measurements_and_grants.sql`](./db/migrations/0004_customer_measurements_and_grants.sql)
- [`db/migrations/0005_business_invitations_and_settings.sql`](./db/migrations/0005_business_invitations_and_settings.sql)

## Business settings and team

Owners and administrators can update the business profile and manage staff from `/settings`.
Staff join via one-time invitation links (`/staff-invite?token=...`) valid for seven days,
using their existing Goodtailor Google identity without creating duplicate accounts.
Roles and permissions are centralised in [`lib/permissions.ts`](./lib/permissions.ts):
owners can invite and manage administrators, managers, tailor staff, and accountants;
administrators can invite and manage managers, tailor staff, and accountants; managers
can view the team list and audit history. Removed memberships lose access immediately
while preserving audit records. Business settings, team management, and staff invitations
currently require connectivity and are online-only.

## Customer accounts

Customers can sign in with Google using the same Goodtailor identity as a business user.
Their account profile and connected business customer records are available at `/account`.
Business users with the customer-link permission can issue a one-time invitation link;
the customer must sign in and explicitly accept it. Invitations expire after seven days,
and issuing a replacement invalidates earlier pending links. Customers can disconnect a
business without deleting its customer record.

Account holders can create multiple personal measurement profiles for garment types,
edit them with immutable revision history, and choose a unit per revision (centimetres or
inches). Linking a business record does not grant measurement access: the customer must
explicitly share each profile with a linked business. Only authorised business roles can
read the current revision; revoking a grant or disconnecting the business blocks future
access. Orders, measurement snapshots on orders, business-maintained measurements and
other customer-facing capabilities remain separate work.
Account profile changes and account linking currently require connectivity and are not
queued for offline sync.
Measurement profiles and sharing are also online-only and are not cached or queued offline.
