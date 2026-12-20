# goodtailors
## Product Requirements Document (PRD)

**Product:** goodtailors  
**Category:** Vertical SaaS / Business Management Software  
**Platform:** Web Application + Installable Progressive Web App (PWA)  
**Framework:** Next.js + TypeScript  
**Document Status:** Initial Product Specification  
**Version:** 1.0

---

# 1. Product Overview

## 1.1 Introduction

goodtailors is a business management application designed specifically for tailors, tailoring shops, fashion designers and fashion houses.

It provides a centralised platform for managing customers, body measurements, clothing orders, inventory, expenses, invoices, payments and business operations.

The application aims to eliminate fragmented record-keeping methods such as notebooks, spreadsheets, WhatsApp conversations and disconnected financial records.

goodtailors should help tailoring businesses maintain organised customer records, track production, manage resources, monitor financial activities and deliver better customer experiences.

The application will be available as a responsive web application and an installable Progressive Web App (PWA).

The PWA must provide a native-app-like experience, including offline access, local data persistence, background synchronisation, mobile navigation and installability.

## 1.2 Product Vision

To become the operating system for tailoring businesses, providing the tools necessary to manage and grow their operations from a single platform.

## 1.3 Product Mission

To simplify the business side of tailoring so that tailors can focus more on creating garments and less on managing administrative tasks.

## 1.4 Target Users

goodtailors supports three primary business configurations.

### A. Independent Tailors

Individuals who operate their own tailoring businesses.

Typical characteristics:
- Work independently or with occasional assistance.
- Maintain their own customer relationships.
- Record customer measurements.
- Manage orders and deliveries.
- Purchase and manage materials.
- Handle payments and expenses themselves.

### B. Tailoring Shops

Small and medium-sized tailoring businesses with multiple workers.

Typical characteristics:
- Multiple tailors and apprentices.
- Shared customer records.
- Multiple ongoing orders.
- Shared inventory.
- Staff responsibilities.
- Production coordination.

### C. Fashion Houses and Fashion Brands

Established fashion businesses with larger operational requirements.

Typical characteristics:
- Multiple employees and departments.
- Larger customer databases.
- Multiple production assignments.
- More complex inventory management.
- Financial oversight.
- Potentially multiple business locations.

All three configurations must use the same underlying application architecture.

Business type should influence onboarding, default settings and recommended configurations rather than create entirely separate products.

---

# 2. Product Goals and Objectives

## 2.1 Primary Goals

1. Provide a centralised customer management system.
2. Allow tailors to record and retrieve customer body measurements.
3. Provide comprehensive order and production management.
4. Enable inventory tracking and material management.
5. Track business expenses, revenue and payments.
6. Generate and manage invoices and receipts.
7. Provide actionable insights into business performance.
8. Support multiple employees and role-based permissions.
9. Provide an excellent mobile-first experience.
10. Allow users to install and use the application as a PWA.

## 2.2 Success Metrics

The following metrics should be used to evaluate product adoption and effectiveness.

| Metric | Description |
|---|---|
| Customer records | Number of customers registered |
| Orders created | Number of orders created per business |
| Order completion | Percentage of orders completed |
| Payment tracking | Percentage of orders with recorded payment activity |
| Inventory adoption | Businesses actively recording inventory |
| Weekly active businesses | Businesses actively using goodtailors weekly |
| Retention | Businesses returning after 30 and 90 days |
| PWA installations | Number of successful installations |
| Offline usage | Successful offline operations synchronised later |

---

# 3. Product Architecture and Navigation

The application should have a modular architecture with a central business workspace.

## 3.1 Main Navigation

The primary application navigation should contain:

1. Dashboard
2. Customers
3. Orders
4. Measurements
5. Inventory
6. Finance
7. Invoices
8. Reports
9. Team
10. Settings

Navigation should adapt to screen size.

On mobile:
- Use a bottom navigation bar for the most frequently accessed sections.
- Use a secondary navigation drawer or menu for less frequently accessed sections.
- Provide prominent quick-action buttons.
- Ensure navigation does not feel like browsing a conventional website.

On desktop:
- Use a persistent sidebar.
- Provide a main content area.
- Include contextual actions and account/business switching.

## 3.2 Business Context

Every user operates within a business workspace.

The business workspace is the central organisational entity.

A user may:
- Own a business.
- Be invited into another business.
- Belong to multiple businesses.
- Switch between businesses they have access to.

All business data must be scoped to the relevant business.

---

# 4. Onboarding and Authentication

## 4.1 Authentication

Users should be able to create accounts and authenticate securely.

Supported authentication methods should include:

- Email and password.
- Password reset.
- Email verification.
- Optional phone-based authentication in a future iteration.

Authentication should support persistent sessions and secure session management.

## 4.2 Business Onboarding

After registration, users should be guided through business creation.

### Step 1: Business Information

Required fields:
- Business name.
- Business type.
- Country.
- Preferred currency.
- Time zone.

Optional fields:
- Business email.
- Business phone number.
- Business address.
- Business description.

### Step 2: Business Type

Users select one:

- Independent Tailor.
- Tailoring Shop.
- Fashion House / Fashion Brand.

This selection configures recommended defaults.

It must not permanently restrict functionality.

### Step 3: Business Preferences

Allow users to configure:
- Measurement unit.
- Default invoice currency.
- Default invoice payment terms.
- Preferred date format.
- Notification preferences.

Measurement units should support centimetres and inches.

### Step 4: Business Workspace

After onboarding, users are taken to their dashboard.

Users should be able to skip optional setup steps and complete them later.

---

# 5. Dashboard

## 5.1 Overview

The dashboard provides a summary of business activities and important operational information.

It should give users a quick understanding of the current state of their business.

## 5.2 Dashboard Components

### Business Overview

Display:
- Total customers.
- Active orders.
- Completed orders.
- Pending orders.
- Outstanding payments.
- Total revenue for the selected period.
- Total expenses for the selected period.

### Order Overview

Display orders grouped by status.

Suggested statuses:
- Draft.
- Pending Confirmation.
- Confirmed.
- In Production.
- Ready for Fitting.
- Ready for Collection.
- Delivered.
- Cancelled.

### Upcoming Deadlines

Display:
- Upcoming delivery dates.
- Scheduled fittings.
- Overdue orders.
- Pending customer collections.

### Financial Overview

Display:
- Revenue.
- Expenses.
- Outstanding balances.
- Payments received.
- Estimated profit.

### Inventory Alerts

Display:
- Low-stock items.
- Out-of-stock items.
- Recent inventory purchases.

### Quick Actions

Users should be able to quickly:

- Add a customer.
- Create an order.
- Record measurements.
- Add inventory.
- Record an expense.
- Create an invoice.
- Record a payment.

---

# 6. Customer Management

## 6.1 Overview

Customer management allows businesses to maintain comprehensive customer records.

Each customer should have an individual profile.

## 6.2 Customer Registration

Customer fields:

**Required:**
- Full name.
- Phone number.

**Optional:**
- Email address.
- Gender or preferred garment category.
- Date of birth.
- Address.
- Additional notes.
- Profile photograph.

The system should support customer search by name and phone number.

## 6.3 Customer Profile

Each customer profile should contain:

1. Personal information.
2. Contact information.
3. Measurement profiles.
4. Measurement history.
5. Order history.
6. Payment history.
7. Outstanding balances.
8. Customer preferences.
9. Internal notes.
10. Attachments and reference photographs.

## 6.4 Customer Preferences

Tailors should be able to record preferences such as:

- Preferred garment styles.
- Preferred fitting.
- Preferred fabric types.
- Style preferences.
- Special instructions.

## 6.5 Customer History

The application should maintain a chronological history of relevant customer activities.

Examples:
- Customer registered.
- New measurements recorded.
- Order created.
- Payment received.
- Order delivered.
- Customer information updated.

## 6.6 Customer Actions

Users should be able to:

- Edit customer information.
- Delete or archive customers.
- View measurement records.
- View order history.
- Create new orders.
- Create invoices.
- Record customer payments.

Deleting a customer should not silently delete financial or historical transaction records.

---

# 7. Measurement Management

## 7.1 Overview

Measurement management is a core feature of goodtailors.

The system should allow tailors to record, organise, retrieve and update body measurements for individual customers.

Measurements must be reusable across different orders.

## 7.2 Measurement Profiles

A customer can have multiple measurement profiles.

Examples:
- General Measurements.
- Shirt Measurements.
- Trouser Measurements.
- Dress Measurements.
- Suit Measurements.
- Traditional Outfit Measurements.

The system should support custom measurement profiles.

## 7.3 Measurement Fields

Example measurement categories:

### Upper Body
- Neck.
- Shoulder.
- Chest/Bust.
- Underbust.
- Waist.
- Armhole.
- Sleeve length.
- Bicep.
- Wrist.
- Back length.
- Front length.

### Lower Body
- Waist.
- Hip.
- Thigh.
- Knee.
- Calf.
- Ankle.
- Inseam.
- Outseam.
- Trouser length.

### General
- Height.
- Shoulder width.
- Dress length.
- Full body length.

The measurement fields must be configurable.

Do not assume every customer or garment requires every field.

## 7.4 Measurement Units

Support:
- Centimetres (cm).
- Inches (in).

Users should be able to choose their preferred default unit.

Measurements must be stored in a consistent canonical unit internally, with appropriate conversion for display.

## 7.5 Measurement History

Whenever measurements are updated, the application should preserve previous records.

Each measurement record should include:
- Measurement profile.
- Measurement values.
- Date recorded.
- Person who recorded it.
- Notes.
- Optional associated order.

Users should be able to compare previous and current measurements.

Existing orders should retain a snapshot of the measurements used when the order was created.

Updating a customer's measurements must not unexpectedly change an existing order.

## 7.6 Measurement Actions

- Create measurement profile.
- Edit measurements.
- Duplicate measurement profile.
- View historical measurements.
- Compare measurements.
- Archive measurement profiles.
- Print or export measurement sheets.

---

# 8. Order Management

## 8.1 Overview

Order management is the central operational module.

An order represents a customer's request for one or more garments.

Each order should connect:
- Customer.
- Garment specifications.
- Measurements.
- Materials.
- Pricing.
- Payments.
- Production progress.
- Delivery information.

## 8.2 Order Creation

An order should contain:

### Customer Information
- Existing customer.
- Option to create a new customer.
- Customer contact information.

### Order Information
- Order reference number.
- Order date.
- Expected delivery date.
- Order priority.
- Order status.
- Assigned staff member.

### Garment Information

Each order may contain multiple garment items.

Each garment item should include:
- Garment name/type.
- Quantity.
- Description.
- Selected measurement profile.
- Fabric information.
- Style specifications.
- Special instructions.
- Reference images.
- Unit price.
- Total price.

### Financial Information
- Total order amount.
- Discount.
- Deposit required.
- Amount paid.
- Outstanding balance.

## 8.3 Order Statuses

Default order lifecycle:

1. Draft.
2. Pending Confirmation.
3. Confirmed.
4. In Production.
5. Ready for Fitting.
6. Ready for Collection.
7. Delivered.
8. Cancelled.

Businesses should be able to customise certain statuses.

The application should maintain a status transition history.

## 8.4 Production Tracking

Orders should support production stages.

Default stages:

- Material Preparation.
- Cutting.
- Sewing.
- Finishing.
- Quality Check.
- Fitting.
- Final Adjustments.
- Ready for Delivery.

Users should be able to:
- Assign production tasks.
- Assign employees.
- Update progress.
- Record production notes.
- View stage completion.
- Identify delayed orders.

Production stages should be configurable to accommodate different tailoring workflows.

## 8.5 Order Calendar

Provide a calendar view showing:
- Delivery deadlines.
- Fitting appointments.
- Production deadlines.
- Collection dates.

## 8.6 Order Actions

- Create order.
- Edit order.
- Duplicate order.
- Update status.
- Assign staff.
- Add garment items.
- Attach reference images.
- Record payments.
- Generate invoice.
- Mark as delivered.
- Cancel order.
- View order history.

---

# 9. Inventory Management

## 9.1 Overview

Inventory management allows businesses to track the materials and supplies used in their operations.

## 9.2 Inventory Categories

Default categories:

- Fabrics.
- Threads.
- Buttons.
- Zippers.
- Linings.
- Interfacings.
- Accessories.
- Packaging.
- Other Materials.

Users should be able to create custom categories.

## 9.3 Inventory Items

Each inventory item should support:

- Item name.
- SKU or reference code.
- Category.
- Description.
- Quantity available.
- Unit of measurement.
- Cost per unit.
- Selling price, where applicable.
- Supplier.
- Minimum stock level.
- Storage location.
- Notes.

## 9.4 Units of Measurement

Support units appropriate to tailoring:

- Yards.
- Metres.
- Pieces.
- Rolls.
- Packs.
- Dozens.
- Kilograms.
- Grams.
- Litres.

Allow custom units where necessary.

## 9.5 Stock Management

Users should be able to:

- Add stock.
- Remove stock.
- Adjust stock quantities.
- Record purchases.
- Record damaged materials.
- Record wastage.
- Transfer stock between locations.
- View stock movement history.

Every stock adjustment must have a reason.

## 9.6 Low Stock Alerts

Users should be notified when inventory quantities reach their configured minimum stock levels.

## 9.7 Inventory and Orders

Inventory should integrate with order management.

Users should be able to associate materials with orders.

The system should support:
- Reserving materials for an order.
- Recording materials consumed.
- Recording unused materials returned to inventory.
- Tracking material costs against orders.

Stock should only be deducted when the relevant material consumption is confirmed, not merely because an order was created.

## 9.8 Inventory Valuation

Provide an estimated inventory valuation based on recorded purchase costs.

Support a consistent inventory costing method, preferably weighted average cost for the initial implementation.

Maintain the historical cost of inventory movements.

---

# 10. Financial Management

## 10.1 Overview

The finance module should provide a consolidated view of business finances.

It should distinguish between revenue, expenses, payments, receivables and inventory purchases.

## 10.2 Revenue Tracking

Revenue records should be associated with:
- Customer.
- Order.
- Invoice.
- Payment.
- Payment date.
- Amount.
- Payment method.

Revenue should be recognised according to recorded business transactions and clearly distinguished from invoiced amounts.

## 10.3 Expense Tracking

Users should be able to record expenses.

Expense fields:
- Expense title.
- Category.
- Amount.
- Date.
- Payment method.
- Description.
- Receipt attachment.
- Staff member who recorded it.

Default expense categories:

- Rent.
- Electricity.
- Transportation.
- Salaries.
- Maintenance.
- Equipment.
- Marketing.
- Internet.
- Utilities.
- Other.

Inventory purchases should also be tracked, but must not be double-counted as ordinary expenses and inventory consumption.

## 10.4 Expense Management

Users should be able to:
- Create expenses.
- Edit expenses.
- Delete or void expenses with appropriate permissions.
- Categorise expenses.
- Attach receipts.
- Filter expenses by date.
- View expense summaries.

## 10.5 Financial Reports

Provide:
- Revenue reports.
- Expense reports.
- Profit and loss summaries.
- Outstanding payment reports.
- Customer debt reports.
- Order profitability reports.
- Inventory purchase reports.

## 10.6 Financial Periods

Allow users to filter financial information by:

- Today.
- This week.
- This month.
- Last month.
- This year.
- Custom date range.

## 10.7 Financial Integrity

Financial records must have clear distinctions between:

- An invoice being issued.
- A payment being received.
- An expense being recorded.
- A refund being issued.
- A transaction being reversed.

Historical financial records should not be silently overwritten.

Use voiding, reversals and audit trails where appropriate.

---

# 11. Invoices and Payments

## 11.1 Overview

The application should allow businesses to create, send, manage and track invoices.

## 11.2 Invoice Creation

Invoices should contain:

- Business information.
- Invoice number.
- Customer information.
- Related order.
- Invoice date.
- Due date.
- Line items.
- Quantities.
- Unit prices.
- Discounts.
- Taxes, where applicable.
- Total amount.
- Amount paid.
- Outstanding balance.
- Payment instructions.
- Additional notes.

## 11.3 Invoice Statuses

- Draft.
- Issued.
- Partially Paid.
- Paid.
- Overdue.
- Void.

## 11.4 Payment Tracking

Support:
- Full payments.
- Deposits.
- Partial payments.
- Multiple instalments.
- Cash.
- Bank transfer.
- Card.
- Other custom payment methods.

Each payment should include:
- Amount.
- Date.
- Payment method.
- Reference.
- Associated invoice.
- Associated order.
- Recorded by.

## 11.5 Invoice Documents

Users should be able to:
- Generate PDF invoices.
- Download invoices.
- Print invoices.
- Share invoices.
- Send invoice links through supported channels.
- Generate payment receipts.

Invoice documents should be professionally formatted and branded with business information.

## 11.6 WhatsApp Integration

The initial application should support sharing invoice documents and links through WhatsApp using the device's native sharing capabilities or appropriate share links.

Direct WhatsApp Business API integration is not required for the initial release.

---

# 12. Team Management and Permissions

## 12.1 Overview

Businesses should be able to invite multiple users into their workspace.

## 12.2 Team Members

Business owners and authorised administrators should be able to:

- Invite employees.
- Remove employees.
- Suspend access.
- Assign roles.
- Update permissions.
- View team activity.

## 12.3 Default Roles

### Owner
Full business access.

### Administrator
Can manage most business operations and team members, subject to owner restrictions.

### Manager
Can manage customers, orders, inventory, production and relevant financial operations.

### Tailor / Staff
Can access assigned orders and relevant customer or measurement information.

### Accountant
Can access financial records, invoices, payments and financial reports.

### Custom Role
Allow businesses to create custom roles and configure permissions.

## 12.4 Permissions

Permissions should be granular.

Examples:
- View customers.
- Create customers.
- Edit customers.
- Delete customers.
- View measurements.
- Edit measurements.
- Create orders.
- Assign orders.
- Manage inventory.
- Record expenses.
- View financial reports.
- Create invoices.
- Record payments.
- Manage team members.

A user's access should be determined by permissions, not simply business type.

---

# 13. Reports and Analytics

## 13.1 Overview

Reports should provide business owners with useful operational and financial insights.

## 13.2 Reports

### Customer Reports
- Total customers.
- New customers.
- Returning customers.
- Customer order history.
- Customer outstanding balances.

### Order Reports
- Orders received.
- Orders completed.
- Orders cancelled.
- Overdue orders.
- Average order value.
- Average completion time.

### Financial Reports
- Revenue.
- Expenses.
- Profit estimates.
- Outstanding invoices.
- Payment history.

### Inventory Reports
- Current stock.
- Low-stock items.
- Inventory valuation.
- Stock movements.
- Material consumption.

## 13.3 Report Export

Support:
- PDF.
- CSV.

Users should be able to filter reports by date and other relevant parameters.

---

# 14. Notifications and Reminders

## 14.1 Overview

The application should help users remember important business activities.

## 14.2 Notification Events

Examples:
- Upcoming delivery.
- Overdue order.
- Upcoming fitting.
- Pending customer collection.
- Outstanding invoice.
- Low inventory.
- New team invitation.
- Order assignment.
- Payment recorded.

## 14.3 Notification Channels

Initial support:
- In-app notifications.
- Browser/PWA push notifications where supported.
- Optional email notifications.

WhatsApp notifications may be introduced in a future version through an appropriate integration.

Users should be able to configure notification preferences.

---

# 15. Settings

## 15.1 Business Settings

- Business name.
- Business logo.
- Contact information.
- Address.
- Business type.
- Currency.
- Time zone.
- Date format.
- Measurement unit.

## 15.2 Invoice Settings

- Invoice prefix.
- Invoice numbering.
- Default payment terms.
- Invoice notes.
- Business payment details.
- Tax configuration.

## 15.3 Inventory Settings

- Default units.
- Stock alert thresholds.
- Inventory categories.
- Inventory locations.

## 15.4 Order Settings

- Custom order statuses.
- Production stages.
- Default delivery terms.
- Order numbering.

## 15.5 Account Settings

- Profile information.
- Password.
- Email preferences.
- Notification preferences.
- Active sessions.
- Account deletion.

---

# 16. Progressive Web App (PWA) Requirements

## 16.1 Overview

The PWA experience is a core product requirement.

goodtailors should be installable on supported mobile and desktop devices.

An installed goodtailors PWA should feel and behave as close to a native application as reasonably possible within browser and operating system limitations.

The application must not simply be a website with an installation manifest.

## 16.2 Installation

Implement:
- Web App Manifest.
- Appropriate application icons.
- Application name and short name.
- Theme colour.
- Background colour.
- Standalone display mode.
- Appropriate orientation settings.
- Installability checks.
- Custom installation instructions for supported platforms.

The application should support installation on Android, iOS/iPadOS and desktop platforms where browser support permits.

Provide an in-app installation prompt when appropriate.

Do not repeatedly prompt users who dismiss installation.

## 16.3 Native-Like Experience

The installed application should provide:

- Standalone application window.
- No conventional browser navigation interface.
- App-like navigation.
- Responsive touch interactions.
- Persistent user sessions.
- Smooth transitions.
- Appropriate loading states.
- Native-style feedback and confirmation.
- Mobile-friendly forms.
- Keyboard-aware layouts.
- Safe-area support.
- Appropriate splash screen behaviour.

Avoid unnecessary page reloads.

## 16.4 Offline Functionality

Offline functionality is mandatory.

Users should be able to access previously synchronised business information without an active internet connection.

### Offline Read Access

Support offline access to:
- Dashboard data previously synchronised.
- Customer records.
- Measurement profiles.
- Existing orders.
- Inventory records.
- Recent financial records.
- Previously generated invoices.

### Offline Write Access

Users should be able to perform supported actions offline.

Examples:
- Create customer records.
- Update customer information.
- Record measurements.
- Create orders.
- Update production progress.
- Record inventory movements.
- Record expenses.
- Record payments.

Actions performed offline must be stored locally and synchronised when connectivity returns.

### Offline Indicators

Provide clear connection states:

- Online.
- Offline.
- Synchronising.
- Pending changes.
- Synchronisation failed.

Users should be able to identify which actions have not yet reached the server.

## 16.5 Local Persistence

Implement a reliable local database using IndexedDB.

Recommended technology:
- Dexie.js or another suitable IndexedDB abstraction.

Local data should support:
- Persistent records.
- Pending operations.
- Offline search.
- Local caching.
- Synchronisation metadata.

Do not rely exclusively on browser memory or session storage.

## 16.6 Synchronisation

Implement a reliable synchronisation mechanism.

The system should:
1. Store offline changes locally.
2. Assign unique operation identifiers.
3. Maintain pending synchronisation records.
4. Detect connectivity restoration.
5. Submit pending changes to the server.
6. Confirm successful synchronisation.
7. Update local records.
8. Retry failed operations safely.

Synchronisation must be idempotent to prevent duplicate customers, orders, payments or expenses.

## 16.7 Conflict Resolution

The application must account for concurrent changes.

Examples:
- Two staff members edit the same customer.
- A customer measurement is updated on multiple devices.
- An order is modified while another device is offline.

Implement a conflict resolution strategy.

Recommended initial approach:
- Track record versions.
- Maintain updated timestamps and revision identifiers.
- Detect conflicting modifications.
- Preserve server and local changes where necessary.
- Provide explicit conflict resolution for important records.

Do not blindly overwrite financial or operational records.

## 16.8 Background Synchronisation

Use Background Sync where supported.

Where unsupported, implement fallback synchronisation through:
- Application startup.
- Window focus.
- Network reconnection events.
- Explicit user-triggered sync.

The application must not depend entirely on Background Sync because browser support varies.

## 16.9 Service Worker

Implement a service worker to manage:
- Static asset caching.
- Application shell caching.
- Offline fallback.
- Appropriate resource caching.
- Background synchronisation where supported.
- Push notifications where supported.

Avoid caching sensitive business information in indiscriminate shared HTTP caches.

## 16.10 PWA Security

- Protect locally stored business data.
- Clear or isolate cached business data when users log out or switch accounts.
- Avoid storing authentication secrets in localStorage.
- Enforce server-side authentication and authorisation.
- Encrypt sensitive local data where appropriate and feasible.
- Ensure offline operations are revalidated against server permissions when synchronised.
- Handle expired sessions gracefully.

## 16.11 PWA Performance

Target:
- Fast initial loading.
- Minimal application shell.
- Efficient navigation.
- Optimised images.
- Lazy loading for non-critical components.
- Local access to previously synchronised records.
- Smooth interactions on low-end mobile devices.

The application should remain usable on unreliable mobile internet connections.

## 16.12 PWA Acceptance Criteria

A release should not be considered PWA-ready unless:

1. The application can be installed on supported devices.
2. The installed application opens in standalone mode.
3. Previously synchronised records are accessible offline.
4. Supported offline changes persist after closing and reopening the application.
5. Offline changes synchronise after connectivity returns.
6. Failed synchronisations can be retried.
7. Duplicate financial transactions are prevented.
8. Users receive clear synchronisation feedback.
9. The application handles expired authentication sessions safely.
10. The application remains functional when network conditions fluctuate.

---

# 17. Technical Architecture

## 17.1 Technology Stack

### Frontend
- Next.js.
- React.
- TypeScript.
- Tailwind CSS.
- A suitable accessible component library.

### Application Architecture
- Next.js App Router.
- Server Components where appropriate.
- Client Components for interactive application experiences.
- Server Actions and/or API routes for server-side mutations.
- Centralised validation and business logic.

### Local Storage
- IndexedDB.
- Dexie.js.

### PWA
- Web App Manifest.
- Service Worker.
- Workbox or an appropriate Next.js-compatible PWA implementation.

### Backend
The backend should provide:
- Authentication.
- Database access.
- Business logic.
- File storage.
- Synchronisation endpoints.
- Permission enforcement.

The backend provider should be selected based on reliability, security, scalability and support for the required data model.

## 17.2 Multi-Tenant Architecture

The application must support multiple independent businesses.

Core entities should be associated with a business identifier.

Every business-scoped query and mutation must enforce tenant isolation on the server.

A user should only access data belonging to businesses where they have valid membership and permissions.

## 17.3 Suggested Data Model

### Core Entities

**User**
- id
- name
- email
- phone
- avatar
- created_at
- updated_at

**Business**
- id
- name
- business_type
- country
- currency
- timezone
- measurement_unit
- logo
- settings
- created_at
- updated_at

**BusinessMember**
- id
- business_id
- user_id
- role_id
- status
- joined_at

**Role**
- id
- business_id
- name
- permissions

**Customer**
- id
- business_id
- name
- phone
- email
- address
- notes
- created_at
- updated_at
- archived_at

**MeasurementProfile**
- id
- business_id
- customer_id
- name
- garment_type
- unit
- created_at

**MeasurementRecord**
- id
- profile_id
- recorded_by
- values
- notes
- recorded_at
- revision

**Order**
- id
- business_id
- customer_id
- order_number
- status
- order_date
- delivery_date
- total_amount
- discount
- assigned_to
- created_at
- updated_at

**OrderItem**
- id
- order_id
- garment_type
- description
- quantity
- unit_price
- measurement_snapshot
- specifications

**ProductionTask**
- id
- order_item_id
- stage
- assigned_to
- status
- started_at
- completed_at
- notes

**InventoryItem**
- id
- business_id
- category_id
- name
- sku
- quantity
- unit
- average_cost
- minimum_stock
- created_at
- updated_at

**InventoryMovement**
- id
- business_id
- inventory_item_id
- movement_type
- quantity
- unit_cost
- reference_type
- reference_id
- notes
- created_by
- created_at

**Expense**
- id
- business_id
- category_id
- title
- amount
- payment_method
- expense_date
- notes
- receipt_url
- created_by

**Invoice**
- id
- business_id
- customer_id
- order_id
- invoice_number
- subtotal
- discount
- tax
- total
- amount_paid
- balance
- status
- issue_date
- due_date

**Payment**
- id
- business_id
- invoice_id
- order_id
- customer_id
- amount
- payment_method
- reference
- paid_at
- recorded_by

**Notification**
- id
- business_id
- user_id
- type
- title
- message
- read_at
- created_at

**AuditLog**
- id
- business_id
- user_id
- action
- entity_type
- entity_id
- metadata
- created_at

**SyncOperation**
- id
- business_id
- user_id
- operation_type
- entity_type
- entity_id
- payload
- status
- created_at
- synced_at

The above is an initial logical schema. Actual database design should include foreign keys, indexes, constraints, appropriate numeric precision, soft deletion policies and revision tracking.

## 17.4 Data Integrity

The following rules are mandatory:

- Payments must not be duplicated.
- Invoice balances must be consistent with payment records.
- Inventory quantities must be traceable through stock movements.
- Orders must preserve the measurements used at the time of creation.
- Financial records must have an audit history.
- Business data must remain isolated.
- Historical records must not be silently modified by unrelated updates.

Money should be stored using integer minor units or an appropriate exact decimal representation, never floating-point arithmetic.

## 17.5 File Storage

Support uploads for:
- Customer photographs.
- Garment reference images.
- Measurement attachments.
- Expense receipts.
- Business logos.
- Generated invoice documents.

Implement file validation, upload limits and access control.

---

# 18. Security and Privacy

Security is essential because the application stores customer information and business financial records.

Requirements:

1. Secure authentication.
2. Server-side permission checks.
3. Tenant-level data isolation.
4. Secure file access.
5. Input validation.
6. Protection against common web vulnerabilities.
7. Audit trails for sensitive operations.
8. Secure session management.
9. Rate limiting for sensitive endpoints.
10. Secure backup and recovery processes.

Customer measurements and contact information should only be available to authorised business members.

The application should follow applicable Nigerian data protection requirements, including the Nigeria Data Protection Act where applicable.

---

# 19. User Experience and Design Principles

## 19.1 Design Philosophy

goodtailors should feel like a modern, professional business application.

The experience should prioritise clarity, speed and ease of use.

The target audience includes people with varying levels of digital literacy.

Avoid unnecessary complexity.

## 19.2 Design Requirements

- Mobile-first.
- Responsive.
- Touch-friendly.
- Clear typography.
- Consistent spacing.
- Accessible colour contrast.
- Minimal visual clutter.
- Consistent navigation.
- Clear empty states.
- Helpful error messages.
- Visible success feedback.
- Skeleton loading states where appropriate.

## 19.3 Interaction Principles

Common actions should require as few steps as reasonably possible.

For example:
- Adding a customer should be quick.
- Recording measurements should not require navigating through multiple screens.
- Creating an order should allow customer selection and measurement retrieval within the same workflow.
- Recording a payment should be straightforward.
- Searching for an existing customer should be fast.

Avoid making users navigate away from their current workflow unnecessarily.

---

# 20. Non-Functional Requirements

## Performance
- Fast initial page loading.
- Efficient database queries.
- Pagination for large datasets.
- Optimised image delivery.
- Responsive interactions.

## Reliability
- Consistent financial records.
- Reliable synchronisation.
- Recoverable failed operations.
- Appropriate error handling.
- Database backups.

## Scalability
- Support multiple businesses.
- Support growing customer databases.
- Support concurrent staff activity.
- Support increasing order and inventory records.

## Accessibility
- Semantic HTML.
- Keyboard navigation.
- Screen-reader support.
- Accessible form controls.
- Sufficient contrast.

## Compatibility
- Modern Chromium browsers.
- Safari.
- Firefox.
- Android browsers.
- iOS/iPadOS Safari.
- Desktop browsers.

---

# 21. MVP and Release Strategy

Although the architecture should accommodate all business types from the beginning, feature delivery should be prioritised.

## Phase 1: Core Business Management

Required:
- Authentication.
- Business onboarding.
- Business workspace.
- Customer management.
- Measurement management.
- Order management.
- Basic dashboard.
- Basic invoice generation.
- Payment recording.

## Phase 2: Inventory and Finance

Required:
- Inventory management.
- Stock movements.
- Expense tracking.
- Financial summaries.
- Low-stock alerts.
- Inventory-order association.
- Payment history.
- Receipts.

## Phase 3: Team and Production

Required:
- Team invitations.
- Roles and permissions.
- Production stages.
- Order assignments.
- Production calendar.
- Staff activity tracking.

## Phase 4: Advanced PWA and Analytics

Required:
- Complete offline read/write support.
- Reliable synchronisation.
- Conflict handling.
- Advanced reporting.
- Push notifications.
- Advanced inventory valuation.
- Multi-location support.

**Important:** PWA foundations, local data architecture and synchronisation must be implemented from Phase 1, even if full offline write support is progressively enabled across modules.

Do not postpone offline architecture until the rest of the application has been built.

---

# 22. Out of Scope for Initial Release

The following are not required for the initial product:

- Public business profiles.
- Public tailoring marketplace.
- Customer-facing fashion storefronts.
- Online clothing sales.
- Public appointment booking.
- Social media management.
- AI-generated fashion designs.
- Automated pattern generation.
- Direct WhatsApp Business API integration.
- Full payroll management.
- Advanced accounting integrations.
- Multi-currency accounting.
- Native Android or iOS applications.

These may be considered in subsequent product iterations.

---

# 23. Definition of Done

A feature is considered complete when:

1. Its primary workflow works end-to-end.
2. Appropriate validation is implemented.
3. Permissions are enforced.
4. Loading, empty and error states are implemented.
5. The interface works on mobile and desktop.
6. Data persists correctly.
7. Relevant audit records are created.
8. Offline behaviour is implemented where required.
9. Automated tests cover critical business logic.
10. The feature has been tested under realistic usage conditions.

---

# 24. Product Principles

The following principles should guide future product decisions.

### 1. Built for Tailors

goodtailors should use the language and workflows of tailoring businesses rather than forcing users to adapt to generic business software.

### 2. One Source of Truth

Customer information, measurements, orders, inventory and finances should be connected.

### 3. Simple Outside, Powerful Inside

The application should make complex business operations feel simple.

### 4. Mobile Is Not an Afterthought

Tailors should be able to run their businesses from their phones.

### 5. Offline Is a First-Class Feature

Unreliable internet access should not prevent users from doing their work.

### 6. Grow With the Business

An independent tailor should be able to grow into a tailoring shop or fashion house without migrating to another product.

### 7. Financial Accuracy

Financial records must be reliable, traceable and consistent.

### 8. Configurable, Not Complicated

Businesses should be able to adapt the application to their workflows without requiring unnecessary complexity.

---

# 25. Final Product Definition

goodtailors is an installable, offline-capable business management platform for independent tailors, tailoring shops and fashion houses.

It centralises customer relationships, body measurements, clothing orders, production workflows, inventory, expenses, invoices and payments.

The product provides a unified business workspace that adapts to different business sizes while maintaining a consistent underlying architecture.

Built with Next.js and TypeScript, goodtailors will provide both a responsive web experience and an installable Progressive Web App that delivers a reliable, native-like experience across supported devices.

**goodtailors: Everything your tailoring business needs, in one place.**