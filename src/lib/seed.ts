import type {
  ActivityEvent,
  Ad,
  AdPool,
  Advertiser,
  AdView,
  AppNotification,
  Campaign,
  CampaignPoolEntry,
  CampaignVolunteerApplication,
  DatabaseState,
  DirectGrant,
  Donation,
  DonationDestination,
  OrganizerApplication,
  PoolExpenseCategory,
  User,
  VettedOrganization,
  WalletEntry,
} from "../types";
import { DEMO_PASSWORD_HASH } from "./hash";
import { splitAdView, splitDonation, utcDayKey } from "./economics";

/**
 * Every record generated below is fictional demonstration data stored only in
 * the visitor's browser. It exists so the v3 workflow can be explored end to end.
 */

const DAY = 86_400_000;
const BASE_NOW = Date.now();

function day(offset: number, hour = 10): string {
  const date = new Date(BASE_NOW + offset * DAY);
  date.setUTCHours(hour, 0, 0, 0);
  return date.toISOString();
}

const past = (daysAgo: number) => day(-daysAgo);
const future = (daysAhead: number) => day(daysAhead);

const users: User[] = [
  {
    id: "usr-donor",
    name: "Maya Thompson",
    email: "donor@warmconnect.demo",
    passwordHash: DEMO_PASSWORD_HASH,
    role: "donor",
    phone: "+1 (503) 555-0142",
    location: "Riverside, Portland, OR",
    createdAt: past(120),
  },
  {
    id: "usr-organizer",
    name: "Nadia Osei",
    email: "organizer@warmconnect.demo",
    passwordHash: DEMO_PASSWORD_HASH,
    role: "organizer",
    phone: "+1 (503) 555-0188",
    location: "Riverside, Portland, OR",
    createdAt: past(200),
  },
  {
    id: "usr-advertiser",
    name: "Daniel Reyes",
    email: "advertiser@warmconnect.demo",
    passwordHash: DEMO_PASSWORD_HASH,
    role: "advertiser",
    phone: "+1 (503) 555-0161",
    location: "Portland, OR",
    createdAt: past(60),
  },
  {
    id: "usr-admin",
    name: "Priya Shah",
    email: "admin@warmconnect.demo",
    passwordHash: DEMO_PASSWORD_HASH,
    role: "admin",
    phone: "+1 (503) 555-0100",
    location: "Portland, OR",
    createdAt: past(240),
  },
  {
    id: "usr-organizer-2",
    name: "Tomasz Zielinski",
    email: "tomasz@warmsteps.demo",
    passwordHash: DEMO_PASSWORD_HASH,
    role: "organizer",
    phone: "+1 (216) 555-0174",
    location: "Cleveland, OH",
    createdAt: past(9),
  },
];

const campaigns: Campaign[] = [
  {
    id: "cmp-01",
    title: "Blanket Drive for Riverside Shelters",
    tagline: "Warm beds for 300 neighbours during the coldest nights.",
    description:
      "Riverside's overnight shelters are turning families away for lack of winter bedding. This drive funds thermal blankets, sleeping bags and hand warmers for every guest bed across three partner sites.",
    location: "Riverside, Portland, OR",
    category: "blankets",
    essentials: ["Thermal blankets", "Sleeping bags", "Hand warmers"],
    targetAmount: 15000,
    status: "active",
    closesAt: future(84),
    createdAt: past(126),
    updatedAt: past(6),
    cover: "blanket",
    published: true,
    organizerId: "usr-organizer",
    organizationName: "Riverside Warmth Collective",
    story: [
      "On the coldest nights, the Riverside shelter network runs 40 extra beds — but it has never had enough bedding to fill them. Guests are often offered a thin fleece and a chair.",
      "This campaign buys high-loft thermal blankets and cold-rated sleeping bags directly from a regional textile co-op, then delivers them through people who already work with the shelters.",
      "Every purchase, receipt reference and published expense is recorded in the transparency ledger. The campaign's private pool and ad revenue are managed by the head organizer.",
    ],
    updates: [
      {
        id: "upd-01",
        at: past(20),
        title: "First 180 blankets delivered",
        body: "Volunteer teams delivered 180 thermal blankets to the three Riverside partner sites. Shelter coordinators signed for the delivery.",
      },
      {
        id: "upd-02",
        at: past(6),
        title: "Sleeping bag stock secured",
        body: "Sixty cold-rated sleeping bags are now in the Riverside storage hub, ready for the next intake night.",
      },
      {
        id: "upd-03",
        at: past(1),
        title: "Hearth & Home funds a week of warmth",
        body: "A prepaid sponsor pool is now running on this campaign. Each qualified view adds 97% of its cost directly to the campaign pool.",
      },
    ],
  },
  {
    id: "cmp-02",
    title: "Warm Coats for Northside Families",
    tagline: "A proper winter coat for every child on the Northside school routes.",
    description:
      "A coat that fits and closes properly changes whether a child can walk to school in January. Help us fit 180 children and caregivers with insulated, waterproof winter coats.",
    location: "Northside, Minneapolis, MN",
    category: "clothing",
    essentials: ["Insulated winter coats", "Wool socks", "Gloves & beanies"],
    targetAmount: 18000,
    status: "active",
    closesAt: future(62),
    createdAt: past(110),
    updatedAt: past(4),
    cover: "coat",
    published: true,
    organizerId: "usr-organizer",
    organizationName: "Riverside Warmth Collective",
    story: [
      "School social workers on the Northside identified 180 children and caregivers who are sharing coats or going without. Sizes were collected privately by the schools — never published here.",
      "We buy from a local garment works that sells at cost and can deliver within a week. Fitting sessions happen at two community centres.",
      "This campaign also subsidises wool socks and gloves, because a coat alone is not enough when the wind drops below freezing.",
    ],
    updates: [
      {
        id: "upd-04",
        at: past(35),
        title: "160 coats sorted by size",
        body: "The first coat order has arrived and been sorted by size at the Northside community centre.",
      },
    ],
  },
  {
    id: "cmp-03",
    title: "Keep the Heat On — Senior Winter Kits",
    tagline: "Safe, efficient heat and winter kits for older neighbours.",
    description:
      "For older residents living on fixed incomes, a broken heater is both a cold emergency and a dangerous one. This campaign provides safe space heaters, blankets and a complete winter kit.",
    location: "Eastgate, Cleveland, OH",
    category: "heating",
    essentials: ["Safe electric heaters", "Winter kits", "Thermal blankets"],
    targetAmount: 10000,
    status: "active",
    closesAt: future(71),
    createdAt: past(94),
    updatedAt: past(8),
    cover: "heating",
    published: true,
    organizerId: "usr-organizer",
    organizationName: "Riverside Warmth Collective",
    story: [
      "Eastgate's community health team sends referrals from home visits. Many older neighbours live in older buildings where heating is expensive or unreliable.",
      "We only supply space heaters that pass a basic electrical safety check, and each one is delivered with a thermal blanket and an emergency kit.",
      "No resident details are ever published. Only aggregate counts, categories and locations reach the public ledger.",
    ],
    updates: [
      {
        id: "upd-05",
        at: past(8),
        title: "Twelve heaters delivered",
        body: "The first twelve heaters and forty winter kits were delivered to Eastgate residents, with safety briefings completed.",
      },
    ],
  },
  {
    id: "cmp-04",
    title: "Winter Boots for School Routes",
    tagline: "Dry feet, warm walks, uninterrupted school days.",
    description:
      "Snow-soaked trainers are the reason many children miss school after a snowfall. Help us supply 110 pairs of insulated, waterproof boots through Southbank schools.",
    location: "Southbank, Denver, CO",
    category: "footwear",
    essentials: ["Insulated winter boots", "Wool socks", "Hand warmers"],
    targetAmount: 7500,
    status: "active",
    closesAt: future(45),
    createdAt: past(78),
    updatedAt: past(3),
    cover: "boots",
    published: true,
    organizerId: "usr-organizer",
    organizationName: "Riverside Warmth Collective",
    story: [
      "Southbank teachers told us the same thing three winters running: children are missing school because their only shoes are canvas trainers that soak through on the walk.",
      "We buy boots in bulk at a negotiated price and let school staff give them to families discreetly. Sizes are collected by the school, not by us.",
      "The campaign closes when every participating school has delivered its full size list.",
    ],
    updates: [
      {
        id: "upd-06",
        at: past(19),
        title: "Ninety-five pairs handed over",
        body: "Boots have reached six Southbank schools. Staff will distribute the remaining sizes after the holiday break.",
      },
    ],
  },
];

let donationCounter = 0;

function seedDonation(input: {
  donorName: string;
  donorEmail: string;
  destination: DonationDestination;
  campaignId?: string;
  amount: number;
  purpose?: string;
  daysAgo: number;
  status?: Donation["status"];
  userId?: string;
  pendingMethod?: "bank";
}): Donation {
  donationCounter += 1;
  const status = input.status ?? "completed";
  const { feeRate, feeAmount, netAmount } = splitDonation(input.destination, input.amount);
  const createdAt = past(input.daysAgo);
  const campaign = input.campaignId
    ? campaigns.find((item) => item.id === input.campaignId)
    : undefined;
  return {
    id: `don-${String(donationCounter).padStart(2, "0")}`,
    reference: `WC-DON-${String(1000 + donationCounter)}`,
    userId: input.userId,
    donorName: input.donorName,
    donorEmail: input.donorEmail,
    destination: input.destination,
    campaignId: input.destination === "campaign" ? input.campaignId : undefined,
    amount: input.amount,
    feeRate,
    feeAmount: status === "completed" ? feeAmount : 0,
    netAmount: status === "completed" ? netAmount : 0,
    purpose:
      input.purpose ??
      (input.destination === "direct"
        ? "WarmConnect Direct Fund — vetted organizations"
        : campaign?.title ?? "Campaign support"),
    frequency: "one-time",
    status,
    method: "demo",
    payment: {
      provider: input.pendingMethod ? "Demo bank transfer" : "Demo checkout",
      mode: "demo",
      method: input.pendingMethod ?? "card",
      status,
      transactionId: `DEMO-${String(1000 + donationCounter)}`,
      updatedAt: createdAt,
    },
    createdAt,
    published: true,
  };
}

const donations: Donation[] = [
  // cmp-01
  seedDonation({ donorName: "Maya Thompson", donorEmail: "donor@warmconnect.demo", userId: "usr-donor", destination: "campaign", campaignId: "cmp-01", amount: 250, daysAgo: 28 }),
  seedDonation({ donorName: "Elena Rossi", donorEmail: "elena.rossi@example.com", destination: "campaign", campaignId: "cmp-01", amount: 180, daysAgo: 24 }),
  seedDonation({ donorName: "Marcus Lee", donorEmail: "marcus.lee@example.com", destination: "campaign", campaignId: "cmp-01", amount: 120, daysAgo: 20 }),
  seedDonation({ donorName: "Anonymous", donorEmail: "anonymous@example.com", destination: "campaign", campaignId: "cmp-01", amount: 300, daysAgo: 16 }),
  seedDonation({ donorName: "Priya Nair", donorEmail: "priya.nair@example.com", destination: "campaign", campaignId: "cmp-01", amount: 75, daysAgo: 12 }),
  seedDonation({ donorName: "Riverside Rotary", donorEmail: "giving@riversiderotary.example", destination: "campaign", campaignId: "cmp-01", amount: 500, daysAgo: 8 }),
  seedDonation({ donorName: "Tom Becker", donorEmail: "tom.becker@example.com", destination: "campaign", campaignId: "cmp-01", amount: 90, daysAgo: 4 }),
  seedDonation({ donorName: "Ava Chen", donorEmail: "ava.chen@example.com", destination: "campaign", campaignId: "cmp-01", amount: 40, daysAgo: 1 }),
  seedDonation({ donorName: "Jordan Blake", donorEmail: "jordan.blake@example.com", destination: "campaign", campaignId: "cmp-01", amount: 100, daysAgo: 0, status: "pending", pendingMethod: "bank" }),
  // cmp-02
  seedDonation({ donorName: "Dana Whitfield", donorEmail: "dana.whitfield@example.com", destination: "campaign", campaignId: "cmp-02", amount: 300, daysAgo: 30 }),
  seedDonation({ donorName: "Maya Thompson", donorEmail: "donor@warmconnect.demo", userId: "usr-donor", destination: "campaign", campaignId: "cmp-02", amount: 150, daysAgo: 22 }),
  seedDonation({ donorName: "Anonymous", donorEmail: "anonymous2@example.com", destination: "campaign", campaignId: "cmp-02", amount: 200, daysAgo: 14 }),
  seedDonation({ donorName: "Sam Okafor", donorEmail: "sam.okafor@example.com", destination: "campaign", campaignId: "cmp-02", amount: 80, daysAgo: 9 }),
  seedDonation({ donorName: "Northside PTA", donorEmail: "treasurer@northsidepta.example", destination: "campaign", campaignId: "cmp-02", amount: 400, daysAgo: 5 }),
  seedDonation({ donorName: "Leah Kim", donorEmail: "leah.kim@example.com", destination: "campaign", campaignId: "cmp-02", amount: 60, daysAgo: 2 }),
  // cmp-03
  seedDonation({ donorName: "Ruth Alvarez", donorEmail: "ruth.alvarez@example.com", destination: "campaign", campaignId: "cmp-03", amount: 200, daysAgo: 34 }),
  seedDonation({ donorName: "Maya Thompson", donorEmail: "donor@warmconnect.demo", userId: "usr-donor", destination: "campaign", campaignId: "cmp-03", amount: 100, daysAgo: 19 }),
  seedDonation({ donorName: "Eastgate Friends", donorEmail: "hello@eastgatefriends.example", destination: "campaign", campaignId: "cmp-03", amount: 250, daysAgo: 11 }),
  seedDonation({ donorName: "Peter Grant", donorEmail: "peter.grant@example.com", destination: "campaign", campaignId: "cmp-03", amount: 75, daysAgo: 7 }),
  seedDonation({ donorName: "Anonymous", donorEmail: "anonymous3@example.com", destination: "campaign", campaignId: "cmp-03", amount: 130, daysAgo: 3 }),
  // cmp-04
  seedDonation({ donorName: "Maya Thompson", donorEmail: "donor@warmconnect.demo", userId: "usr-donor", destination: "campaign", campaignId: "cmp-04", amount: 160, daysAgo: 26 }),
  seedDonation({ donorName: "Kofi Mensah", donorEmail: "kofi.mensah@example.com", destination: "campaign", campaignId: "cmp-04", amount: 90, daysAgo: 17 }),
  seedDonation({ donorName: "Southbank Staff", donorEmail: "staff@southbankschool.example", destination: "campaign", campaignId: "cmp-04", amount: 120, daysAgo: 10 }),
  seedDonation({ donorName: "Anonymous", donorEmail: "anonymous4@example.com", destination: "campaign", campaignId: "cmp-04", amount: 50, daysAgo: 6 }),
  seedDonation({ donorName: "Maya Thompson", donorEmail: "donor@warmconnect.demo", userId: "usr-donor", destination: "campaign", campaignId: "cmp-04", amount: 200, daysAgo: 2 }),
  // Direct fund
  seedDonation({ donorName: "Maya Thompson", donorEmail: "donor@warmconnect.demo", userId: "usr-donor", destination: "direct", amount: 200, daysAgo: 40 }),
  seedDonation({ donorName: "The Osei Family", donorEmail: "osei.family@example.com", destination: "direct", amount: 500, daysAgo: 31 }),
  seedDonation({ donorName: "Anonymous", donorEmail: "anonymous5@example.com", destination: "direct", amount: 150, daysAgo: 23 }),
  seedDonation({ donorName: "Portland Winter Fund", donorEmail: "grants@portlandwinter.example", destination: "direct", amount: 350, daysAgo: 15 }),
  seedDonation({ donorName: "Anonymous", donorEmail: "anonymous6@example.com", destination: "direct", amount: 500, daysAgo: 12 }),
  seedDonation({ donorName: "Maya Thompson", donorEmail: "donor@warmconnect.demo", userId: "usr-donor", destination: "direct", amount: 100, daysAgo: 9 }),
  seedDonation({ donorName: "Northline Coffee Roasters", donorEmail: "hello@northlinecoffee.example", destination: "direct", amount: 250, daysAgo: 5 }),
  seedDonation({ donorName: "Eli Turner", donorEmail: "eli.turner@example.com", destination: "direct", amount: 75, daysAgo: 1 }),
];

const advertisers: Advertiser[] = [
  {
    id: "adv-hearth",
    userId: "usr-advertiser",
    companyName: "Hearth & Home Energy",
    contactName: "Daniel Reyes",
    email: "advertiser@warmconnect.demo",
    website: "https://example.com/hearth-home",
    walletBalance: 1000,
    status: "active",
    createdAt: past(60),
  },
  {
    id: "adv-northline",
    companyName: "Northline Coffee Roasters",
    contactName: "Sofia Marin",
    email: "hello@northlinecoffee.example",
    website: "https://example.com/northline",
    walletBalance: 420,
    status: "active",
    createdAt: past(45),
  },
  {
    id: "adv-trailhead",
    companyName: "Trailhead Outfitters",
    contactName: "Owen Park",
    email: "marketing@trailhead.example",
    website: "https://example.com/trailhead",
    walletBalance: 220,
    status: "active",
    createdAt: past(30),
  },
];

const adPools: AdPool[] = [
  {
    id: "pool-01",
    advertiserId: "adv-hearth",
    name: "Hearth & Home · Blanket Drive",
    target: "campaign",
    campaignId: "cmp-01",
    budget: 2400,
    spent: 0,
    cpv: 1,
    startsAt: past(10),
    endsAt: future(30),
    status: "active",
    createdAt: past(10),
    updatedAt: past(1),
  },
  {
    id: "pool-02",
    advertiserId: "adv-northline",
    name: "Northline · Warm Coats",
    target: "campaign",
    campaignId: "cmp-02",
    budget: 720,
    spent: 0,
    cpv: 0.8,
    startsAt: past(15),
    endsAt: future(20),
    status: "active",
    createdAt: past(15),
    updatedAt: past(1),
  },
  {
    id: "pool-03",
    advertiserId: "adv-trailhead",
    name: "Trailhead · Direct Fund",
    target: "direct",
    budget: 480,
    spent: 0,
    cpv: 0.6,
    startsAt: past(10),
    endsAt: future(15),
    status: "active",
    createdAt: past(10),
    updatedAt: past(1),
  },
  {
    id: "pool-04",
    advertiserId: "adv-hearth",
    name: "Hearth & Home · Senior Heat",
    target: "campaign",
    campaignId: "cmp-03",
    budget: 600,
    spent: 0,
    cpv: 0.75,
    startsAt: past(18),
    endsAt: future(12),
    status: "active",
    createdAt: past(18),
    updatedAt: past(1),
  },
  {
    id: "pool-05",
    advertiserId: "adv-northline",
    name: "Northline · Winter Boots",
    target: "campaign",
    campaignId: "cmp-04",
    budget: 360,
    spent: 0,
    cpv: 0.5,
    startsAt: past(10),
    endsAt: future(20),
    status: "active",
    createdAt: past(10),
    updatedAt: past(1),
  },
  {
    id: "pool-06",
    advertiserId: "adv-trailhead",
    name: "Trailhead · Direct Fund launch",
    target: "direct",
    budget: 300,
    spent: 0,
    cpv: 0.5,
    startsAt: past(1),
    endsAt: future(29),
    status: "active",
    createdAt: past(2),
    updatedAt: past(2),
  },
];

const ads: Ad[] = [
  {
    id: "ad-01",
    advertiserId: "adv-hearth",
    poolId: "pool-01",
    headline: "Warm homes start with a smarter thermostat",
    body: "Hearth & Home Energy helps Riverside households plan a warmer, lower-bill winter. Fictional sponsor shown for this demo.",
    cta: "See the winter checklist",
    destinationUrl: "https://example.com/hearth-winter",
    status: "active",
    createdAt: past(10),
    reviewedAt: past(9),
  },
  {
    id: "ad-02",
    advertiserId: "adv-northline",
    poolId: "pool-02",
    headline: "A warm cup for a colder city",
    body: "Northline Coffee Roasters roasts small batches in the neighbourhood. This is a fictional sponsor creative.",
    cta: "Meet Northline",
    destinationUrl: "https://example.com/northline",
    status: "active",
    createdAt: past(15),
    reviewedAt: past(14),
  },
  {
    id: "ad-03",
    advertiserId: "adv-trailhead",
    poolId: "pool-03",
    headline: "Gear that earns its keep this winter",
    body: "Trailhead Outfitters tests cold-weather basics before they reach the shelf. Fictional sponsor.",
    cta: "Browse the winter guide",
    destinationUrl: "https://example.com/trailhead",
    status: "active",
    createdAt: past(10),
    reviewedAt: past(9),
  },
  {
    id: "ad-04",
    advertiserId: "adv-hearth",
    poolId: "pool-04",
    headline: "Heat advice for older homes",
    body: "A room-by-room checklist from Hearth & Home Energy. This is a fictional sponsor creative.",
    cta: "Read the checklist",
    destinationUrl: "https://example.com/hearth-older-homes",
    status: "active",
    createdAt: past(18),
    reviewedAt: past(17),
  },
  {
    id: "ad-05",
    advertiserId: "adv-northline",
    poolId: "pool-05",
    headline: "Socks that stay warm on the walk",
    body: "Northline's winter bundle supports local schools. Fictional sponsor creative for this demo.",
    cta: "See the winter bundle",
    destinationUrl: "https://example.com/northline-winter",
    status: "active",
    createdAt: past(10),
    reviewedAt: past(9),
  },
  {
    id: "ad-06",
    advertiserId: "adv-trailhead",
    poolId: "pool-06",
    headline: "Plan a warmer winter weekend",
    body: "Trailhead Outfitters shares a free cold-weather weekend plan. Fictional sponsor awaiting WarmConnect review.",
    cta: "Get the weekend plan",
    destinationUrl: "https://example.com/trailhead-weekend",
    status: "in_review",
    createdAt: past(1),
  },
];

// Generate deterministic sample views for the past 6 days (including a partial today).
const seededViews: AdView[] = [];
const viewPlans: {
  poolId: string;
  adId: string;
  advertiserId: string;
  target: "campaign" | "direct";
  campaignId?: string;
  perDay: number;
  cpv: number;
}[] = [
  { poolId: "pool-01", adId: "ad-01", advertiserId: "adv-hearth", target: "campaign", campaignId: "cmp-01", perDay: 60, cpv: 1 },
  { poolId: "pool-02", adId: "ad-02", advertiserId: "adv-northline", target: "campaign", campaignId: "cmp-02", perDay: 30, cpv: 0.8 },
  { poolId: "pool-03", adId: "ad-03", advertiserId: "adv-trailhead", target: "direct", perDay: 32, cpv: 0.6 },
  { poolId: "pool-04", adId: "ad-04", advertiserId: "adv-hearth", target: "campaign", campaignId: "cmp-03", perDay: 26, cpv: 0.75 },
  { poolId: "pool-05", adId: "ad-05", advertiserId: "adv-northline", target: "campaign", campaignId: "cmp-04", perDay: 24, cpv: 0.5 },
];

let viewCounter = 0;
const midnightToday = new Date();
midnightToday.setUTCHours(0, 0, 0, 0);

for (const plan of viewPlans) {
  for (let offset = 5; offset >= 0; offset -= 1) {
    const count = offset === 0 ? Math.floor(plan.perDay / 2) : plan.perDay;
    const dayStart = midnightToday.getTime() - offset * DAY;
    const available = offset === 0 ? Math.max(60_000, BASE_NOW - dayStart) : DAY;
    for (let index = 0; index < count; index += 1) {
      viewCounter += 1;
      const atMs = dayStart + Math.floor((index / Math.max(1, count)) * available);
      const at = new Date(atMs).toISOString();
      const { recipientShare, platformShare } = splitAdView(plan.cpv);
      seededViews.push({
        id: `view-${String(viewCounter).padStart(4, "0")}`,
        adId: plan.adId,
        poolId: plan.poolId,
        advertiserId: plan.advertiserId,
        placement: plan.target === "direct" ? "homepage" : "campaign",
        campaignId: plan.campaignId,
        target: plan.target,
        secondsWatched: 22,
        qualified: true,
        cost: plan.cpv,
        recipientShare,
        platformShare,
        at,
        dayKey: utcDayKey(at),
      });
    }
  }
}

for (const pool of adPools) {
  const spent = seededViews
    .filter((view) => view.poolId === pool.id)
    .reduce((sum, view) => sum + view.cost, 0);
  pool.spent = Math.round(spent * 100) / 100;
}

const walletEntries: WalletEntry[] = [];
let walletCounter = 0;
function walletEntry(
  advertiserId: string,
  kind: WalletEntry["kind"],
  amount: number,
  note: string,
  daysAgo: number,
  poolId?: string,
) {
  walletCounter += 1;
  walletEntries.push({
    id: `wal-${String(walletCounter).padStart(2, "0")}`,
    advertiserId,
    kind,
    amount,
    note,
    poolId,
    createdAt: past(daysAgo),
  });
}

walletEntry("adv-hearth", "top_up", 4000, "Prepaid wallet top-up (demo)", 35);
walletEntry("adv-hearth", "pool_funding", -2400, "Funded Pool · Hearth & Home · Blanket Drive", 10, "pool-01");
walletEntry("adv-hearth", "pool_funding", -600, "Funded Pool · Hearth & Home · Senior Heat", 18, "pool-04");
walletEntry("adv-northline", "top_up", 1500, "Prepaid wallet top-up (demo)", 25);
walletEntry("adv-northline", "pool_funding", -720, "Funded Pool · Northline · Warm Coats", 15, "pool-02");
walletEntry("adv-northline", "pool_funding", -360, "Funded Pool · Northline · Winter Boots", 10, "pool-05");
walletEntry("adv-trailhead", "top_up", 1000, "Prepaid wallet top-up (demo)", 20);
walletEntry("adv-trailhead", "pool_funding", -480, "Funded Pool · Trailhead · Direct Fund", 10, "pool-03");
walletEntry("adv-trailhead", "pool_funding", -300, "Funded Pool · Trailhead · Direct Fund launch", 2, "pool-06");

const poolEntries: CampaignPoolEntry[] = [];
let poolEntryCounter = 0;
function addPoolEntry(entry: Omit<CampaignPoolEntry, "id" | "reference">) {
  poolEntryCounter += 1;
  poolEntries.push({
    ...entry,
    id: `pool-${String(poolEntryCounter).padStart(3, "0")}`,
    reference: `WC-POOL-${String(2000 + poolEntryCounter)}`,
  });
}

for (const donation of donations) {
  if (donation.destination === "campaign" && donation.status === "completed" && donation.campaignId) {
    addPoolEntry({
      campaignId: donation.campaignId,
      kind: "donation",
      direction: "credit",
      amount: donation.netAmount,
      description: `Donation ${donation.reference} · net of 5% platform fee`,
      createdAt: donation.createdAt,
      published: false,
      createdBy: "system",
    });
  }
}

// Aggregate campaign ad revenue by pool + day.
const adRevenueGroups = new Map<
  string,
  { poolId: string; campaignId: string; dayKey: string; views: number; share: number; at: string }
>();
for (const view of seededViews) {
  if (view.target !== "campaign" || !view.campaignId) continue;
  const key = `${view.poolId}:${view.dayKey}`;
  const existing = adRevenueGroups.get(key);
  if (existing) {
    existing.views += 1;
    existing.share += view.recipientShare;
    if (view.at > existing.at) existing.at = view.at;
  } else {
    adRevenueGroups.set(key, {
      poolId: view.poolId,
      campaignId: view.campaignId,
      dayKey: view.dayKey,
      views: 1,
      share: view.recipientShare,
      at: view.at,
    });
  }
}
const poolNames = new Map(adPools.map((pool) => [pool.id, pool.name]));
for (const group of adRevenueGroups.values()) {
  addPoolEntry({
    campaignId: group.campaignId,
    kind: "ad_revenue",
    direction: "credit",
    amount: Math.round(group.share * 100) / 100,
    description: `Ad revenue · ${poolNames.get(group.poolId) ?? group.poolId} · ${group.views} qualified views (97%)`,
    createdAt: group.at,
    published: true,
    createdBy: "ad-system",
  });
}

function addExpense(input: {
  campaignId: string;
  category: PoolExpenseCategory;
  description: string;
  amount: number;
  vendor: string;
  receiptRef: string;
  published: boolean;
  daysAgo: number;
}) {
  addPoolEntry({
    campaignId: input.campaignId,
    kind: "expense",
    direction: "debit",
    amount: input.amount,
    description: input.description,
    category: input.category,
    vendor: input.vendor,
    receiptRef: input.receiptRef,
    createdAt: past(input.daysAgo),
    published: input.published,
    createdBy: "Nadia Osei",
  });
}

addExpense({ campaignId: "cmp-01", category: "supplies", description: "180 high-loft thermal blankets", amount: 780, vendor: "Cascade Textile Co-op", receiptRef: "RCPT-CAS-0412", published: true, daysAgo: 20 });
addExpense({ campaignId: "cmp-01", category: "supplies", description: "1,200 pairs of hand warmers", amount: 240, vendor: "Riverside Hardware", receiptRef: "RCPT-RIV-1180", published: true, daysAgo: 9 });
addExpense({ campaignId: "cmp-01", category: "logistics", description: "Shelter delivery van hire", amount: 115, vendor: "Rose City Movers", receiptRef: "RCPT-ROS-2207", published: false, daysAgo: 2 });
addExpense({ campaignId: "cmp-02", category: "supplies", description: "160 insulated winter coats (part order)", amount: 520, vendor: "Northside Garment Works", receiptRef: "RCPT-NGW-0814", published: true, daysAgo: 32 });
addExpense({ campaignId: "cmp-02", category: "supplies", description: "Wool socks and glove sets", amount: 180, vendor: "Northside Garment Works", receiptRef: "RCPT-NGW-0901", published: true, daysAgo: 12 });
addExpense({ campaignId: "cmp-03", category: "supplies", description: "Twelve safety-checked space heaters", amount: 430, vendor: "Eastgate Electric Supply", receiptRef: "RCPT-EES-0309", published: true, daysAgo: 16 });
addExpense({ campaignId: "cmp-03", category: "supplies", description: "Winter kit refill (pending invoice)", amount: 90, vendor: "Eastgate Community Pharmacy", receiptRef: "RCPT-ECP-5521", published: false, daysAgo: 3 });
addExpense({ campaignId: "cmp-04", category: "supplies", description: "Ninety-five pairs of waterproof winter boots", amount: 310, vendor: "Front Range Footwear", receiptRef: "RCPT-FRF-2190", published: true, daysAgo: 17 });

const volunteerApplications: CampaignVolunteerApplication[] = [
  {
    id: "va-01",
    campaignId: "cmp-01",
    userId: "usr-donor",
    name: "Maya Thompson",
    email: "donor@warmconnect.demo",
    phone: "+1 (503) 555-0142",
    location: "Riverside, Portland, OR",
    availability: "Weekday evenings",
    skills: "Shelter intake volunteer; comfortable with logistics and spreadsheets.",
    motivation: "I live six blocks from the Riverside shelter and want to help sort and deliver blankets.",
    status: "pending",
    createdAt: past(2),
    updatedAt: past(2),
  },
  {
    id: "va-02",
    campaignId: "cmp-02",
    name: "Jonah Patel",
    email: "jonah.patel@example.com",
    phone: "+1 (612) 555-0182",
    location: "Northside, Minneapolis, MN",
    availability: "Weekends",
    skills: "Retail fitting experience and a van.",
    motivation: "I can help with coat fittings and delivering orders to the two community centres.",
    status: "pending",
    createdAt: past(1),
    updatedAt: past(1),
  },
  {
    id: "va-03",
    campaignId: "cmp-01",
    name: "Elena Rossi",
    email: "elena.rossi@example.com",
    phone: "+1 (503) 555-0117",
    location: "Riverside, Portland, OR",
    availability: "On call / flexible",
    skills: "Warehouse volunteer, forklift certified.",
    motivation: "Happy to receive deliveries and count stock.",
    status: "approved",
    reviewedBy: "Nadia Osei",
    reviewNote: "Approved for delivery days. Added to the sorting rota.",
    createdAt: past(18),
    updatedAt: past(15),
  },
  {
    id: "va-04",
    campaignId: "cmp-04",
    userId: "usr-donor",
    name: "Maya Thompson",
    email: "donor@warmconnect.demo",
    phone: "+1 (503) 555-0142",
    location: "Southbank, Denver, CO",
    availability: "Weekday mornings",
    skills: "School office admin; good with confidential lists.",
    motivation: "I am in Denver twice a month and can help hand over boots at the school office.",
    status: "approved",
    reviewedBy: "Nadia Osei",
    reviewNote: "Approved — school office handover only, no family details recorded.",
    createdAt: past(14),
    updatedAt: past(12),
  },
  {
    id: "va-05",
    campaignId: "cmp-03",
    name: "Sam Okafor",
    email: "sam.okafor@example.com",
    phone: "+1 (216) 555-0155",
    location: "Eastgate, Cleveland, OH",
    availability: "Weekday afternoons",
    skills: "Retired electrician; can check heater plugs and give safety briefings.",
    motivation: "I can help with safety checks at delivery appointments.",
    status: "pending",
    createdAt: past(0),
    updatedAt: past(0),
  },
];

const organizerApplications: OrganizerApplication[] = [
  {
    id: "app-01",
    reference: "WC-ORG-5101",
    applicantName: "Imani Brooks",
    email: "imani@hopebrigade.example",
    phone: "+1 (503) 555-0121",
    organizationName: "Hope Brigade",
    organizationType: "Mutual aid group",
    location: "East Portland, OR",
    website: "https://example.com/hopebrigade",
    mission: "Neighbours pooling winter equipment and grocery runs for families in East Portland.",
    campaignIdea: "Winter coats and boot exchange for three elementary schools.",
    targetAmount: 8000,
    status: "submitted",
    createdAt: past(1),
    updatedAt: past(1),
  },
  {
    id: "app-02",
    reference: "WC-ORG-5098",
    applicantName: "Marisol Vega",
    email: "marisol@lakeshoretable.example",
    phone: "+1 (414) 555-0164",
    organizationName: "Lakeshore Neighbourhood Table",
    organizationType: "Neighbourhood association",
    location: "Milwaukee, WI",
    website: "https://example.com/lakeshore-table",
    mission: "A block-by-block network running a community kitchen and winter supply cupboard.",
    campaignIdea: "Thermal blankets and hot-meal delivery for older residents in four buildings.",
    targetAmount: 6500,
    status: "in_review",
    reviewedBy: "Priya Shah",
    reviewNote: "Checking governance documents and two references.",
    createdAt: past(4),
    updatedAt: past(2),
  },
  {
    id: "app-03",
    reference: "WC-ORG-5092",
    applicantName: "Tomasz Zielinski",
    email: "tomasz@warmsteps.demo",
    phone: "+1 (216) 555-0174",
    organizationName: "Warm Steps Collective",
    organizationType: "Community collective",
    location: "Cleveland, OH",
    website: "https://example.com/warmsteps",
    mission: "School-route winter footwear and socks for children in Eastgate and Southbank.",
    campaignIdea: "A winter boot fund for 150 students across two school districts.",
    targetAmount: 9000,
    status: "approved",
    contactMethod: "video_call",
    scheduledAt: past(11),
    reviewedBy: "Priya Shah",
    reviewNote: "Verified governance documents on the video call. Organizer account created.",
    createdAt: past(24),
    updatedAt: past(9),
  },
  {
    id: "app-04",
    reference: "WC-ORG-5095",
    applicantName: "Grace Lin",
    email: "grace@mittensproject.example",
    phone: "+1 (617) 555-0190",
    organizationName: "The Mittens Project",
    organizationType: "Local charity / nonprofit",
    location: "Boston, MA",
    mission: "Knitted mittens, hats and scarves for newly arrived refugee families.",
    campaignIdea: "A winter welcome kit for 200 newly arrived families.",
    targetAmount: 5000,
    status: "email_sent",
    contactMethod: "email",
    reviewedBy: "Priya Shah",
    reviewNote: "Emailed follow-up questions about board composition and bank verification.",
    createdAt: past(7),
    updatedAt: past(3),
  },
  {
    id: "app-05",
    reference: "WC-ORG-5099",
    applicantName: "Hannah Doyle",
    email: "hannah@secondstreetmutual.example",
    phone: "+1 (215) 555-0128",
    organizationName: "Second Street Mutual Aid",
    organizationType: "Mutual aid group",
    location: "Philadelphia, PA",
    mission: "A volunteer-run mutual aid network on Second Street.",
    campaignIdea: "Heating bill support and emergency kits for 80 households.",
    targetAmount: 12000,
    status: "video_call",
    contactMethod: "video_call",
    scheduledAt: future(3),
    reviewedBy: "Priya Shah",
    reviewNote: "Video call scheduled with the founding team.",
    createdAt: past(6),
    updatedAt: past(1),
  },
];

const vettedOrganizations: VettedOrganization[] = [
  {
    id: "org-01",
    name: "Lakeside Winter Shelter Network",
    location: "Portland, OR",
    focus: "Emergency overnight shelter and winter bedding",
    verifiedAt: past(160),
    status: "active",
  },
  {
    id: "org-02",
    name: "Northside Family Warmth Fund",
    location: "Minneapolis, MN",
    focus: "Coats, boots and heating support for school families",
    verifiedAt: past(140),
    status: "active",
  },
  {
    id: "org-03",
    name: "Eastgate Senior Heat Coalition",
    location: "Cleveland, OH",
    focus: "Safe heating and winter kits for older residents",
    verifiedAt: past(120),
    status: "active",
  },
];

const directGrants: DirectGrant[] = [
  {
    id: "grant-01",
    reference: "WC-GRANT-3001",
    organizationId: "org-01",
    organizationName: "Lakeside Winter Shelter Network",
    amount: 450,
    note: "Winter bedding restock for 40 emergency beds.",
    createdAt: past(26),
    createdBy: "Priya Shah",
  },
  {
    id: "grant-02",
    reference: "WC-GRANT-3002",
    organizationId: "org-02",
    organizationName: "Northside Family Warmth Fund",
    amount: 350,
    note: "Boot and coat vouchers for 18 school families.",
    createdAt: past(18),
    createdBy: "Priya Shah",
  },
  {
    id: "grant-03",
    reference: "WC-GRANT-3003",
    organizationId: "org-03",
    organizationName: "Eastgate Senior Heat Coalition",
    amount: 400,
    note: "Heater safety checks and winter kit refills.",
    createdAt: past(9),
    createdBy: "Priya Shah",
  },
];

function activity(
  id: string,
  at: string,
  actor: string,
  action: string,
  detail: string,
  entity: ActivityEvent["entity"],
  published = true,
): ActivityEvent {
  return { id, at, actor, action, detail, entity, published };
}

const activityEvents: ActivityEvent[] = [
  activity("act-01", past(1), "ad-system", "Ad pool earning", "Hearth & Home · Blanket Drive is serving sponsored views; 97% of every qualified view flows to the campaign pool.", "ad"),
  activity("act-02", past(1), "Hope Brigade", "Organizer application submitted", "Hope Brigade applied to run a winter campaign. Review is pending with the WarmConnect team.", "application", false),
  activity("act-03", past(1), "Trailhead Outfitters", "Creative in review", "A new sponsored creative was submitted for the WarmConnect Direct Fund placement.", "ad", false),
  activity("act-04", past(2), "Nadia Osei", "Expense recorded", "Shelter delivery van hire ($115) was added to the Blanket Drive pool as an internal expense.", "pool", false),
  activity("act-05", past(3), "Nadia Osei", "Campaign update published", "Ninety-five pairs of winter boots reached six Southbank schools.", "campaign"),
  activity("act-06", past(4), "Maya Thompson", "Volunteer application submitted", "Maya applied to volunteer on Blanket Drive for Riverside Shelters. The head organizer reviews it.", "application", false),
  activity("act-07", past(5), "Northline Coffee Roasters", "Direct Fund donation", "A $250 contribution was made to the WarmConnect Direct Fund (85% to vetted organizations).", "donation"),
  activity("act-08", past(6), "Nadia Osei", "Campaign update published", "Sixty cold-rated sleeping bags arrived at the Riverside storage hub.", "campaign"),
  activity("act-09", past(9), "WarmConnect team", "Direct Fund grant", "A $400 grant was allocated to Eastgate Senior Heat Coalition.", "grant"),
  activity("act-10", past(10), "Nadia Osei", "Campaign launched", "Winter Boots for School Routes opened with a $7,500 target.", "campaign"),
  activity("act-11", past(12), "Anonymous", "Direct Fund donation", "A $500 contribution was made to the WarmConnect Direct Fund.", "donation"),
  activity("act-12", past(20), "Nadia Osei", "Expense published", "180 thermal blankets ($780) were purchased from Cascade Textile Co-op for the Riverside shelters.", "pool"),
];

const notifications: AppNotification[] = [
  {
    id: "ntf-01",
    audience: "organizer",
    recipientId: "usr-organizer",
    title: "New volunteer application · Blanket Drive",
    body: "Maya Thompson applied to volunteer on Blanket Drive for Riverside Shelters. Review it from your campaign workspace.",
    kind: "volunteer",
    priority: "high",
    action: "review_volunteer",
    entityType: "volunteer_application",
    entityId: "va-01",
    read: false,
    createdAt: past(2),
  },
  {
    id: "ntf-02",
    audience: "organizer",
    recipientId: "usr-organizer",
    title: "New volunteer application · Warm Coats",
    body: "Jonah Patel applied to volunteer on Warm Coats for Northside Families.",
    kind: "volunteer",
    priority: "normal",
    action: "review_volunteer",
    entityType: "volunteer_application",
    entityId: "va-02",
    read: false,
    createdAt: past(1),
  },
  {
    id: "ntf-03",
    audience: "organizer",
    recipientId: "usr-organizer",
    title: "New contribution · Blanket Drive",
    body: "Ava Chen contributed $40 to Blanket Drive for Riverside Shelters. $38.00 was added to the private campaign pool.",
    kind: "fund",
    priority: "normal",
    action: "none",
    entityType: "donation",
    entityId: "don-08",
    read: false,
    createdAt: past(1),
  },
  {
    id: "ntf-04",
    audience: "admin",
    title: "Organizer application · Hope Brigade",
    body: "A new organization application from Hope Brigade is waiting for review.",
    kind: "application",
    priority: "high",
    action: "review_application",
    entityType: "organizer_application",
    entityId: "app-01",
    read: false,
    createdAt: past(1),
  },
  {
    id: "ntf-05",
    audience: "admin",
    title: "Ad creative awaiting review · Trailhead Outfitters",
    body: "A new direct-fund ad creative is waiting for policy review before it can serve.",
    kind: "ad",
    priority: "high",
    action: "review_ad",
    entityType: "ad",
    entityId: "ad-06",
    read: false,
    createdAt: past(1),
  },
  {
    id: "ntf-06",
    audience: "admin",
    title: "Organizer application · Second Street Mutual Aid",
    body: "A video call is scheduled; check the application notes before the call.",
    kind: "application",
    priority: "normal",
    action: "review_application",
    entityType: "organizer_application",
    entityId: "app-05",
    read: false,
    createdAt: past(1),
  },
  {
    id: "ntf-07",
    audience: "advertiser",
    recipientId: "usr-advertiser",
    title: "Your campaign pool is live",
    body: "Hearth & Home · Blanket Drive is serving views. 97% of each qualified view goes to Blanket Drive for Riverside Shelters.",
    kind: "ad",
    priority: "normal",
    action: "none",
    entityType: "pool",
    entityId: "pool-01",
    read: false,
    createdAt: past(1),
  },
  {
    id: "ntf-08",
    audience: "donor",
    recipientId: "usr-donor",
    title: "Your volunteer application was approved",
    body: "Nadia Osei approved your campaign-scoped application for Winter Boots for School Routes.",
    kind: "volunteer",
    priority: "normal",
    action: "none",
    entityType: "volunteer_application",
    entityId: "va-04",
    read: false,
    createdAt: past(12),
  },
];

export function createDemoDatabase(): DatabaseState {
  return {
    version: 3,
    seededAt: new Date().toISOString(),
    sessionUserId: null,
    organization: {
      name: "WarmConnect",
      status: "demo",
      location: "Riverside Community Hub, Portland, OR",
      contactEmail: "hello@warmconnect.demo",
      auditNote:
        "WarmConnect is a demonstration product. Every donor, organizer, sponsor and figure here is fictional sample data stored only in this browser.",
    },
    users,
    campaigns,
    donations,
    volunteerApplications,
    poolEntries,
    advertisers,
    walletEntries,
    adPools,
    ads,
    adViews: seededViews,
    organizerApplications,
    vettedOrganizations,
    directGrants,
    activity: activityEvents,
    notifications,
  };
}
