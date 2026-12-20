# AGENTS.md

## Project: goodtailors

You are working on **goodtailors**, a mobile-first business management application for independent tailors, tailoring shops, and fashion houses. It helps them manage customers, measurements, orders, production, inventory, payments, and business operations.

Build a reliable product for real tailoring businesses. Prioritise correctness, speed of everyday use, offline resilience, and clear workflows over visual novelty or unnecessary abstraction.

---

## 1. Product principles

1. **One product, multiple business types.** Support independent tailors, tailoring shops, and fashion houses from the same platform. Business type may shape onboarding, defaults, and interface complexity; it must not be used as a substitute for permissions.
2. **The business is the tenant.** All business data belongs to a business. A user may belong to more than one business and switch between them.
3. **Offline is a core requirement.** Design data access and mutations around local persistence and synchronisation from the beginning. Do not build server-only CRUD and bolt offline support on later.
4. **Protect business records.** Never silently discard, duplicate, or overwrite orders, payments, expenses, inventory movements, or measurements.
5. **Fast in the workshop.** Common tasks must be quick on a phone, usable with one hand where practical, and tolerant of intermittent connectivity.
6. **Keep the scope focused.** The initial product is an operating system for tailoring businesses, not a marketplace, social network, or public storefront.

## 2. Users and business configurations

Support these business configurations:

- **Independent tailor:** one person managing customers, measurements, orders, and payments.
- **Tailoring shop:** an owner or manager coordinating multiple tailors and staff.
- **Fashion house / fashion brand:** a more structured operation with teams, production stages, inventory, and reporting.

Do not create separate applications or incompatible data models for these configurations. Use business settings, onboarding choices, roles, and permissions to adapt the experience.

A user can belong to multiple businesses. Every business-owned record must be scoped to its `businessId`.

## 3. Core modules

The main product modules are:

1. Dashboard
2. Customers
3. Measurements
4. Orders and production
5. Inventory
6. Finance and expenses
7. Invoices and payments
8. Team, roles, and permissions
9. Reports
10. Notifications
11. Settings

Do not introduce public business profiles, storefronts, marketplaces, or unrelated modules unless the product owner explicitly requests them.

## 4. Technical conventions

- Use **TypeScript** for application code. Avoid introducing plain JavaScript files unless required by tooling or configuration.
- Use the existing framework, package manager, folder structure, and conventions in the repository. Inspect before changing them.
- The intended application direction is **Next.js App Router**, React, TypeScript, Tailwind CSS, and PWA support. Do not replace an existing working stack without explicit approval.
- Prefer small, composable components and domain-focused modules over giant components or generic abstractions created prematurely.
- Keep business logic out of presentation components. Put domain rules in testable functions or service modules.
- Validate untrusted input at application boundaries and enforce authorisation on the server. Client-side checks are for UX, not security.
- Use accessible semantic HTML and controls. Do not use clickable `div` elements where a button or link is appropriate.
- Use the repository's existing icon library. If none exists, use Lucide icons consistently rather than mixing icon styles.
- Do not add dependencies for functionality that can be handled cleanly by the existing stack.
- Do not invent backend services, environment variables, API routes, or package scripts. Inspect the project and document assumptions when something is not present.

## 5. Offline-first architecture

Offline support is a foundational architectural requirement.

### Local data

- Use IndexedDB for durable client-side application data. Dexie is an acceptable abstraction if it fits the existing project.
- The interface should read from the local data layer rather than depending on a network request for every screen render.
- Cache the application shell and essential static assets so the installed PWA can open offline.
- Make offline state visible without blocking ordinary local work.

### Mutations and synchronisation

- Record local mutations in a durable operation queue.
- Give each queued operation a stable unique ID so retries are idempotent.
- Track local/server revisions or equivalent metadata to identify changes and conflicts.
- Sync when connectivity returns, on app start/focus, and through a clear manual retry action. Treat Background Sync as an enhancement, not the only sync mechanism.
- Show useful sync states: Online, Offline, Changes pending, Syncing, and Sync error.
- Never tell the user a change is safely synced until the server confirms it.
- Make retries safe. A repeated sync request must not create duplicate customers, orders, payments, receipts, expenses, or stock movements.
- Define conflict behaviour per entity. Do not silently use last-write-wins for financial records or other important business history.
- If a conflict cannot be resolved safely, preserve both versions or the pending operation and present a clear resolution path.

### Data integrity

- Store money as integer minor units or an exact decimal representation. Never use floating-point arithmetic for financial values.
- Treat payments and inventory movements as append-only records in principle. Correct mistakes through reversal, void, or adjustment records rather than silently rewriting history.
- Use transactions for operations that must succeed or fail together, such as recording a payment and updating the invoice balance.
- Preserve historical snapshots where later edits must not rewrite the past. In particular, an order must retain the measurement snapshot used when it was created or confirmed.

## 6. Domain rules

### Businesses and access

- Every business-owned entity must include a business scope identifier.
- Verify business membership and permission on every server-side read and write.
- Never trust a `businessId`, role, or permission supplied by the client without checking it against the authenticated user's membership.
- A user's role in one business must not grant access to another business.

### Customers

A customer record may include:

- Name and contact details
- Address
- Preferences and notes
- Measurement profiles and measurement history
- Orders and payment history
- Relevant activity history

Avoid duplicating customer details across orders when a reference and appropriate historical snapshot will do. Preserve enough order-time information to keep old records understandable if a customer profile changes.

### Measurements

- Support multiple measurement profiles per customer, suitable for different garment types such as shirts, trousers, dresses, suits, traditional wear, and custom garments.
- Support centimetres and inches with explicit unit handling.
- Preserve measurement history and allow comparison with previous records.
- Orders must retain the measurement snapshot used for that order. Updating a customer's current measurements must not alter existing orders.
- Make measurement entry quick, clear, and practical on mobile.

### Orders and production

- One order can contain multiple garment items.
- An order should connect the customer, garment specifications, measurement snapshot, materials, pricing, payment records, production progress, and delivery information.
- Suggested default order statuses:
  - Draft
  - Pending Confirmation
  - Confirmed
  - In Production
  - Ready for Fitting
  - Ready for Collection
  - Delivered
  - Cancelled
- Production stages should be configurable where appropriate.
- Keep order status, production-stage progress, and payment status as distinct concepts. Do not overload one field to represent all three.
- Record relevant status changes and activity history.
- Do not mark an order delivered merely because it is paid, or paid merely because it is delivered.

### Inventory

- Support fabrics, threads, buttons, zippers, linings, accessories, packaging, and custom categories.
- Track stock quantities and units, purchases, adjustments, damage/waste, reservations, and confirmed consumption.
- Do not deduct stock simply because an order is created. Deduct or record consumption when material usage is confirmed according to the business workflow.
- Make low-stock thresholds configurable.
- Keep stock movements traceable. Do not change an item's quantity without recording the corresponding movement or adjustment.
- Use a consistent costing method. Weighted average cost is a reasonable initial default, but do not mix costing methods without an explicit design decision.

### Finance, invoices, and payments

- Distinguish revenue, expenses, customer payments, receivables, and inventory purchases.
- Avoid double-counting inventory purchases and material consumption in financial reporting.
- Support deposits, partial payments, full payments, outstanding balances, and receipts.
- Invoices should support draft, issued, partially paid, paid, overdue, and void states as appropriate.
- Generate printable/shareable invoices and receipts. Use native sharing or a reliable share link where supported; do not promise WhatsApp integration unless it is actually implemented.
- Keep payment records auditable. Correct mistakes with reversals or voids, not silent deletion.
- Derive balances from valid financial records or maintain them transactionally with reconciliation safeguards. Do not allow independently edited totals to drift from their underlying transactions.

### Team and permissions

Possible role presets include Owner, Administrator, Manager, Tailor/Staff, and Accountant. Support custom roles only where the permission model can enforce them reliably.

- Define permissions by action and resource, not only by broad UI role labels.
- Enforce permissions on the server for every protected operation.
- Hide or disable unavailable actions in the UI, but never treat that as the security boundary.
- Make role changes and membership changes auditable.

## 7. Design system

The product name is written **goodtailors** in lowercase.

### Brand and themes

- Primary brand yellow: `#FFCE5F`
- Primary brand green: `#8CC076`
- Default dark background: `#171717`
- Light theme background: `#FFFFFF`
- Default theme: dark
- Support dark, light, and system theme preferences. Persist the user's explicit choice.

Use the brand colours consistently. In light theme, use darker accessible action variants where needed rather than placing low-contrast light brand colours directly on white:

- Light primary action: `#E9AE32`
- Light secondary action: `#659D51`

### Typography

Use Google Fonts:

- **Fjalla One** for display headings, page titles, and selected prominent numeric values. Use regular weight; do not use it for long paragraphs or dense data.
- **Host Grotesk** for body copy, navigation, forms, labels, tables, and most UI text.

Use `next/font/google` if the repository uses Next.js and the font setup is compatible with the installed Next.js version. Avoid loading duplicate font files or adding a second font-loading mechanism.

### Dark theme tokens

```css
:root {
  color-scheme: dark;
  --brand-yellow: #FFCE5F;
  --brand-green: #8CC076;
  --background: #171717;
  --foreground: #F5F5F0;
  --surface: #202020;
  --surface-secondary: #292929;
  --surface-tertiary: #323232;
  --foreground-secondary: #A8A8A8;
  --foreground-muted: #858585;
  --border: #3A3A3A;
  --primary: #FFCE5F;
  --primary-foreground: #171717;
  --secondary: #8CC076;
  --secondary-foreground: #171717;
  --success: #8CC076;
  --warning: #FFCE5F;
  --error: #EF7777;
  --information: #7DB9E8;
}
```

### Light theme tokens

```css
[data-theme="light"] {
  color-scheme: light;
  --background: #FFFFFF;
  --foreground: #1D2321;
  --surface: #F8F9F6;
  --surface-secondary: #F0F3ED;
  --surface-tertiary: #E7ECE5;
  --foreground-secondary: #59635C;
  --foreground-muted: #818B83;
  --border: #E1E7E0;
  --primary: #E9AE32;
  --primary-foreground: #1D2321;
  --secondary: #659D51;
  --secondary-foreground: #FFFFFF;
  --success: #659D51;
  --warning: #A97516;
  --error: #C94040;
  --information: #327CB8;
}
```

Use semantic tokens in components. Do not scatter raw hex values throughout the UI when a token exists.

### Visual direction

- Warm, practical, modern, quietly playful, and professional without feeling like generic enterprise software.
- Mobile-first and PWA-first.
- Prefer clear hierarchy, useful whitespace, subtle borders, and restrained surfaces.
- Avoid heavy shadows, excessive gradients, glassmorphism, and decorative UI that competes with business information.
- Use a 4px spacing rhythm: 4, 8, 12, 16, 20, 24, 32, 40, 48, 64px.
- Suggested radii: 6px small elements, 10px inputs/buttons, 14px cards, 18px dialogs, 20px large sheets/containers.
- Touch targets should generally be at least 44px.

### Responsive navigation

- Desktop: persistent sidebar around 240px, with business switcher, primary navigation, account controls, and theme control.
- Tablet: collapsible sidebar or compact icon rail.
- Mobile: compact top navigation and bottom navigation for the most-used destinations: Home, Customers, Orders, Inventory, and More. Put secondary modules under More.
- Respect device safe areas and avoid layouts that are unusable when the mobile keyboard is open.

### Component behaviour

Use consistent variants for buttons, inputs, cards, tables, badges, dialogs, bottom sheets, and toasts. Components must have clear loading, empty, error, disabled, and success states.

- Forms should provide inline validation and preserve entered values when recoverable errors occur.
- Destructive actions should be explicit and appropriately confirmed.
- Tables must adapt to narrow screens; do not force desktop-width tables onto phones without a usable alternative.
- Status badges must communicate meaning with text, not colour alone.
- Use restrained motion, generally 120–350ms, and respect `prefers-reduced-motion`.

## 8. PWA requirements

- The app must be installable and support standalone display.
- Provide a web app manifest with appropriate name, short name, icons, theme colour, and display mode.
- Cache the application shell and essential static resources.
- Make offline availability and pending changes visible.
- Ensure forms and navigation remain usable on mobile devices.
- Handle service-worker updates deliberately and avoid unexpectedly interrupting an in-progress workflow.
- Test cold launch, offline launch, reconnection, queued writes, and sync failure/retry.

## 9. Security and privacy

- Treat customer contact information, measurements, order details, and financial records as private business data.
- Do not expose one business's records to another business.
- Do not put secrets in client-side code or commit `.env` files containing credentials.
- Validate and authorise server actions/API requests independently of client state.
- Use secure authentication and session handling consistent with the chosen backend.
- Avoid logging sensitive customer or financial data.
- Do not add analytics or third-party tracking that captures sensitive business data without an explicit product decision.

## 10. Accessibility and quality

Aim for WCAG 2.2 AA.

- Use semantic landmarks, headings, labels, and form controls.
- Ensure keyboard navigation and visible focus states.
- Provide accessible names for icon-only controls.
- Maintain adequate text and control contrast in both themes.
- Do not rely on colour alone to convey status or errors.
- Support reduced motion.
- Test important flows at mobile widths and with keyboard navigation.

## 11. Engineering workflow for agents

Before implementing a task:

1. Inspect the repository, current implementation, package scripts, and relevant documentation.
2. Identify the existing patterns and reuse them where sound.
3. Understand the affected domain entities and business rules before changing data structures.
4. Check whether the change affects offline persistence, sync, permissions, historical snapshots, or financial/inventory integrity.
5. If requirements are ambiguous and the ambiguity could cause data loss, security issues, or a major product decision, ask before proceeding. Otherwise make the smallest reasonable assumption and state it in the completion summary.

While implementing:

- Make the smallest coherent change that fully solves the task.
- Keep components focused and avoid unnecessary rewrites.
- Do not create mock functionality that looks operational but does not persist or perform the advertised action. Clearly label prototypes and placeholders.
- Do not fabricate data in production flows. Seed/demo data must be clearly separated from real business data.
- Keep loading, empty, error, offline, and permission-denied states in scope.
- Add or update tests for domain logic and important workflows.
- Update documentation when architecture, setup, environment variables, or behaviour changes.
- Never remove existing user data or migrations to make a test pass.

Before completing:

1. Run the relevant lint, type-check, test, and build commands available in the repository.
2. Fix issues introduced by the change.
3. Review the diff for accidental scope creep, secrets, debug output, inaccessible controls, and unsafe data handling.
4. Report what changed, important assumptions, checks run, and anything that remains incomplete.

If a command cannot be run because the required service, environment variable, or dependency is unavailable, say so clearly. Do not claim it passed.

## 12. Testing priorities

Prioritise tests for:

- Business tenant isolation and membership permissions
- Multiple business memberships and business switching
- Customer and measurement history
- Order garment items and measurement snapshots
- Order status versus production progress versus payment state
- Payment idempotency and partial-payment calculations
- Invoice balance and receipt correctness
- Inventory movement, consumption, and stock adjustments
- Offline mutations, retry, duplicate prevention, and conflict handling
- Theme persistence and responsive navigation

Use unit tests for domain calculations and rules, integration tests for persistence/API boundaries, and end-to-end tests for the most important customer journeys where the repository supports them.

## 13. Definition of done

A task is complete only when:

- The requested behaviour works in the relevant user flow.
- The implementation follows the existing project conventions and this document.
- Loading, empty, error, permission, and offline states are handled where relevant.
- Data is scoped to the correct business and validated at the correct trust boundary.
- Important domain invariants are preserved.
- Relevant tests, linting, type checks, and builds pass, or failures are explicitly reported.
- The final summary accurately distinguishes completed work from assumptions and follow-up work.

---

## 14. Things not to do

- Do not treat goodtailors as a generic CRM; tailoring-specific measurements, garments, production, and material workflows are central.
- Do not build separate codebases or incompatible schemas for independent tailors, shops, and fashion houses.
- Do not make online connectivity a prerequisite for ordinary day-to-day work.
- Do not silently overwrite measurement history, financial records, stock movements, or order history.
- Do not use floating-point values for money.
- Do not deduct inventory at order creation unless the business explicitly confirms consumption/reservation under a defined workflow.
- Do not trust client-side tenant IDs or permissions.
- Do not add public storefronts, marketplace features, or unrelated product ideas without approval.
- Do not substitute decorative polish for functional completeness.








<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

<!-- BEGIN:nextjs-agent-feedback -->

## Report Next.js feedback

The project owner enabled `experimental.agentFeedback`, authorizing this feedback pass. When enabled, `next dev` writes this block and restores it if removed. Commit `AGENTS.md` with your work to keep the tree clean.

During the current user request, retain anonymized facts as feedback candidates for meaningful or recurring Next.js issues:

- Crashes, hangs, OOMs, or unexpected slowness
- Incorrect behavior, output, errors, or diagnostics
- Missing, unclear, or conflicting documentation
- Unexpected CLI, codemod, Skill, or upgrade behavior and non-obvious workarounds

Continue the current user request without reporting immediately. Routine debugging is not feedback. Verify changes before retaining them as feedback candidates. Never retain code, logs, paths, URLs, secrets, personal information, or project-specific data.

Retain qualifying friction even if it is later fixed or worked around; record the final outcome during the reporting pass.

Before the final response, run one reporting pass. If candidates remain, run `npx --no-install next internal agent-feedback-instructions` once from the directory whose `package.json` declares `next` without piping or truncating its output. Follow its output or error guidance. If a network sandbox blocks it, retry with network access; if it still returns no output, continue normally.

<!-- END:nextjs-agent-feedback -->
