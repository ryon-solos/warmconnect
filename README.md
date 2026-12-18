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
- Universal search (`⌘K` / `Ctrl+K` or `/`) in both dashboards with permission-filtered results and quick actions.
- Organizer tools for requests, donations, expenditure, campaigns, volunteers, distributions and publishing.
- An automation engine that alerts the nearest suitable volunteers when a request is approved, screens every volunteer UPI payout for misuse signals and routes approvals into a notification centre.
- A focused field companion at `/companion` showing only notifications and approvals, plus an installable Android APK wrapper with native notifications and UPI intents.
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
| Fonts | Source Sans 3 (UI) + Fraunces (donation heading) + IBM Plex Mono, via Fontsource |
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
| `/ad-support` | Transparent explanation of the ad-to-support model, the working sample sponsored placement, and a plain statement of what is actually live. |
| `/volunteer` | Role selection, availability, validated application and confirmation state. |
| `/transparency` | Public ledger, financial summary, monthly charts, campaign breakdown, published records, verification disclosure and CSV reports. |
| `/login`, `/register` | Demo authentication with redirect support. |
| `/companion` | Field companion app: demo quick-login for volunteer or organizer, showing only notifications and approvals, UPI payout requests/payments and the Android APK download. |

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

- **Overview:** review queue, financial position, pending volunteers, campaign snapshot, automation/misuse-watch summary card and audit activity.
- **Requests:** search/filter/sort, contact details, status changes with timeline notes, volunteer assignment and private internal notes. Search links land with `?q=` prefilled.
- **Contributions & spending:** monetary and in-kind records, publication state, expenditure entries with receipt references, CSV exports and a callout linking to volunteer UPI payout records.
- **Campaigns:** create, edit, pause, resume and close campaigns; progress is always derived from recorded donations.
- **Volunteers:** application review, approval/decline, availability, assignment context and private notes.
- **Distributions:** record item-level deliveries linked to requests, campaigns and volunteers; proof reference required before publishing or verifying.
- **Automation & payouts:** nearby-dispatch settings, risk thresholds, UPI payout review queue with automated risk reasons, dispatches log, automation activity log, payout CSV export and receipt-backed fund guardrails.
- **Transparency:** publication checklist, unpublished-record queues, publication toggles, verification disclosure and a complete audit trail with CSV export.

A notification bell in every dashboard top bar shows unread automation alerts, dispatch invites and approval/risk items. Actions such as accepting a dispatch, approving a volunteer, approving/rejecting a payout and recording a UPI payment can be completed inline.

### Automation and volunteer UPI payouts

The deterministic demo automation engine lives in `src/lib/automation.ts` and runs after every
store mutation (and on load), so derived alerts stay in sync without duplicate records.

- **Nearby dispatch:** approved unassigned requests are geocoded with `src/lib/geo.ts` (demo
  coordinates for the seeded service areas) and matched by distance, volunteer activity,
  availability, status and current workload. Up to three best-matched volunteers are alerted;
  the first to accept is assigned and the other invites expire automatically. Declined/expired
  volunteers are skipped on the next pass.
- **Misuse screening:** each volunteer UPI payout request is scored against rules including
  invalid UPI ID format, single-payment and unusually large limits, insufficient campaign
  balance, missing/closed/mismatched linked requests, inactive campaigns, vague purpose,
  miscellaneous category, missing receipt reference, duplicate payout within 72 hours, shared
  UPI IDs across volunteers, payout velocity, first-time payee and off-hours requests. Scores at
  or above the organizer threshold are held as `flagged` until reviewed.
- **Organizer approval & UPI payment:** approved payouts reserve campaign budget. The volunteer
  (in the companion app or community dashboard) or the organizer can open the UPI app / copy a
  `upi://pay` link, then record the transaction reference. Recording payment creates a linked
  expenditure (published to the public ledger only when a receipt reference exists), writes an
  audit event and notifies both sides. Every payout record, including volunteer-submitted ones,
  stays visible to organizers with search, filtering and CSV export.
- **Fund guardrails ("better ways to spend funded money"):** restricted, receipt-backed,
  category-tagged payouts tied to a campaign/request; escrow-style budget holds on submission;
  maker-checker approval before money moves; automatic anomaly flags; and a reconciled
  expenditure record for every paid payout. This avoids handing volunteers unrestricted cash.

All UPI actions are simulated in the browser demo: no real money moves. On supported Android
devices (or the field APK) the `upi://pay` intent is handed to an installed UPI app; the demo
still relies on the user entering the transaction reference and does not verify settlement with
a bank or PSP.

## How the demo data fits together

The seed is intentionally internally consistent:

| Measure | Seeded baseline |
| --- | ---: |
| Recorded contributions | **$42,350** |
| Published expenditure | **$35,320** |
| Remaining funds | **$7,030** |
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
- **Fund payments** store the volunteer, campaign/request link, payee name and UPI ID, amount, category, purpose, receipt reference, risk score/reasons, review/approval and UPI transaction reference, plus the linked expenditure ID.
- **Dispatches** record automated nearby matches (request, volunteer, distance, match score, reason, status and timestamps).
- **Automation settings** store the enable switches, match radius, single-payment limit and risk threshold. **Notifications** store audience, recipient, kind, priority, action, entity link and read state.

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
│   ├── domain/          Campaign cards/art, status badges, request timeline, payout form, UPI modal
│   ├── illustrations/   Bespoke winter hero artwork
│   ├── layout/          Navbar, sidebar/topbar, notification center, shells, guards, demo banner/reset
│   ├── search/          Universal command-palette search
│   └── ui/              Buttons, fields, cards, modal, badges, progress, etc.
├── context/             Store (with automation-wrapped mutations) + toast providers
├── lib/                 Constants, selectors, seed, storage, automation, geo, UPI bridge, search,
│                        notifications, hashing, utilities
├── pages/
│   ├── dashboard/       Community member pages
│   ├── organizer/       Organizer pages (incl. Automation & payouts)
│   └── CompanionPage.tsx  Field companion (notifications + approvals only)
├── types/               Shared domain types
├── App.tsx              Routes and error boundary
├── index.css            Tailwind layers and shared utilities
└── main.tsx             Application entry point
```

Design direction: white/off-white canvas, dark forest green primary (`pine-700`), ember orange
accents, soft borders, bold sans headings with Fraunces reserved for the donation heading.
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

### Sample sponsored placement

The homepage hero has a third action, **Support via a sponsor**, which opens `/ad-support`. A
working sample ad (`src/components/domain/AdSlot.tsx`) renders there and as a banner just below the
hero impact snapshot.

It is deliberately self-contained:

- **A simple illustrated image.** `src/components/illustrations/DemoAdArt.tsx` draws the creative
  inline as SVG, so there is no image hosting and it stays sharp at every size.
- **A real click-through.** Clicking opens `DemoPartnerPage` — a sample advertiser page for a
  fictional partner (Northline Coffee Roasters) that states plainly that nothing is for sale.
- **No network of any kind.** No AdSense script, cookie, pixel or bid. Nothing is tracked, nothing
  is measured and no revenue is generated or estimated anywhere in the app.
- **Always labelled.** Every instance carries a `Sponsored` label and a `Sample ad` marker.

The `/ad-support` page states the same thing in plain language: the ad is a static sample, no
advertising network is connected, and no sponsor has paid anything.

Connecting a real ad network later is a deliberate step, not a config flag: you would add the
network's script, a consent management platform, an approved publisher account and an `ads.txt`
entry — none of which this build ships.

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

### Android field companion (APK)

`/companion` is a stripped-back mobile shell that shows only **Notifications** and **Approvals**:

- Volunteers get nearby dispatch invites (accept/decline), approved payouts to send via UPI, a
  restricted fund-request form and their own payout records.
- Organizers get a fast approval/risk inbox and approval queues for fund payouts, volunteer
  applications and assistance requests.
- Demo quick-login buttons sign in as Maya (volunteer) or Nadia (organizer) without navigating
  the full dashboards.

The Android wrapper under `android/` loads `https://ryon-solos.github.io/warmconnect/companion`
in a WebView and exposes `window.AndroidField` with:

- `notify(title, body)` — native Android notification that opens the companion.
- `openUpi(uri)` — launches the device's UPI app for a `upi://pay?...` intent (shows a toast if
  none is installed).

The prebuilt, signed demo APK is committed at `public/downloads/WarmConnectField.apk` and served
from GitHub Pages at `/warmconnect/downloads/WarmConnectField.apk`. To rebuild without Gradle
using JDK 17 and Android SDK Platform 34 / Build-Tools 34.0.0:

```bash
JAVA_HOME=/path/to/jdk17 ANDROID_HOME=/path/to/android-sdk ./android/scripts/build.sh
```

See `android/README.md` for details. The keystore at `android/field-demo.keystore` is a public
demo key (password `warmconnect`) — never use it for a production release. A web app manifest
and icons are also included so the companion can be installed as a PWA from a mobile browser.

## Deployment

`npm run build` outputs static files to `dist/`. GitHub Pages deployment is automated by
`.github/workflows/deploy.yml` with `VITE_BASE=/warmconnect/` and an SPA `404.html` fallback.
The repository also includes a `netlify.toml` configured for Netlify:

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
- No email, SMS or real-world fulfilment occur. In-app notifications are stored locally and shown
  in the notification centre/companion; the Android wrapper can mirror new companion alerts as
  native device notifications, but no remote push service is connected.
- No payment processor, UPI settlement, ad network or verification registry is connected. The
  `/payment` page runs the labelled test adapter unless live payment variables are set, the
  sponsored placement is a static sample image that earns nothing, and volunteer UPI payouts are
  simulated locally (the Android app can hand a `upi://pay` intent to an installed UPI app, but
  settlement is not verified).
- No ad revenue figure is displayed anywhere; the workspace never estimates or fabricates earnings.
- Organizer verification is demonstration metadata, not an accreditation.
- CSV reports are generated in the browser from the local records.

## Quality checks

The production build is type-checked and succeeds with:

```bash
npm run build
```

The demo has been exercised across the public pages, both dashboards, the field companion and the
main organizer workflows, including validation, request tracking privacy, protected-route
redirects, demo reset, universal search, automated dispatch, payout risk screening and approval,
UPI payment recording with ledger sync, status updates, expenditure and distribution creation,
campaign creation and publication toggles.
