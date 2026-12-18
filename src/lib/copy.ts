export const DONATION_FEE_HINTS = {
  campaign:
    "A 5% platform fee applies. 95% of every contribution goes straight into this campaign's private pool for its head organizer to spend.",
  direct:
    "A 15% platform fee applies. 85% of every contribution goes to the WarmConnect Direct Fund for grants to vetted organizations.",
  ads:
    "Every qualified ad view bills the advertiser's prepaid pool once. 97% of the view cost goes to the campaign or Direct Fund; 3% supports WarmConnect.",
} as const;

export const AD_PACING_HINTS = {
  hardCap:
    "Prepaid pools are a hard cap: total spend can never exceed the amount you funded, and serving stops automatically when the pool is used up.",
  dailyBudget:
    "Daily budget = remaining pool budget ÷ days remaining. Larger daily budgets increase the daily view target and unlock longer creative runtimes (15–30s).",
  flexibility:
    "Meta-informed pacing reference only: real ad platforms average daily budgets and may allow up to 25% flexibility on some days. This demo keeps a strict cap and shows the +25% reference figure for comparison.",
  qualification:
    "A view qualifies after 10 watched seconds (simulated at 4× speed in the demo). Each qualified view is billed once at the pool's CPV.",
  split: "97% of each billed view goes to the selected campaign or the WarmConnect Direct Fund. 3% is the platform share.",
} as const;
