# WarmConnect v3 — Specification & Research Notes

_Status: implemented in this repository as a localStorage demo._

## 1. Product shift

WarmConnect is now organizer-led. There is no public "find help" intake and no standalone
volunteer programme.

| Old model | v3 model |
| --- | --- |
| Public assistance request form + tracking | **Removed.** Organizers help people directly using their own local knowledge. |
| Public volunteer sign-up, roles, ranks, dispatch | **Removed.** Each campaign has an **Apply as volunteer** form routed to that campaign's head organizer. |
| General pool for all requests | **Per-campaign private money pool** controlled by the campaign organizer. |
| Static sample ad | **Prepaid advertiser marketplace** with pools, CPV deductions, pacing, and daily statements. |
| Donations to "general" or campaigns | Donors choose a **specific campaign** (5% fee) or the **WarmConnect Direct Fund** (15% fee). |
| Organizer accounts seeded only | Public **organization / campaign organizer application portal** reviewed by the WarmConnect team. |

Preserved: the clean forest-green/orange design system, `/warmconnect/` GitHub Pages base path,
SPA fallback, companion app shell/APK wrapper, PWA support, and the localStorage demo model.

## 2. Money rules

| Flow | Recipient | Platform | Notes |
| --- | --- | --- | --- |
| Campaign donation | 95% → campaign private pool | 5% | Fee shown before checkout and on the receipt. |
| WarmConnect Direct donation | 85% → Direct Fund | 15% | Direct Fund supports vetted organizations. |
| Campaign ad view | 97% → that campaign's pool | 3% | Credited per qualified view. |
| Homepage / direct ad view | 97% → WarmConnect Direct Fund | 3% | Direct ad revenue is separate from campaign ad revenue. |

All figures are sample data in the demo; no real payments occur.

## 3. Ad model — verified mechanics vs. demo design

### What the research confirmed (and what it did not)
- **Meta daily budgets** are averages. Meta's docs state spend may vary and can exceed a daily
  budget by up to 25% on some days; newer reporting cites up to 75% flexibility. A **lifetime
  budget is a hard cap**.
- **Cost-per-view (CPV)** is platform-defined. Examples: in-stream counts 30 seconds or
  completion; in-feed counts 10 seconds or a click; Shorts counts 10 seconds or a CTA.
- **Watch-to-donate** splits vary widely by vendor (e.g. Good-Loop historically 50%, Ecoreact
  70/30, AdWap "at least one third", ActWello 67/25/8). There is no single industry standard.
- "Ad-to-pay" did not surface as a standard industry term.

### Demo rules (explicitly simulated)
1. **Prepaid wallet → pool.** Advertisers top up a wallet, then fund a pool. The pool budget is
   deducted from the wallet immediately and is a **hard cap** — no view is billed past it.
2. **Qualified view.** A view only counts and is billed when at least **10 seconds** of the
   creative have been watched (the in-feed-style CPV threshold). The demo player runs at 4× speed
   so the behaviour is reviewable; the recorded watch time is the simulated seconds.
3. **Cost per view.** Each pool sets its own CPV. A qualified view deducts exactly `cpv` from the
   pool: `recipientShare = round(cpv × 97%)`, `platformShare = cpv − recipientShare`.
4. **Transparent contribution.** Every completed view shows exactly how much it contributed to
   its recipient (campaign pool or Direct Fund) and the 3% platform share.
5. **Pacing (Meta-informed).** `dailyBudget = remainingBudget ÷ daysRemaining`.
   `dailyViewTarget = floor(dailyBudget ÷ cpv)`. The UI also shows a 25% flexible daily ceiling
   for context, but the pool total remains the hard stop.
6. **Larger budgets → more viewers and runtime.**
   - Larger budgets raise `dailyBudget`, so `dailyViewTarget` scales linearly.
   - Ad selection favours the eligible pool with the highest daily view pace, so larger budgets
     are served more often when pools compete.
   - Creative runtime is `clamp(15 + dailyBudget / 10, 15, 30)` seconds, so higher daily budgets
     receive longer viewer attention (up to a 30-second cap).
7. **Daily statements.** Spend, views, recipient share, and platform share are grouped per pool
   per calendar day (UTC) and exportable as CSV.

## 4. Roles and access

| Role | Demo account | Can do |
| --- | --- | --- |
| Donor | `donor@warmconnect.demo` | Donate to a campaign or the Direct Fund, watch ads, see receipts, track campaign-scoped volunteer applications. |
| Organizer | `organizer@warmconnect.demo` | Manage own campaigns, private pool, expenses, campaign donations, campaign-scoped volunteer applications, transparency publishing. |
| Advertiser | `advertiser@warmconnect.demo` | Wallet top-ups, pools, creatives, pacing, daily statements. |
| Admin (WarmConnect team) | `admin@warmconnect.demo` | Review organizer applications (schedule video call / send email / approve / decline), review ads, manage Direct Fund grants. |

Password for all demo accounts: `demo1234`.

Permissions are enforced in the store (role checks + campaign ownership checks), not only by
hiding UI.

## 5. Organizer & application lifecycle

1. Applicant submits `/organizers/apply` with organization, contact, mission, campaign idea and target.
2. Admin sees it in the **Organizer applications** queue.
3. Admin can mark in review, **schedule a video call** (sets date/time in the demo), **send an
   email** (simulated, records the note), **approve** (creates an organizer account with the
   demo password) or **decline**.
4. Approved organizers sign in and create campaigns from the organizer workspace.

## 6. Campaign-scoped volunteering

- "Apply as volunteer" appears on every campaign card/detail page.
- Applications store campaignId, applicant details, availability, skills and motivation.
- Only that campaign's head organizer (`campaign.organizerId`) can approve or decline.
- Applicants can track their own applications in the donor dashboard.
- No global volunteer directory, ranks, stand-alone volunteer dashboard, or dispatch system exists.

## 7. Private campaign pool

- Credits: 95% of campaign donations, 97% of campaign-targeted ad revenue, adjustments.
- Debits: organizer-recorded expenses/payouts with category, vendor, optional receipt reference.
- Organizers can only spend up to the available balance.
- Published expenses carry a receipt reference and appear in the public transparency ledger; the
  full pool ledger stays private to the campaign organizer.

## 8. Storage

- `DatabaseState.version = 3`, stored under the existing `warmconnect.demo.v1` key.
- Older v1/v2 demo workspaces are not migrated because removed entities (requests, volunteers,
  dispatches, payouts) have no v3 equivalent; they are replaced by a fresh v3 seed. This is called
  out in the README.
