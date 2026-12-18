<p align="center">
  <img src="assets/icon.svg" width="72" height="72" alt="WarmConnect mark" />
</p>

<h1 align="center">WarmConnect</h1>

<p align="center"><strong>Organizer-led winter relief, funded transparently.</strong></p>

<p align="center">
  A complete, responsive v3 demo for donors, campaign organizers, prepaid advertisers and the
  WarmConnect review team — with campaign-scoped volunteering, private campaign pools, a Direct
  Fund, and watch-to-donate sponsor placements.
</p>

---

> **Demo workspace:** WarmConnect runs in clearly labelled local demo mode. Every person,
> campaign, donation, expense, ad view, grant and message shown is fictional sample data stored in
> the browser. No real payments, advertisements, grants or video calls are processed.

## What is WarmConnect?

WarmConnect v3 is an end-to-end community relief product built around **organizer-led campaigns**.
Organizers run specific campaigns for their own communities; donors choose a campaign or the
WarmConnect Direct Fund; advertisers prepay for qualified views that fund a chosen campaign pool or
the Direct Fund; and the WarmConnect team approves organizers, reviews ad creatives and records
Direct Fund grants.

The app includes:

- A warm, editorial public site with working navigation and calls to action.
- Campaign discovery with search, category/status filters and detailed campaign pages.
- Campaign-scoped **Apply as a volunteer** forms routed to each campaign's head organizer (no
  global volunteer pool, ranks, dispatch or assistance-request tracking).
- A demo checkout for **campaign gifts** (5% platform fee, 95% to that campaign's private pool)
  and **Direct Fund gifts** (15% fee, 85% to the fund), with clear fee breakdowns and receipts.
- A **private campaign pool ledger** where each head organizer records expenses and publishes
  receipt-backed records to the public transparency ledger.
- A **prepaid advertiser marketplace**: wallet top-ups, hard-capped ad pools, creative review,
  watch-to-donate placements on campaign pages and the homepage, CPV billing on qualified views,
  pacing based on daily budget, and exportable daily statements.
- An **organizer application portal** where applicants apply publicly and WarmConnect admin staff
  schedule video calls, send follow-up emails, approve (creating an organizer login) or decline.
- A public **transparency ledger** with fee rules, monthly charts, published expenses, ad funding,
  Direct Fund grants and CSV exports.
- Role-protected workspaces for four roles: supporter/donor, organizer, advertiser and admin —
  with role-specific navigation, notifications, universal search and permission checks enforced in
  the data layer.
- A focused **organizer field companion** at `/companion`, plus an installable Android APK wrapper
  and PWA support.

### What changed from v2

The v2 public “find help” request form and tracking, standalone volunteer programme/ranks/dispatch,
UPI payout flows, automation engine and static sample ad concept have been **removed**. They are
replaced by organizer-led campaigns, campaign-scoped volunteer applications, private campaign
pools, Direct Fund grants and the prepaid advertiser marketplace described below. See
[`docs/V3-SPEC.md`](docs/V3-SPEC.md) for the full v3 specification.

## Money rules

Every fee and split is shown before checkout or on a completed ad view, and all figures in the
demo are sample records.

| Flow | Recipient share | Platform share | Notes |
| --- | --- | --- | --- |
| Campaign donation | **95%** → that campaign's private pool | **5%** | Donor picks a specific campaign. |
| Direct Fund donation | **85%** → WarmConnect Direct Fund | **15%** | Direct Fund grants go to vetted organizations via admin. |
| Campaign ad view | **97%** → that campaign's private pool | **3%** | Credited per qualified view. |
| Homepage / Direct ad view | **97%** → WarmConnect Direct Fund | **3%** | Separate from campaign ad revenue. |

## Prepaid watch-to-donate ads

The advertiser portal at `/advertiser` runs a clearly simulated marketplace:

1. **Prepaid wallet → funded pool.** Advertisers top up a simulated wallet (minimum $10), then
   fund an ad pool for an active campaign or the Direct Fund (minimum $10 budget, CPV $0.05–$10,
   future end date). The full pool budget moves out of the wallet immediately and is a **hard
   cap** — no view is ever billed past it. Pools can be topped up from the wallet, paused or
   resumed.
2. **One creative per pool.** Advertisers submit a headline, body copy, call to action and
   destination URL for a pool. WarmConnect admin reviews every creative in `/admin/ad-review` and
   approves or rejects it with a note; rejected creatives can be re-reviewed. Only active
   creatives on active pools can serve.
3. **Watch-to-donate placements.** “Watch ad” buttons appear on campaign cards, campaign detail
   pages and homepage/Direct Fund placements. Campaign placements serve the eligible campaign pool
   with the highest daily view pace; homepage placements serve approved Direct Fund pools.
4. **Qualified view.** A view counts and is billed only after at least **10 simulated watched
   seconds** (the in-feed-style CPV threshold). The demo player runs at **4× speed**, and the
   completed view screen shows exactly how much of the CPV went to the campaign pool or Direct
   Fund (97%) and to WarmConnect (3%). Each qualified view bills the pool's CPV once; a spending
   cap marks the pool completed.
5. **Meta-informed pacing.** For each pool,
   `dailyBudget = remainingBudget ÷ daysRemaining`,
   `dailyViewTarget = floor(dailyBudget ÷ cpv)`, and creative runtime is
   `clamp(15 + dailyBudget / 10, 15, 30)` seconds. Larger budgets therefore scale daily view
   targets, serving priority and runtime. The UI also shows a 25% flexible daily ceiling for
   context, while the pool's prepaid total remains the hard stop.
6. **Reporting.** Advertisers get overview charts, pool pacing and hard-cap cards, and one row per
   pool per UTC day with qualified views, spend, recipient share and platform share, exportable as
   CSV. Campaign pool ad revenue is credited to the campaign's pool ledger as published
   `ad_revenue` entries; Direct Fund ad funding is derived from homepage/direct views.

## Organizers, campaigns and volunteers

- **Organizer onboarding:** applicants submit `/organizers/apply`. WarmConnect admin sees the
  queue in `/admin/organizer-applications`, can mark in review, schedule a video call (demo
  date/time), record a follow-up email, approve or decline. Approving creates a new organizer
  account for the applicant's email using the demo password `demo1234`; the organizer can then
  sign in and create campaigns.
- **Campaigns:** head organizers create, edit, pause, resume and close their own campaigns, and
  post updates that appear on the public campaign page. Ownership is checked in the store for
  every organizer mutation.
- **Campaign-scoped volunteering:** every campaign card and detail page has an apply form for
  that campaign. Applications are routed to that campaign's head organizer, who approves or
  declines with a note from the organizer workspace or the field companion. Applicants can track
  their own applications in the donor dashboard. Duplicate open/approved applications for the same
  campaign are blocked.
- **Private campaign pool:** each campaign has its own private money pool credited with 95% of
  campaign donations and 97% of campaign-targeted ad revenue. Its head organizer records expenses
  with description, vendor, amount, category, optional receipt reference and publication state.
  Expenses cannot exceed the available balance; publishing requires a receipt reference.
  Published expenses appear in the public transparency ledger; unpublished pool records stay
  visible only to the campaign's organizer.
- **Direct Fund:** donations (85% net) and homepage ad revenue (97%) build the fund. Admin records
  grants to active vetted organizations, limited to the available balance; grants and published
  campaign expenses appear in transparency.

## Demo accounts

All four seeded accounts use the same public demo password: **`demo1234`**. The login screen has
one-click fill buttons for each account.

| Role | Name | Email | Workspace |
| --- | --- | --- | --- |
| Supporter / donor | Maya Thompson | `donor@warmconnect.demo` | `/dashboard` |
| Organizer | Nadia Osei | `organizer@warmconnect.demo` | `/organizer` |
| Advertiser | Daniel Reyes (Hearth & Home Energy) | `advertiser@warmconnect.demo` | `/advertiser` |
| WarmConnect admin | Priya Shah | `admin@warmconnect.demo` | `/admin` |

An additional seeded organizer account exists for multi-organizer data:
`tomasz@warmsteps.demo` (Tomasz Nowak, `usr-organizer-2`). Visitors can also register a supporter
or advertiser account at `/register`, or apply as an organizer at `/organizers/apply`.

### Reset the demo

Use **Reset demo data** in the demo banner, footer or donor settings. A confirmation dialog lets
you keep changes or reset. Resetting restores the original v3 seed, clears anything added in this
browser and signs you out.

### Storage version

The workspace is stored in `localStorage` under the existing key `warmconnect.demo.v1` with
`DatabaseState.version = 3`. Older v1/v2 workspaces are **not migrated** — removed entities
(assistance requests, standalone volunteers, dispatches, UPI payouts, static ad concept) have no
v3 equivalent, so an older workspace is replaced by a fresh v3 seed on load.

## Product tour

### Public pages

| Route | What it does |
| --- | --- |
| `/` | Homepage: hero, impact snapshot, featured campaigns, Direct Fund and watch-to-donate sponsor placement, how it works and transparency preview. |
| `/campaigns` | Search and filter active, paused or completed campaigns; each card has donate and “Watch ad” actions. |
| `/campaigns/:campaignId` | Campaign story, target progress, essentials, updates, donate and campaign-scoped volunteer application form. |
| `/donate` | Donation form for a chosen campaign or the Direct Fund with amount, donor details, fee preview and consent before payment. |
| `/payment` | Simulated checkout with payment method selection, fee breakdown (5%/95% campaign or 15%/85% Direct Fund), authorization and receipt. |
| `/direct-fund` | Direct Fund explainer, 85%/15% rules, vetted-organization grants summary and donation CTA. |
| `/advertise` | Advertiser guide: prepaid model, qualified-view definition, 97/3 splits, pacing formula, policy notes and portal login CTA. |
| `/organizers/apply` | Public organization/campaign organizer application form with validation and confirmation. |
| `/transparency` | Public ledger, fee rules, monthly impact chart, campaign pool/expense summaries, Direct Fund grants, published activity, verification disclosure and CSV exports. |
| `/login`, `/register` | Demo authentication with redirect support; supporter and advertiser self-registration. |
| `/companion` | Organizer field kit (outside the public layout): alerts, campaign-scoped volunteer review, pool pulse and APK download. |

### Supporter dashboard (`/dashboard`)

Protected for the `donor` role:

- **Overview:** contribution totals, campaigns backed, Direct Fund gifts, volunteer application
  counts, recent contributions and supported campaigns.
- **Contributions (`/dashboard/donations`):** donation history with fee/net breakdown and
  receipts.
- **Supported campaigns (`/dashboard/campaigns`):** campaigns the supporter has backed.
- **Volunteer applications (`/dashboard/volunteer`):** campaign-scoped applications and their
  review status/notes.
- **Settings (`/dashboard/settings`):** profile updates, data export and demo reset.

### Organizer workspace (`/organizer`)

Protected for the `organizer` role; ownership of campaigns is checked in the store:

- **Overview:** campaign snapshot, private pool totals, pending volunteer applications and recent
  activity.
- **Campaigns (`/organizer/campaigns`):** create, edit, pause, resume, close and publish
  campaigns; open the campaign workspace.
- **Campaign detail (`/organizer/campaigns/:campaignId`):** edit campaign details and post
  supporter updates.
- **Pool (`/organizer/pool`):** private pool ledger per campaign, record expenses with
  receipt/publication rules, publish/unpublish receipt-backed expenses.
- **Contributions (`/organizer/contributions`):** campaign donation records with fee/net splits
  and CSV export.
- **Volunteer applications (`/organizer/volunteer-applications`):** review, approve or decline
  applications for the organizer's own campaigns with notes.
- **Transparency (`/organizer/transparency`):** publication checklist and published-record
  overview.

### Advertiser portal (`/advertiser`)

Protected for the `advertiser` role:

- **Overview:** wallet, pool and performance summary with quick links.
- **Ad pools (`/advertiser/pools`):** fund pools, top up, pause/resume, inspect pacing, daily view
  targets, runtime and hard caps.
- **Ad creatives (`/advertiser/ads`):** submit one creative per pool; see review status, reviewer
  notes and serving copy.
- **Reporting (`/advertiser/reporting`):** qualified views, prepaid spend, 97/3 split totals,
  charts, pacing table and daily statements with CSV download.
- **Prepaid wallet (`/advertiser/wallet`):** simulated top-ups and every wallet entry.

### WarmConnect admin (`/admin`)

Protected for the `admin` role:

- **Overview:** review queues and platform snapshot.
- **Organizer applications (`/admin/organizer-applications`):** filter/search applications, mark
  in review, schedule a video call, send/record a follow-up email, approve (creates organizer
  account) or decline.
- **Ad review (`/admin/ad-review`):** filter/search creatives, approve & serve or reject with a
  note, and re-review rejected creatives.
- **Direct Fund (`/admin/direct-fund`):** fund summary and record grants to active vetted
  organizations, with balance guardrails.

### Field companion (`/companion`)

A stripped-back mobile organizer field kit, outside `PublicLayout`:

- **Signed out:** “Continue as organizer (demo)” quick login and APK download link.
- **Non-organizer notice:** donors, advertisers and admins are told the field kit is for head
  organizers and can return to companion sign in.
- **Inbox / Volunteers / Campaigns tabs:** organizer alerts with mark-all-read, campaign-scoped
  volunteer applications with approve/decline modal, and campaign pool balances/alerts.
- Organizer sessions persist locally; the Android wrapper mirrors new companion alerts as native
  device notifications via `window.AndroidField.notify`.

## Quick start

Requirements: **Node.js 20+** (see `.nvmrc`) and npm.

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

## Tech stack

| Layer | Choice |
| --- | --- |
| UI | React 18 + TypeScript (strict) |
| Build | Vite 5 |
| Styling | Tailwind CSS 3, custom design tokens |
| Routing | React Router 6 |
| Icons | Lucide React |
| Charts | Recharts |
| Fonts | Source Sans 3 (UI) + Fraunces (display) + IBM Plex Mono, via Fontsource |
| State | React context + typed store actions with `Result<T>` errors |
| Persistence | `localStorage` demo adapter (no backend bundled) |
| Payments & ads | Clearly labelled simulated checkout and ad delivery |

## How the demo data fits together

The v3 seed is internally consistent and all public figures are calculated from stored records —
nothing is a hardcoded dashboard number. Fresh-seed baseline:

| Measure | Seeded baseline |
| --- | ---: |
| Total contributions | **$6,245** ($4,120 campaigns · $2,125 Direct Fund) |
| Qualified ad views | **946** |
| Prepaid ad spend | **$740.85** |
| Ad funding to recipients (97%) | **$718.62** |
| Campaign private pools | **$1,865.17** |
| Direct Fund available | **$708.68** |
| Direct Fund grants paid | **$1,200** |
| Platform revenue | **$546.98** |
| Active campaigns | **4** |
| Prepaid ad pools | **6** |
| Ad creatives | **6** (5 active, 1 awaiting review) |

When you donate, record a published pool expense, watch a qualified ad, approve an organizer, or
record a Direct Fund grant, the applicable transparency figures and CSV exports update.

### Record model

- **Campaigns** carry organizer ownership (`organizerId`), story, essentials, target, status,
  closing date, cover art, publication state and updates.
- **Donations** store donor identity, destination (`campaign` with `campaignId`, or `direct`),
  amount, platform fee, net amount, payment method, reference, status and receipt metadata.
- **Campaign pool entries** store campaign, kind (donation credit, ad revenue, expense,
  adjustment), direction, amount, vendor/category, description, receipt reference, publication
  state and creator. Only published expense records with receipt references appear publicly.
- **Volunteer applications** are campaign-scoped (`campaignId`), carrying applicant details,
  availability, skills, motivation, status, reviewer and review note.
- **Advertisers, wallet entries, ad pools, ads and ad views** model the prepaid marketplace:
  wallet top-ups/funding transfers, pool budgets/CPV/flight dates/status, creative copy/review
  state, and each qualified view's pool, placement, target, campaign, seconds watched, cost,
  97/3 split and UTC day key.
- **Organizer applications** store applicant/organization details, mission, campaign idea, target,
  status, contact method (video call/email), scheduled call time, review note and reviewer.
- **Vetted organizations and Direct Fund grants** support admin-recorded grants with balance
  checks; grants appear in transparency.
- **Activity events and notifications** drive audit feeds and role-specific notification centres
  with search/read state.

## Privacy and access

- Public ledgers mask donor names/contact details and show only published records; private pool
  records without publication stay organizer-only. Organizer and admin views may show contact
  details because coordinators need them; this is stated in the UI.
- Route guards (`RequireAuth` + role-specific `RequireRole`) protect every workspace, with clear
  denial headings per role. Store actions enforce role checks and campaign ownership independently
  of the UI, and return typed errors.
- Demo passwords are hashed client-side with SHA-256 and a demo-only pepper. Approval of an
  organizer application creates a new account with the demo password hash for `demo1234`. This is
  **not** production authentication.
- No credentials, API keys, payment secrets or analytics scripts are bundled.

## Android field companion (APK) and PWA

`/companion` is a focused organizer field kit. The Android wrapper under `android/` loads
`https://ryon-solos.github.io/warmconnect/companion` in a WebView and exposes
`window.AndroidField.notify(title, body)` so newly arrived companion alerts become native Android
notifications that open the companion.

The prebuilt, signed demo APK is committed at `public/downloads/WarmConnectField.apk` and served
from GitHub Pages at `/warmconnect/downloads/WarmConnectField.apk`. It is also linked from the
companion screen. To rebuild without Gradle:

```bash
PATH="$JAVA_HOME/bin:$PATH" JAVA_HOME=/path/to/jdk17 ANDROID_HOME=/path/to/android-sdk ./android/scripts/build.sh
```

The build script uses JDK 17+ and Android SDK Platform 34+ / Build-Tools (preferring 34.0.0 and
`android-34` when present, otherwise the newest installed versions). See
[`android/README.md`](android/README.md) for details. The keystore at
`android/field-demo.keystore` is a public demo key (password `warmconnect`) — never use it for a
production release. A web app manifest and icons are included so the companion can be installed as
a PWA from a mobile browser.

## Architecture

```text
src/
├── components/
│   ├── domain/          Campaign cards/art, status badges, watch-ad modal/button
│   ├── illustrations/   Bespoke winter artwork and demo sponsor art
│   ├── layout/          Navbar, public/dashboard shells, sidebar, notifications, guards, reset
│   ├── search/          Role-scoped universal command-palette search
│   └── ui/              Buttons, fields, cards, modal, badges, progress, etc.
├── context/             Store (typed actions, role/ownership checks, persistence) + toasts
├── lib/                 Economics (fees, 97/3 splits, pacing, qualified views), selectors,
│                        seed, storage, notifications, search, hashing, date/format utilities,
│                        native notification bridge, copy/constants
├── pages/
│   ├── dashboard/       Supporter pages (overview, donations, campaigns, volunteer, settings)
│   ├── organizer/       Organizer pages (campaigns, campaign detail, pool, contributions,
│   │                    volunteer applications, transparency)
│   ├── advertiser/      Advertiser pages (overview, pools, ads, reporting, wallet)
│   ├── admin/           Admin pages (overview, organizer applications, ad review, Direct Fund)
│   ├── public pages     Home, Campaigns, Campaign detail, Donate, Payment, Direct Fund,
│   │                    Advertise, Organizer apply, Transparency, Login, Register, NotFound
│   └── CompanionPage.tsx  Organizer field kit (outside PublicLayout)
├── types/               Shared domain types
├── App.tsx              Routes, role guards and layouts
├── index.css            Tailwind layers and shared utilities
└── main.tsx             Application entry point
```

Design direction: white/off-white canvas, dark forest green primary (`pine-700`), ember orange
accents, soft borders, bold sans headings with Fraunces reserved for display headings. Layouts
adapt from mobile through wide desktop; tables become stacked cards and navigation becomes a
mobile menu.

## Deployment

`npm run build` outputs static files to `dist/` and copies `dist/index.html` to `dist/404.html`
for SPA deep-link fallback. GitHub Pages deployment is automated by
`.github/workflows/deploy.yml` with `VITE_BASE=/warmconnect/`. The repository also includes a
`netlify.toml` configured for Netlify:

| Setting | Value |
| --- | --- |
| Build command | `npm run build` |
| Publish directory | `dist` |
| Node version | `20` |
| SPA fallback | `/*` → `/index.html` (200) |

No environment variables are required for the local demo build. The free static hosting plan is
sufficient because the app is fully static.

**Important:** each visitor gets their own browser-local demo data and sign-in session. There is
no shared database, so actions performed by one visitor are not visible to another. To add shared
production data, replace the localStorage adapter with a backend/auth/database layer and enforce
authorization server-side.

## Demo limitations

- Data is local to one browser profile (`warmconnect.demo.v1`, version 3); clearing site data or
  resetting removes changes. Older v1/v2 data is replaced by a fresh v3 seed.
- No real payment processor, bank settlement, ad network, ad auction, grant disbursement, email,
  SMS or video-call service is connected. Checkout, video-call scheduling, email follow-ups,
  wallet top-ups, ad billing and grants are all clearly labelled local simulations. Sponsor
  creatives are fictional demo copy with example.com destination links.
- No remote push service is connected; in-app notifications are stored locally and shown in the
  role notification centres/companion. The Android wrapper can mirror new companion alerts as
  native device notifications.
- Organizer verification, vetted organizations and sample ad delivery figures are demonstration
  metadata, not accreditation or real performance reporting.
- CSV reports are generated in the browser from local records.

## Quality checks

The production build is type-checked and succeeds with:

```bash
npm run lint
npm run build
```

The v3 demo has been exercised end-to-end in a browser across public routes and removed-route
fallbacks, campaign and Direct Fund donations with fee/net/receipt verification, campaign and
Direct Fund ad views with exact 97/3 splits, transparency totals/ledger publication rules,
organizer campaign creation/editing/status/updates and pool expenses/publishing guards,
campaign-scoped volunteer submission and review, organizer application submission plus admin
video-call/email/approve/decline and new-organizer sign-in, admin ad rejection/re-approval and
Direct Fund grant guards, advertiser wallet/pool/creative/creative-serving/reporting flows,
role guards for all four workspaces, companion organizer flows and non-organizer notice,
localStorage persistence across reloads, and demo reset.
