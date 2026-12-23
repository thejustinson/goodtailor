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

Apply both migrations in order to each new Neon branch before using the business or
customer routes:

- [`db/migrations/0001_businesses_and_customers.sql`](./db/migrations/0001_businesses_and_customers.sql)
- [`db/migrations/0002_customer_archiving_and_audit.sql`](./db/migrations/0002_customer_archiving_and_audit.sql)
