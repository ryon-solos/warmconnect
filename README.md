<p align="center">
  <img src="assets/icon.svg" width="72" height="72" alt="WarmConnect mark" />
</p>

<h1 align="center">WarmConnect</h1>

<p align="center"><strong>Together, We Make Winters Warmer.</strong></p>

<p align="center">
  A complete, responsive winter-relief platform demo for neighbours requesting help,
  donors, volunteers and relief organizers.
</p>

---

> **Demo workspace:** WarmConnect runs in clearly labelled local demo mode. Every person,
> campaign, contribution, purchase and delivery shown is fictional sample data stored in the
> browser. No real payments, advertisements, requests or assistance are processed.

## What is WarmConnect?

WarmConnect is an end-to-end community relief product—not a static landing page. It connects
people who need winter essentials with donors, volunteers and organizers, while keeping a
traceable record of money, purchases and deliveries.

The app includes:

- A warm, editorial public site with real navigation and working calls to action.
- A validated assistance-request flow with unique tracking IDs and status-only public tracking.
- A demo donation checkout for money and essential items, with campaign designation and receipts.
- An honest ad-to-support concept page with no live ads, no click rewards and clearly labelled estimates.
- A volunteer application flow with duplicate handling and account linking.
- Campaign discovery with search, category/status filters and campaign detail pages.
- A public transparency ledger with monthly charts, per-campaign breakdowns, published records and CSV exports.
- Community-member and organizer dashboards with role-protected routes.
- Organizer tools for requests, donations, expenditure, campaigns, volunteers, distributions and publishing.
- Persistent browser data, seeded demo records and a one-click reset.

## Tech stack

| Layer | Choice |
| --- | --- |
| UI | React 18 + TypeScript (strict) |
| Build | Vite 5 |
| Styling | Tailwind CSS 3, custom design tokens |
| Routing | React Router 6 |
| Icons | Lucide React |
| Charts | Recharts |
| Fonts | Fraunces (display) + Inter (body), via Fontsource |
| State | React context + typed store actions |
| Persistence | `localStorage` demo adapter (no backend bundled) |
| Payments | Clearly labelled simulated checkout |

## Quick start

Requirements: **Node.js 20+** and npm.

```bash
npm install
npm run dev
```

Open the URL printed by Vite (normally `http://localhost:5173`).

```bash
npm run build     # Type-check, then produce a production build in dist/
npm run preview   # Serve the production build locally
npm run lint      # TypeScript check only
```

## Demo accounts

Both seeded accounts use the same public demo password: `demo1234`.

| Role | Name | Email |
| --- | --- | --- |
| Community member | Maya Thompson | `donor@warmconnect.demo` |
| Organizer | Nadia Osei | `organizer@warmconnect.demo` |

The login screen also has one-click account fill buttons. You can register a new community
account; organizer access is intentionally restricted to the seeded organizer account.

### Reset the demo

Use **Reset demo data** in the demo banner or footer. This restores the original sample
records, clears everything added in the browser and signs you out.

## Product tour

### Public pages

| Route | What it does |
| --- | --- |
| `/` | Homepage: hero, impact snapshot, how it works, needs, campaigns, contribution routes, transparency preview and volunteer invitation. |
| `/request-help` | Private assistance form with validation, category selection, urgency and confirmation. |
| `/track` and `/track/:requestId` | Status-only request tracking. Contact details, address and the personal description are never shown publicly. |
| `/campaigns` | Search and filter active, completed or paused campaigns. |
| `/campaigns/:campaignId` | Campaign story, target progress, essentials and direct donate/volunteer actions. |
| `/donate` | Contribution details: amount or in-kind items, campaign selection, purpose and donor details. Monetary gifts continue to `/payment`; item pledges are recorded as a pledge. |
| `/payment` | Checkout with selectable payment methods (card, wallet, bank transfer, PayPal and, in live mode, Alipay/WeChat Pay), amount review, authorization step and a receipt with a reference. |
| `/ad-support` | Transparent explanation of the ad-to-support model, the labelled sponsored placement (Google AdSense when configured), and a plain statement of what is actually live. |
| `/volunteer` | Role selection, availability, validated application and confirmation state. |
| `/transparency` | Public ledger, financial summary, monthly charts, campaign breakdown, published records, verification disclosure and CSV reports. |
| `/login`, `/register` | Demo authentication with redirect support. |

### Community member dashboard

Protected by `RequireAuth`:

- Overview of open requests, giving, volunteer status and supported campaigns.
- Own assistance requests, status timeline and public tracking links.
- Donation history, receipts and supported campaigns.
- Volunteer application status and profile.
- Profile updates, data export and demo-account information.

### Organizer workspace

Protected by `RequireOrganizer`. Every organizer mutation is *also* checked in the data layer,
so bypassing the URL or UI does not grant write access.

- **Overview:** review queue, financial position, pending volunteers, campaign snapshot and audit activity.
- **Requests:** search/filter/sort, contact details, status changes with timeline notes, volunteer assignment and private internal notes.
- **Donations:** monetary and in-kind records, publication state, expenditure entries with receipt references and CSV exports.
- **Campaigns:** create, edit, pause, resume and close campaigns; progress is always derived from recorded donations.
- **Volunteers:** application review, approval/decline, availability, assignment context and private notes.
- **Distributions:** record item-level deliveries linked to requests, campaigns and volunteers; proof reference required before publishing or verifying.
- **Transparency:** publication checklist, unpublished-record queues, publication toggles, verification disclosure and a complete audit trail with CSV export.

## How the demo data fits together

The seed is intentionally internally consistent:

| Measure | Seeded baseline |
| --- | ---: |
| Recorded contributions | **$42,350** |
| Published expenditure | **$35,200** |
| Remaining funds | **$7,150** |
| Essential items purchased | **2,630** |
| Essential items distributed | **2,457** |
| Requests fulfilled | **6** |
| Active campaigns | **4** |

These are *not hardcoded public statistics*. Campaign progress, totals, remaining funds,
fulfilled-request counts and chart series are calculated from the stored records. When you add a
donation or expenditure in the demo, the applicable figures update.

All records are labelled as demo/sample data. The organizer profile is explicitly
`demo`—not verified. The transparency page explains what that status means.

### Record model

- **Requests** carry a human-readable ID (`WC-…`), categories, urgency, status history, private
  contact details, internal notes, optional assignment and publication state.
- **Donations** store donor identity, amount or in-kind items, campaign designation, purpose,
  status and audit/publication metadata. A demo checkout never contacts a payment provider.
- **Expenditures** store vendor, amount, category, purchase date, optional item/quantity and a
  required receipt reference before public disclosure.
- **Distributions** store item lines, location, date, proof reference, optional request/campaign/
  volunteer links and publication state.
- **Activity events** feed the audit trail and only published events appear on the public ledger.

## Privacy and access

- Public tracking exposes status and non-identifying request metadata only.
- Public ledgers mask donor names and exclude email addresses, phone numbers, addresses, personal
  descriptions and organizer-only notes.
- Organizer views can display contact details because coordinators need them to deliver help; this
  is stated in the UI.
- Route guards protect dashboard pages, and store-level guards protect organizer mutations.
- Demo passwords are hashed in the browser with SHA-256 and a demo-only pepper. This is
  **not** production authentication.
- No credentials, API keys or payment secrets are hardcoded in the source.

## Architecture

```text
src/
├── components/
│   ├── domain/          Campaign cards/art, status badges, request timeline
│   ├── illustrations/   Bespoke winter hero artwork
│   ├── layout/          Navbar, footer, shells, guards, demo banner/reset
│   └── ui/              Buttons, fields, cards, modal, badges, progress, etc.
├── context/             Store + toast providers
├── lib/                 Constants, selectors, seed, storage, hashing, utilities
├── pages/
│   ├── dashboard/       Community member pages
│   └── organizer/       Organizer pages
├── types/               Shared domain types
├── App.tsx              Routes and error boundary
├── index.css            Tailwind layers and shared utilities
└── main.tsx             Application entry point
```

Design direction: warm off-white canvas, deep navy ink, ember orange accents, ice-blue and
pine-green supporting tones, rounded cards, restrained shadows and Fraunces display type.
Layouts adapt from mobile through wide desktop; tables become stacked cards and the navigation
becomes a full-height mobile menu.

## Environment and optional Supabase

Copy `.env.example` to `.env` only if you want to document optional integrations:

```bash
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
```

No Supabase project is bundled or required. `src/lib/supabase.ts` exposes a configuration check,
but **this build intentionally uses the local demo adapter** in `src/context/StoreContext.tsx`.
To add real persistence, replace the storage layer with Supabase auth/database calls while keeping
the domain types and page components. Never expose a service-role key in a Vite app.
### Payments (`/payment`)

The checkout works end to end with two adapters behind one interface
(`src/lib/paymentTypes.ts`, `src/lib/paymentAdapters.ts`):

| Adapter | When it is used | What happens |
| --- | --- | --- |
| `demoAdapter` | Default (`VITE_DEPLOYMENT_MODE` unset or `demo`) | Simulates a provider response locally, records the contribution as `completed` (or `pending` for bank transfer) and produces a receipt. No network call and no card data. |
| `hostedAdapter` | `VITE_DEPLOYMENT_MODE=live` **and** provider, public key and endpoint are set | POSTs the payment intent to `VITE_PAYMENT_ENDPOINT`, which creates the session with the provider's secret key and returns `{ status, id }`. |

```bash
VITE_DEPLOYMENT_MODE=live
VITE_PAYMENT_PROVIDER=stripe      # stripe | paypal | adyen | razorpay
VITE_PAYMENT_PUBLIC_KEY=pk_live_… # publishable key only
VITE_PAYMENT_ENDPOINT=https://api.example.org/checkout/create
```

Rules the prototype deliberately keeps:

- **No card fields are rendered here.** Live mode hands control to the provider's hosted checkout; the secret key and webhook verification live on the server.
- **Nothing is recorded as paid without a provider answer.** `failed` outcomes show an error and create no record; `pending` never counts toward campaign totals, because totals include only `completed` monetary donations.
- **Receipts stay honest.** Demo receipts say “Test payment — no charge”; live receipts say “Keep this receipt”.
- A server implementation must verify the provider webhook before marking a donation `completed`; the client response alone is not proof of payment.

### Google AdSense

The homepage hero has a third action, **Support via a sponsor**, which opens `/ad-support`. A
labelled sponsored placement (`src/components/domain/AdSlot.tsx`) renders there and as a banner
just below the hero impact snapshot.

Ads are requested only when **all** of these are set at build time:

```bash
VITE_ADSENSE_CLIENT=ca-pub-1234567890123456   # publisher id from AdSense
VITE_ADSENSE_SLOT=1234567890                  # ad unit (slot) id
VITE_ADS_ENABLED=true
```

Without them the component shows a clearly labelled illustrative placement and `/ad-support` says
plainly that no ad network is connected. Neither state estimates earnings.

Going live also needs:

1. **An approved account** — apply at AdSense; a demo site is not enough on its own.
2. **`ads.txt`** — add one line to `public/ads.txt` (the publisher id without `ca-`):
   `google.com, pub-XXXXXXXXXXXXXXXX, DIRECT, f08c47fec0942fa0`. The shipped file keeps the line
   commented out so the repository never claims a publisher it does not have.
3. **A consent management platform** — ads load only after the visitor answers the on-page privacy
   choice (`src/components/domain/AdConsentBanner.tsx`, stored in `localStorage` under
   `warmconnect.ads-consent.v1`). Production traffic in the EEA, UK or Switzerland needs a
   Google-certified CMP; `VITE_ADS_CONSENT_DEFAULT=granted` exists for AdSense test mode only.
4. **Policy compliance** — no rewarded or forced views, no countdowns or auto-refresh, no ad unit
   that looks like a donate button. The layout keeps one labelled banner plus one labelled in-page
   unit, and nothing counts views or clicks.

server-side payment provider and verified webhooks; no card data should pass through this client.

### Supabase integration notes

The domain types in `src/types/index.ts` map naturally to relational tables:

| Table | Core columns |
| --- | --- |
| `profiles` | `id`, `name`, `email`, `phone`, `city`, `role` |
| `organizations` | `id`, `name`, `status`, `location`, `contact_email`, `registration_id`, `audit_note` |
| `campaigns` | `id`, `title`, `description`, `category`, `status`, `target`, `closes_on`, `published` |
| `assistance_requests` | `id`, `reference`, `user_id`, `categories`, `urgency`, `people_count`, contact fields, `status`, `published` |
| `request_events` | `request_id`, `status`, `note`, `created_at` |
| `donations` | `id`, `reference`, `user_id`, `campaign_id`, `kind`, `amount`, `items`, `status`, `published` |
| `expenditures` | `id`, `campaign_id`, `amount`, `category`, `vendor`, `receipt_ref`, `published` |
| `distributions` | `id`, `request_id`, `campaign_id`, `volunteer_id`, `items`, `proof_ref`, `status`, `published` |
| `volunteers` | `id`, `user_id`, `name`, `email`, `activity`, `availability`, `status`, `notes` |
| `activity_events` | `id`, `actor`, `action`, `detail`, `created_at`, `published` |

Production rules should include row-level security for organizer-only writes, server-side
validation of every mutation, and separate public views that omit contact details and notes.
Never rely on the client route guard for authorization.

## Deployment

`npm run build` outputs static files to `dist/`. The repository includes a
`netlify.toml` configured for Netlify:

| Setting | Value |
| --- | --- |
| Build command | `npm run build` |
| Publish directory | `dist` |
| Node version | `20` |
| SPA fallback | `/*` → `/index.html` (200) |

If the site is connected to this Git repository, pushing the repository or triggering a deploy in
Netlify is enough. No environment variables are required for the local demo build. The free
hosting plan is sufficient because the app is fully static.

**Important:** each visitor gets their own browser-local demo data and sign-in session. Netlify
does not provide a shared database, so requests and donations made by one visitor are not visible
to another. To add shared production data, implement the Supabase persistence layer described
above and deploy the corresponding backend rules.

For other static hosts, configure the same build command, publish directory and SPA fallback. On
Vercel, use the default Vite preset with SPA fallback.

## Demo limitations

- Data is local to one browser profile; clearing site data or resetting removes changes.
- No email, SMS, push notifications or real-world fulfilment occur.
- No payment processor, ad network or verification registry is connected by default. The
  `/payment` page runs the labelled test adapter unless live payment variables are set, and the
  sponsored placement is illustrative unless AdSense variables are set.
- No ad revenue figure is displayed anywhere; the workspace never estimates or fabricates earnings.
- Organizer verification is demonstration metadata, not an accreditation.
- CSV reports are generated in the browser from the local records.

## Quality checks

The production build is type-checked and succeeds with:

```bash
npm run build
```

The demo has been exercised across the public pages, both dashboards and the main organizer
workflows, including validation, request tracking privacy, protected-route redirects, demo reset,
status updates, expenditure and distribution creation, campaign creation and publication toggles.
