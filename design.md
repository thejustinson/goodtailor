# goodtailors
## Product Design System & UI/UX Guidelines

**Document:** Design Specification  
**Version:** 1.0  
**Product:** goodtailors  
**Framework:** Next.js + TypeScript  
**Design Approach:** Mobile-first, responsive, PWA-first  
**Default Theme:** Dark

---

# 1. Design Direction

## 1.1 Design Philosophy

goodtailors should feel like a modern, approachable and dependable business application.

The interface should balance the professionalism expected of business management software with the warmth and creativity associated with the fashion and tailoring industry.

The application must not feel like generic enterprise software.

It should be:
- Modern.
- Clean.
- Warm.
- Practical.
- Friendly.
- Organised.
- Visually distinctive.
- Easy to navigate.

The product should prioritise usability over decoration.

## 1.2 Core Design Principles

### Clarity over complexity

Users should understand what they are looking at and what actions they can take without unnecessary explanation.

### Functionality first

The interface should make everyday business operations easy and efficient.

### Mobile-first

The mobile experience is a primary product experience, not a reduced version of the desktop application.

### Consistency

All modules should share the same design language, interaction patterns and component conventions.

### Visual personality

The yellow and green brand colours should give goodtailors a recognisable identity.

### Native-like experience

The installed PWA should feel like an application rather than a website displayed inside a browser.

---

# 2. Brand Identity

## 2.1 Brand Name

goodtailors

The brand name should always be written in lowercase in the interface and general brand communication.

Preferred:
- goodtailors

Avoid:
- GoodTailors
- GOODTAILORS
- Good Tailors

## 2.2 Brand Personality

The brand should communicate:

- Reliability.
- Simplicity.
- Creativity.
- Organisation.
- Progress.
- Craftsmanship.

## 2.3 Brand Colour Palette

The primary brand colours are:

| Colour | Hex | Purpose |
|---|---|---|
| Primary Yellow | #FFCE5F | Primary brand colour and important actions |
| Primary Green | #8CC076 | Secondary brand colour and positive states |
| Dark Background | #171717 | Default application background |
| Light Background | #FFFFFF | Light theme background |

### Primary Yellow

**#FFCE5F**

The primary brand colour.

Usage:
- Primary action buttons.
- Selected navigation indicators.
- Important highlights.
- Brand accents.
- Interactive elements.
- Important dashboard indicators.

Yellow should be used intentionally rather than applied to every element.

### Primary Green

**#8CC076**

The secondary brand colour.

Usage:
- Success indicators.
- Positive financial trends.
- Completed activities.
- Stock availability.
- Secondary actions.
- Positive dashboard metrics.

Green should communicate progress and positive outcomes where appropriate.

### Dark Background

**#171717**

The default application background.

This is the primary dark theme foundation.

The interface should use additional dark surface colours to establish visual hierarchy rather than using the same background everywhere.

### Light Background

**#FFFFFF**

The primary light theme background.

The light theme should maintain the same component hierarchy, spacing and brand identity as the dark theme.

---

# 3. Theme System

## 3.1 Default Theme

Dark mode must be the default theme for new users.

Users should be able to switch between:
- Dark.
- Light.
- System preference.

The selected preference should persist across sessions and devices where appropriate.

## 3.2 Dark Theme Tokens

| Token | Value | Usage |
|---|---|---|
| background | #171717 | Main application background |
| surface | #202020 | Cards and elevated surfaces |
| surface-secondary | #292929 | Secondary panels |
| surface-tertiary | #323232 | Inputs and interactive surfaces |
| foreground | #F5F5F0 | Primary text |
| foreground-secondary | #A8A8A8 | Secondary text |
| foreground-muted | #858585 | Muted text |
| border | #3A3A3A | Borders and dividers |
| primary | #FFCE5F | Primary actions |
| primary-foreground | #171717 | Text on yellow |
| secondary | #8CC076 | Secondary actions |
| secondary-foreground | #171717 | Text on green |

## 3.3 Light Theme Tokens

| Token | Value | Usage |
|---|---|---|
| background | #FFFFFF | Main application background |
| surface | #F8F9F6 | Cards and elevated surfaces |
| surface-secondary | #F0F3ED | Secondary panels |
| surface-tertiary | #E7ECE5 | Inputs and interactive surfaces |
| foreground | #1D2321 | Primary text |
| foreground-secondary | #59635C | Secondary text |
| foreground-muted | #818B83 | Muted text |
| border | #E1E7E0 | Borders and dividers |
| primary | #E9AE32 | Accessible yellow variant for filled actions |
| primary-foreground | #1D2321 | Text on yellow |
| secondary | #659D51 | Accessible green variant for filled actions |
| secondary-foreground | #FFFFFF | Text on green |

The original brand colours should remain available as brand tokens in both themes.

The slightly darker light-theme action variants are intended to improve text contrast while preserving the original brand identity.

## 3.4 Semantic Colours

Use semantic colours consistently.

| Semantic | Dark Theme | Light Theme |
|---|---|---|
| Success | #8CC076 | #659D51 |
| Warning | #FFCE5F | #A97516 |
| Error | #EF7777 | #C94040 |
| Information | #7DB9E8 | #327CB8 |

Semantic colours must not replace the primary brand palette.

They should communicate specific states and actions.

## 3.5 Theme Implementation

Use CSS custom properties for theme tokens.

Avoid hardcoding colours directly into individual components.

All application components should consume the semantic theme variables.

Theme switching must not require a full application reload.

---

# 4. Typography

## 4.1 Font Families

goodtailors uses two Google Fonts:

### Fjalla One

Primary display and heading typeface.

Usage:
- Page titles.
- Section headings.
- Dashboard metric values where appropriate.
- Large numbers.
- Empty-state headings.
- Brand wordmark where appropriate.

Fjalla One provides a distinctive, condensed and confident visual identity.

### Host Grotesk

Primary interface and body typeface.

Usage:
- Body text.
- Form labels.
- Input values.
- Navigation.
- Buttons.
- Tables.
- Descriptions.
- Notifications.
- Helper text.

Host Grotesk should be the default font throughout the application.

## 4.2 Typography Hierarchy

| Style | Font | Size | Weight |
|---|---|---:|---|
| Display | Fjalla One | 40px | 400 |
| H1 | Fjalla One | 32px | 400 |
| H2 | Fjalla One | 26px | 400 |
| H3 | Fjalla One | 21px | 400 |
| H4 | Host Grotesk | 18px | 600 |
| Body Large | Host Grotesk | 16px | 400 |
| Body | Host Grotesk | 14px | 400 |
| Body Small | Host Grotesk | 13px | 400 |
| Caption | Host Grotesk | 12px | 400 |
| Button | Host Grotesk | 14px | 600 |
| Label | Host Grotesk | 13px | 500 |

Typography should scale responsively.

Avoid unnecessarily large headings on mobile.

## 4.3 Font Loading

Use Next.js `next/font/google` to load both font families.

Requirements:
- Use local font optimisation provided by Next.js.
- Avoid external runtime font requests where possible.
- Define font variables globally.
- Ensure sensible fallback fonts.
- Avoid font layout shifts.

---

# 5. Layout and Spacing

## 5.1 Spacing System

Use a consistent 4px-based spacing scale.

| Token | Value |
|---|---:|
| 1 | 4px |
| 2 | 8px |
| 3 | 12px |
| 4 | 16px |
| 5 | 20px |
| 6 | 24px |
| 8 | 32px |
| 10 | 40px |
| 12 | 48px |
| 16 | 64px |

## 5.2 Border Radius

| Element | Radius |
|---|---:|
| Small elements | 6px |
| Inputs | 10px |
| Buttons | 10px |
| Cards | 14px |
| Dialogs | 18px |
| Bottom sheets | 20px |
| Large containers | 20px |

The interface should use moderately rounded corners.

Avoid excessive pill-shaped containers except where appropriate.

## 5.3 Borders and Shadows

Prefer subtle borders over heavy shadows.

Dark theme surfaces should be distinguished using small changes in background colour and border colour.

Use shadows sparingly.

Avoid glassmorphism and excessive gradients.

---

# 6. Application Layout

## 6.1 Desktop Layout

The desktop interface should use a persistent sidebar and a flexible main content area.

### Sidebar

Contains:
- goodtailors wordmark.
- Business switcher.
- Primary navigation.
- Secondary navigation.
- Account menu.
- Theme switcher.

The sidebar should have a consistent width of approximately 240px.

### Main Content

Contains:
- Page title.
- Breadcrumbs where appropriate.
- Contextual actions.
- Page content.
- Relevant filters and search controls.

The content area should have sufficient whitespace and avoid excessively wide data tables.

## 6.2 Tablet Layout

The tablet layout should adapt to available screen space.

The sidebar may collapse into an icon rail or drawer.

Tables should remain usable with horizontal scrolling or responsive alternative layouts.

## 6.3 Mobile Layout

Mobile should receive particular design attention.

Use:
- Compact top navigation.
- Bottom navigation.
- Contextual action buttons.
- Full-screen forms where appropriate.
- Bottom sheets for secondary actions.
- Touch-friendly controls.

### Bottom Navigation

Recommended primary items:

1. Home.
2. Customers.
3. Orders.
4. Inventory.
5. More.

Finance, invoices, reports and other modules should be accessible through the More section.

The bottom navigation should respect device safe areas.

---

# 7. Component Design System

All components should be reusable and theme-aware.

## 7.1 Buttons

Variants:
- Primary.
- Secondary.
- Outline.
- Ghost.
- Destructive.
- Link.

Sizes:
- Small.
- Medium.
- Large.
- Icon-only.

Primary buttons should use the primary yellow token.

Secondary buttons may use the green token.

Buttons must have:
- Default state.
- Hover state.
- Active state.
- Focus-visible state.
- Disabled state.
- Loading state.

## 7.2 Inputs

Support:
- Text.
- Email.
- Telephone.
- Number.
- Currency.
- Date.
- Search.
- Textarea.
- Select.
- Multi-select.

Inputs should have:
- Visible labels.
- Appropriate placeholders.
- Helper text.
- Validation messages.
- Disabled states.
- Error states.

Mobile inputs must use appropriate input modes and keyboard types.

## 7.3 Cards

Cards should be used for:
- Dashboard statistics.
- Customer summaries.
- Order summaries.
- Inventory summaries.
- Financial summaries.

Cards should use theme surface colours and subtle borders.

Avoid unnecessary nested cards.

## 7.4 Tables

Tables should support:
- Sorting.
- Filtering.
- Search.
- Pagination.
- Row selection where necessary.
- Contextual actions.

On mobile, tables should transform into readable list or card layouts where horizontal scrolling would create a poor experience.

## 7.5 Badges

Use badges for:
- Order status.
- Invoice status.
- Payment status.
- Inventory status.
- Staff status.

Status colours must be consistent across the entire application.

## 7.6 Modals and Dialogs

Use dialogs for:
- Destructive confirmations.
- Important decisions.
- Short forms.
- Secondary information.

Use bottom sheets for mobile contextual actions.

Avoid using modals for long, complex workflows.

## 7.7 Toast Notifications

Use toast notifications for:
- Successful actions.
- Errors.
- Background synchronisation results.
- Important application feedback.

Toasts should not interrupt critical workflows.

---

# 8. Module-Specific UI Guidelines

## 8.1 Dashboard

The dashboard should provide an immediate understanding of the business.

### Desktop

Use a grid-based layout.

Recommended sections:
- Welcome and business context.
- Quick actions.
- Key business metrics.
- Order overview.
- Upcoming deadlines.
- Financial summary.
- Inventory alerts.

### Mobile

Prioritise:
- Greeting.
- Quick actions.
- Active orders.
- Upcoming deadlines.
- Outstanding payments.

Avoid displaying too many statistics simultaneously.

## 8.2 Customers

Customer list should support:
- Search.
- Filtering.
- Sorting.
- Customer creation.
- Customer status.

Customer cards should display:
- Customer name.
- Phone number.
- Number of orders.
- Most recent activity.

Customer profile should use clearly organised sections or tabs:

- Overview.
- Measurements.
- Orders.
- Payments.
- Activity.

## 8.3 Measurements

Measurement entry should prioritise speed and accuracy.

Use grouped measurement sections.

Examples:
- Upper body.
- Lower body.
- Full body.
- Custom fields.

Use numeric inputs with clearly displayed units.

Allow quick switching between inches and centimetres.

Make it easy to retrieve existing measurements when creating orders.

Measurement sheets should have a clean printable layout.

## 8.4 Orders

The order list should support:
- List view.
- Status filters.
- Date filters.
- Search.
- Calendar view.

Order cards should prominently display:
- Order reference.
- Customer name.
- Garment type.
- Delivery date.
- Order status.
- Outstanding balance.

Order details should have distinct sections:

- Overview.
- Garments.
- Measurements.
- Production.
- Materials.
- Payments.
- Activity.

Production progress should be visually clear.

## 8.5 Inventory

Inventory should use a clean list or grid layout.

Display:
- Item name.
- Category.
- Available quantity.
- Unit.
- Stock status.
- Average cost.

Use clear visual warnings for low stock and out-of-stock items.

Stock adjustment forms should capture the reason for the adjustment.

## 8.6 Finance

Finance should prioritise legibility and accurate information.

Use clear financial summaries.

Display:
- Revenue.
- Expenses.
- Profit estimates.
- Outstanding balances.
- Recent transactions.

Use appropriate date filters.

All currency values should be consistently formatted according to the business currency.

## 8.7 Invoices

Invoices should use a professional document layout.

The invoice interface should include:
- Business identity.
- Customer information.
- Invoice number.
- Line items.
- Subtotal.
- Discounts.
- Tax.
- Total.
- Payment information.

Provide clear actions for:
- Download.
- Print.
- Share.
- Record payment.

The generated PDF should be suitable for both digital sharing and printing.

## 8.8 Team Management

Team management should use a clear member list.

Display:
- Name.
- Role.
- Contact information.
- Access status.
- Last activity where available.

Permissions should be presented in an understandable way.

---

# 9. Forms and Data Entry

## 9.1 General Principles

Forms should be easy to complete, especially on mobile.

Use:
- Clear labels.
- Logical field grouping.
- Inline validation.
- Helpful error messages.
- Appropriate defaults.
- Autosave where appropriate.

Avoid unnecessarily long forms.

## 9.2 Multi-Step Forms

Use multi-step forms for complex operations such as creating an order with multiple garments.

Provide:
- Progress indicators.
- Previous and next actions.
- Draft preservation.
- Validation at each step.
- Final review before submission.

## 9.3 Numeric Forms

Measurements, quantities and financial values should use appropriate numeric keyboards on mobile.

Ensure inputs support decimal values where necessary.

---

# 10. Empty, Loading and Error States

## 10.1 Empty States

Every major module should have a designed empty state.

Examples:

Customers:
"No customers yet. Add your first customer to get started."

Orders:
"No orders yet. Your next order starts here."

Inventory:
"Your inventory is empty. Start adding the materials you use."

Invoices:
"No invoices created yet."

Empty states should include a clear primary action.

## 10.2 Loading States

Use:
- Skeleton loaders.
- Inline loading indicators.
- Button loading states.
- Progress indicators for long-running operations.

Avoid unnecessary full-screen loading states.

## 10.3 Error States

Errors should explain:
- What happened.
- What the user can do.
- Whether their data has been saved.

Never display raw technical errors to users.

---

# 11. PWA-Specific Design

## 11.1 Installation Experience

Provide a contextual installation experience.

On supported browsers, users should be able to install goodtailors from within the application.

For iOS/iPadOS, provide instructions for adding the application to the Home Screen.

The installation prompt should not be intrusive.

## 11.2 Standalone Mode

When installed, the application should:
- Open without browser navigation controls.
- Use appropriate application icons.
- Use the configured theme colours.
- Respect device safe areas.
- Maintain a consistent navigation experience.

## 11.3 Offline UI

Offline state should be clearly communicated without disrupting normal use.

Recommended status indicators:

- Online.
- Offline.
- Syncing.
- Changes pending.
- Sync error.

The status indicator should be accessible from the application shell.

## 11.4 Offline Actions

Where supported, offline actions should feel identical to online actions.

When a user creates an order offline:
- Save the order locally.
- Show immediate confirmation.
- Mark the order as pending synchronisation.
- Synchronise automatically when connectivity returns.

Users should not need to understand technical synchronisation concepts.

## 11.5 Sync Feedback

Provide clear feedback for:
- Pending changes.
- Successful synchronisation.
- Failed synchronisation.
- Conflicts requiring attention.

Avoid repeatedly displaying disruptive notifications for routine background synchronisation.

## 11.6 Mobile Interaction

Support:
- Touch gestures where useful.
- Large enough touch targets.
- Sticky primary actions where appropriate.
- Keyboard-aware forms.
- Native share capabilities.
- Appropriate back navigation.

Avoid relying on hover interactions.

---

# 12. Accessibility

The application should aim for WCAG 2.2 AA compliance.

Requirements:
- Sufficient colour contrast.
- Keyboard accessibility.
- Visible focus states.
- Semantic HTML.
- Accessible form labels.
- Screen-reader support.
- Meaningful error announcements.
- Reduced-motion support.
- Touch targets of approximately 44px or larger.

Brand colours should not be used in combinations that compromise text readability.

---

# 13. Motion and Interaction

Animations should be subtle and functional.

Use motion to communicate:
- Navigation transitions.
- Dialog entry and exit.
- Toast notifications.
- Loading progress.
- State changes.
- Expandable sections.

Recommended duration:
- Micro-interactions: 120–180ms.
- Component transitions: 180–250ms.
- Larger transitions: 250–350ms.

Avoid unnecessary animation.

Respect the operating system's reduced-motion preference.

---

# 14. Icons and Visual Assets

Use a consistent outline icon system.

Recommended:
- Lucide React.

Icons should be:
- Simple.
- Consistent.
- Recognisable.
- Appropriately sized.

Avoid mixing multiple icon styles.

Use icons alongside text for important navigation and actions.

Do not use emoji as primary application icons.

---

# 15. Responsive Breakpoints

Recommended breakpoints:

| Breakpoint | Width | Layout |
|---|---:|---|
| Small mobile | 360px | Compact mobile |
| Mobile | 480px | Mobile |
| Tablet | 768px | Tablet |
| Desktop | 1024px | Desktop |
| Large desktop | 1280px | Expanded desktop |

The application should remain usable on narrow mobile screens.

Do not design exclusively around desktop widths.

---

# 16. Design System Implementation

## 16.1 Recommended Structure

```text
src/
├── components/
│   ├── ui/
│   │   ├── button.tsx
│   │   ├── input.tsx
│   │   ├── card.tsx
│   │   ├── dialog.tsx
│   │   ├── badge.tsx
│   │   ├── table.tsx
│   │   └── toast.tsx
│   ├── layout/
│   │   ├── sidebar.tsx
│   │   ├── mobile-nav.tsx
│   │   ├── header.tsx
│   │   └── app-shell.tsx
│   └── shared/
├── styles/
│   ├── globals.css
│   └── themes.css
└── lib/
    └── theme/
```

## 16.2 CSS Variables

Implement the colour system using CSS variables.

Example:

```css
:root {
  --brand-yellow: #FFCE5F;
  --brand-green: #8CC076;

  --background: #171717;
  --foreground: #F5F5F0;

  --surface: #202020;
  --surface-secondary: #292929;
  --surface-tertiary: #323232;

  --border: #3A3A3A;

  --primary: #FFCE5F;
  --primary-foreground: #171717;

  --secondary: #8CC076;
  --secondary-foreground: #171717;

  --font-heading: var(--font-fjalla-one);
  --font-body: var(--font-host-grotesk);

  color-scheme: dark;
}

[data-theme="light"] {
  --background: #FFFFFF;
  --foreground: #1D2321;

  --surface: #F8F9F6;
  --surface-secondary: #F0F3ED;
  --surface-tertiary: #E7ECE5;

  --border: #E1E7E0;

  --primary: #E9AE32;
  --primary-foreground: #1D2321;

  --secondary: #659D51;
  --secondary-foreground: #FFFFFF;

  color-scheme: light;
}

body {
  background: var(--background);
  color: var(--foreground);
  font-family: var(--font-body), sans-serif;
}

h1,
h2,
h3 {
  font-family: var(--font-heading), sans-serif;
  font-weight: 400;
}
```

## 16.3 Font Configuration

Use Next.js font optimisation.

```tsx
import { Fjalla_One, Host_Grotesk } from "next/font/google";

export const fjallaOne = Fjalla_One({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-fjalla-one",
  display: "swap",
});

export const hostGrotesk = Host_Grotesk({
  subsets: ["latin"],
  variable: "--font-host-grotesk",
  display: "swap",
});
```

Apply both font variables to the root application layout.

---

# 17. Design Acceptance Criteria

The design system is considered implemented when:

1. Dark mode is the default theme.
2. Light mode works consistently.
3. Both Google Fonts are correctly loaded.
4. All major components use the design tokens.
5. The application is fully responsive.
6. Desktop navigation is consistent.
7. Mobile navigation is touch-friendly.
8. Forms have consistent validation and feedback.
9. All major modules have empty, loading and error states.
10. PWA offline and synchronisation states are represented.
11. Colour contrast is accessible.
12. Components are reusable across modules.
13. The application maintains a consistent visual identity.

---

# 18. Final Design Direction

goodtailors should look and feel like a thoughtfully designed tool for people who take their craft and business seriously.

The dark theme should establish a distinctive visual identity, while yellow and green bring warmth, energy and clarity.

Fjalla One should provide the product's visual character through headings and important figures.

Host Grotesk should make the application comfortable to use throughout long working sessions.

The result should be a product that feels professional without being intimidating, modern without being complicated, and powerful without being overwhelming.

**goodtailors — Made for the business behind the craft.**