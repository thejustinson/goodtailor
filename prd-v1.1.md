# goodtailor — Product Requirements Document

**Status:** Development baseline  
**Date:** 23 December 2026  
**Product:** goodtailor 
**Category:** Vertical SaaS / Business Management Software  
**Platform:** Web Application + Installable Progressive Web App (PWA)  
**Framework:** Next.js + TypeScript  
**Document Status:** Initial Product Specification  
**Version:** 1.0

## 1. Overview

goodtailor is a complete operating system for tailoring businesses, with customer-facing commerce built into it. It helps independent tailors, tailoring shops, fashion houses and fashion brands manage customers, measurements, designs, orders, production, inventory, payments and fulfilment. Each business can publish its own branded public storefront. Customers can manage personal measurements, grant and revoke measurement access, shop storefronts and track orders across businesses.

The business application, customer application and public storefronts are distinct experiences over **one shared platform, domain model and source of truth**. They must not become disconnected applications with duplicated records.

### Vision
Become the trusted operating system through which tailoring businesses run their operations and serve their customers.

### Guiding principle
**A complete operating system for tailoring businesses, with customer-facing commerce built into it.**

## 2. Users and identity

### User types
- Independent tailor.
- Tailoring shop with owners, managers, tailors, apprentices and support staff.
- Fashion house or fashion brand.
- Customer.
- Platform administrator.

### Identity requirements
- A person has one Goodtailor user identity.
- A user may be a customer and a business owner or staff member simultaneously.
- A user may belong to multiple businesses.
- A customer may interact with multiple businesses using one account.
- A business customer record may exist without a Goodtailor account.
- Linking a customer record to a platform account requires verified identity or explicit customer consent. Never silently merge records based only on a matching name or contact detail.
- Business type may shape onboarding and defaults, but all business types use the same core platform and data model.

## 3. Scope and priority

- **P0 — Foundation:** Required for a secure, coherent first usable platform.
- **P1 — Core:** Required for complete business and commerce workflows.
- **P2 — Expansion:** Delivered after core workflows are stable.

## 4. Authentication and user management (P0)

- Registration, login, logout, password reset and account recovery.
- User profiles and account settings.
- Customer, owner and staff capabilities.
- Staff invitations and invitation acceptance.
- Multiple business memberships.
- Role-based access control.
- Business switching for users with multiple memberships.

**Acceptance:** Existing users can accept business invitations without creating duplicate identities. Every business action is authorised against active membership and permission.

## 5. Business management and setup (P0)

- Business registration and onboarding.
- Business name, description, contact details and public profile.
- Logo, brand assets and images.
- Business type, categories and specialisations.
- Business-specific settings and configurations.
- Staff, roles and permissions.
- Storefront visibility and publishing controls.
- Business status and verification state.

**Acceptance:** An owner can create and configure a business without publishing a storefront. Business data is isolated by tenant.

## 6. Customer management / CRM (P0)

- Create, view, edit and archive customer records.
- Customer profiles and contact information.
- Search, filtering and sorting.
- Notes and preferences.
- Order, payment and activity history.
- Link a business customer record to a Goodtailor customer account.
- Retain standalone customer records for people without platform accounts.

Customer fields include name, phone, optional email, addresses where needed, notes, preferences, linked user (optional), status and timestamps.

**Acceptance:** Staff can manage business customer records with appropriate permission. Customers cannot see another customer's records or unrelated businesses' private data.

## 7. Measurement management (P0 architecture, P1 workflows)

- Customer-owned measurement profiles.
- Multiple profiles per customer.
- Create, edit and update measurements.
- Measurement history and versioning.
- Centimetres and inches.
- Custom measurement fields.
- Measurement-sharing permissions.
- Business/designer-specific measurement records.
- Measurement snapshots attached to orders.
- Access review and revocation.

### Ownership and privacy
Customers can own personal measurement profiles and grant a business access to selected profiles or defined data scopes. Businesses may maintain separate measurement records for their customers. A business must not automatically gain access to every customer profile. Staff access requires both an active customer grant and the relevant business permission.

Revocation blocks future access to the shared profile. It must not erase an order snapshot already used for production. Existing orders preserve the exact measurement values used when confirmed or handed to production. Later profile edits must not silently alter historical orders.

**Acceptance:** Customers can grant and revoke access; businesses can only see data within their current permission scope; order snapshots remain stable.

## 8. Design and catalogue management (P1)

- Create, edit, archive and manage designs.
- Design images, descriptions and categories.
- Collections.
- Product pricing and currency.
- Fabric/material specifications.
- Customisation options.
- Ready-to-wear versus made-to-order classification.
- Publish/unpublish and availability controls.

A catalogue item includes business ownership, name, description, images, categories/collections, product type, price or quotation-required state, customisation options, materials, availability and publication state.

**Acceptance:** Only published, available items can be newly ordered from a storefront. Existing orders preserve their agreed item details and price.

## 9. Public storefront (P1)

Every business can publish a public storefront at a unique Goodtailor URL.

- Business branding and public profile.
- Published design catalogue.
- Collections and categories.
- Product/design detail pages.
- Pricing and customisation information.
- Responsive customer shopping experience.
- Custom-order requests.
- Storefront preview, publishing, unpublishing and visibility controls.

Customers can browse without an account. Authentication is requested when needed to save, submit an order, pay, manage personal data or track an order.

Public storefronts must never expose private customer data, measurements, staff information, internal notes, inventory costs or financial records. A business can unpublish its storefront without deleting operational records.

**Acceptance:** A published storefront is accessible by its unique URL. Storefront orders enter the same order system as dashboard-created orders.

## 10. Orders and order management (P1)

- Create orders from the business dashboard.
- Receive orders from public storefronts.
- Associate business and customer.
- Design and garment specifications.
- Measurement association and snapshots.
- Custom-order requests and quotations.
- Agreed pricing, deposits and outstanding balances.
- Deadlines, notes, attachments and order history.
- Cancellation with reason and status history.

One order may contain multiple garments/order items. Do not model an order as a single garment field.

Suggested order statuses:
- Draft
- Awaiting Customer Response
- Awaiting Deposit
- Confirmed
- In Production
- Ready
- Out for Delivery / Ready for Pickup
- Delivered
- Cancelled

Order status, production stage and payment status are separate concepts.

A custom request may begin without a confirmed price. A business can issue a quotation; customer acceptance confirms the relevant terms. Amendments to accepted quotations must be explicit and traceable.

**Acceptance:** Dashboard and storefront orders share the same domain model. Orders preserve agreed prices, design details and measurement snapshots. Status transitions are attributable and timestamped. Retries do not create duplicate orders.

## 11. Production management (P1)

Initial production stages:
1. Pending
2. Cutting
3. Sewing
4. Finishing
5. Ready
6. Delivered

Requirements:
- Assign orders or production tasks to staff.
- Production deadlines and notes.
- Progress tracking and status history.
- Overdue-order identification.
- Workload overview by stage and staff member.

Production stage changes must not imply payment completion or delivery automatically. Customer-facing status visibility must respect business settings and privacy.

## 12. Inventory and materials (P1)

- Material catalogue for fabrics and accessories.
- Stock quantities and units.
- Stock adjustments and movement history.
- Material consumption and order association.
- Low-stock alerts.
- Supplier records.
- Receipts, reservations where supported, consumption, returns, damage and wastage.

Stock changes must be traceable movements, not unexplained quantity edits. Distinguish reserved from consumed stock. Do not deduct materials merely because an order was created. Inventory mutations must be idempotent.

## 13. Payments and financial management (P1 records/manual payments; P2 gateway)

- Paystack or equivalent payment gateway.
- Customer online payments.
- Deposits and full payments.
- Server-side payment verification and transaction references.
- Payment history and outstanding balances.
- Refund tracking.
- Manual payment recording.
- Income and expense management.
- Financial summaries.
- Invoice generation and management.
- Payment receipts.

Payment status must never be based only on a browser redirect or client-side success flag. Verify on the server and validate provider webhooks. Webhook processing must be idempotent. Record manual payment actor, method, amount, timestamp and reference. Refunds are distinct events linked to original payments.

Keep orders, quotations, invoices, payment attempts, verified payments, refunds, expenses, inventory purchases and material consumption distinct. Define reporting to avoid double-counting inventory purchases and later consumption.

Store money as integer minor units or exact decimal values, never binary floating point. Always store currency. Do not silently overwrite completed financial events; use auditable voids, reversals or refunds.

## 14. Delivery and fulfilment (P2)

- Delivery status.
- Pickup and delivery options.
- Delivery addresses and dates.
- Delivery notes.
- Handover/pickup confirmation.
- Completed order records.

Fulfilment history remains available after delivery. Fulfilment status is exposed to customers where appropriate.

## 15. Notifications and communication (P2)

Events:
- Order confirmation.
- Payment confirmation and reminders.
- Production updates.
- Order-ready notifications.
- Delivery notifications.

Channels:
- In-app notification centre.
- Email.
- Push notifications where supported.
- WhatsApp as an optional later channel.

Respect preferences, prevent duplicate notifications on retries, avoid sensitive data in previews and make delivery failures observable and retryable.

## 16. Business dashboard and analytics (P2)

Dashboard metrics:
- Total customers.
- Active, pending, in-production and completed orders.
- Revenue summaries.
- Outstanding payments.
- Recent transactions.
- Inventory overview.
- Production workload.
- Upcoming deadlines.
- Business activity.

Every metric needs a documented definition. Revenue should be based on verified payments or a clearly labelled accounting definition, not merely order value. Balances must reconcile with agreed totals, credits and recorded payments. Respect business permissions.

## 17. Customer dashboard (P2)

- Personal profile and addresses.
- Customer-owned measurement profiles.
- Connected businesses/designers.
- Measurement-sharing permissions.
- Cross-business order history.
- Active orders and status tracking.
- Payment history.
- Saved designs.
- Account settings.

Customers can see their own orders across businesses, but never another customer's records.

## 18. PWA and offline experience (P0 architecture; staged completion)

PWA is foundational, not a final cosmetic enhancement.

- Installable PWA and native-like mobile experience.
- Responsive desktop/mobile interfaces.
- Local data persistence.
- Offline reads for appropriate previously accessed records.
- Supported offline writes.
- Durable operation queue.
- Background sync where available, with fallbacks on launch, focus, reconnection and manual retry.
- Conflict handling.
- Push notifications where supported.
- Update management.
- Clear loading, empty, error, offline and sync states.

Use stable client-generated IDs where appropriate, record revisions, idempotent server mutations and entity-specific conflict rules. Do not use universal last-write-wins for every entity. Payments remain server-authoritative and cannot be confirmed offline. Cache sensitive measurements only when justified and protect cached data. Never claim an operation is synced until the server confirms it.

## 19. Platform administration (P2)

- Platform administrator accounts.
- Business and user management.
- Business verification controls.
- Platform-wide activity monitoring.
- Payment and transaction oversight.
- Platform configuration.
- Subscription/billing infrastructure if monetisation requires it.

Platform administration is separate from business roles. Sensitive admin actions must be permissioned and audited. Access business data only when necessary for legitimate operational purposes.

## 20. Explicitly out of scope

| Feature | Future direction |
|---|---|
| `inspire.goodtailor.app` | Inspiration and discovery platform |
| Public multi-designer marketplace | Centralised designer discovery and shopping |
| Social networking | Following, comments, likes and social interactions |
| Cross-border marketplace infrastructure | International multi-vendor commerce |
| Advanced designer recommendation engine | Personalised discovery |
| Custom storefront domains | Advanced storefront customisation |

Individual business storefronts are in scope. A central multi-business marketplace is not.

## 21. Recommended development phases

### Phase 1 — Foundation
Authentication, user identity, customer account capability, business onboarding, memberships, staff invitations, RBAC, customer record foundation, measurement ownership/sharing/versioning architecture, application shell and local persistence/sync foundations.

**Exit:** One identity works across customer and business contexts; businesses can be created and staffed; tenant and measurement boundaries are established.

### Phase 2 — Business operations
CRM, measurement workflows, design/catalogue management, orders and quotations foundation, production stages and assignments, inventory movements and staff workflows.

**Exit:** A business can manage a customer, measurements, designs, orders, production and materials through connected workflows.

### Phase 3 — Commerce
Public storefronts, catalogue pages, customer shopping, custom-order requests, quotation acceptance, storefront order creation, payment gateway, invoices and receipts.

**Exit:** A customer can discover a business, submit an order/request, receive a quotation where needed and make a verified payment. Records appear in the same operations system.

### Phase 4 — Fulfilment and engagement
Delivery/pickup, customer dashboard, cross-business order history, tracking, in-app/email notifications and push support where appropriate.

**Exit:** Customers and businesses can follow an order through production and handover.

### Phase 5 — Business intelligence and platform administration
Dashboard metrics, financial reporting, inventory/production analytics, platform administration, verification, transaction oversight and subscription infrastructure if required.

**Exit:** Owners have trustworthy metrics and authorised administrators can manage the platform safely.

### Phase 6 — PWA completion and optimisation
Broaden and harden offline read/write coverage, sync reliability, conflict resolution, installation/update flows, push, performance, accessibility and device/network testing.

**Exit:** Defined offline, sync, performance, accessibility and reliability tests pass on supported devices. PWA foundations must already exist from Phase 1.

## 22. Shared architecture

### Three experiences, one platform
1. Business application.
2. Customer application.
3. Public storefront.

They must share domain services and records. Storefront orders are real business orders, not disconnected checkout records.

### Core domain entities
At minimum: User, UserProfile, Business, BusinessMembership, Role, Permission, Invitation, CustomerRecord, CustomerBusinessRelationship, MeasurementProfile, MeasurementVersion, MeasurementAccessGrant, Design, DesignImage, Collection, CustomisationOption, Order, OrderItem/Garment, Quotation, ProductionTask/Assignment, OrderStatusEvent, InventoryItem, InventoryMovement, Supplier, Payment, Refund, Invoice, Expense, FulfilmentRecord, Notification, AuditEvent and SyncOperation/Revision.

Physical schema may differ, but preserve these domain boundaries and relationships.

### Multi-tenant security
Every business-owned record has a business ownership boundary. Every server-side read/write verifies membership and permission. Client-supplied business IDs are context requests, not proof of access. Customer-owned measurements require explicit grants. Platform-admin access is separately authorised and audited.

### Snapshots
Preserve values that may change later when they become part of a transaction: order item details and agreed price, measurement values used, accepted quotation terms and relevant fulfilment details.

## 23. Non-functional requirements

### Security and privacy
Secure authentication, server-side authorisation, tenant isolation, least privilege, protected uploads, measurement privacy, sensitive-action audit trails, safe payment/webhook handling and defined data retention/export/deletion policies before production.

### Performance and reliability
Fast mobile rendering, pagination, optimised images, responsive local interactions, durable offline writes where supported, idempotent sync, recoverable failures and observable background jobs.

### Accessibility
Target WCAG 2.2 AA: semantic HTML, keyboard access, visible focus, labels, sufficient contrast, screen-reader support, reduced motion and usable touch targets.

### Maintainability
Strong TypeScript, clear domain boundaries, reusable components, validated inputs, automated tests for critical rules and documented architectural decisions.

## 24. UX principles

- Mobile-first and fully usable on desktop.
- Make common tailoring workflows fast: find customer, retrieve measurements, create order and update production.
- Use plain language familiar to tailoring businesses.
- Make destructive and irreversible actions explicit.
- Provide clear statuses and next actions.
- Include loading, empty, error, offline and sync states.
- Allow storefront browsing without forced registration.
- Request authentication when saving, ordering, paying, managing personal data or tracking.
- Make measurement consent and access controls understandable.
- Avoid duplicated data entry across storefront, customer and business experiences.

## 25. Definition of done

A feature is complete only when:
1. Its user journey works end to end.
2. Server-side permissions are enforced.
3. Inputs are validated at client and server boundaries.
4. Loading, empty, error and relevant offline states exist.
5. It uses shared domain records rather than duplicate feature-specific records.
6. Important changes are auditable.
7. Offline behaviour is implemented or explicitly documented as online-only.
8. Retries cannot create duplicate records or financial events.
9. Critical rules have automated tests.
10. It works on supported mobile and desktop sizes.
11. Accessibility basics are met.
12. Documentation and relevant checks are updated/run.

## 26. Open implementation decisions

Decide during technical planning: backend/database and auth provider; object storage and image processing; payment gateway/currencies; email and push providers; storefront slug strategy; offline data retention/encryption; entity-specific conflict rules; business verification; subscription/billing provider if needed; and data retention/export/deletion policies.

Do not silently assume these decisions.

## 27. Product principles

1. One identity.
2. One source of truth.
3. Customer-owned measurements and explicit sharing.
4. Business autonomy and tenant isolation.
5. Traceable operational and financial events.
6. Offline-aware from day one.
7. Commerce is part of business operations.
8. Build around real tailoring workflows.
