# Pricing Test Matrix — UNAPPROVED (prep only)

**STATUS: UNAPPROVED.** Plan only. No price changes live, no tests running, no spend. Baseline prices are the current draft values: **$12 digital / $18 compare-at / $14 print addon**. Awaiting Aviv's approval before any test runs.

**Product:** The Gentle Weekly Reset Kit (slug `gentle-weekly-reset`).
**Currency:** USD (convertUsdCents handles other currencies).
**Compare-at ratio baseline:** 12/18 = 33% off anchor (verified).

## Test design
- Channel: Quietfold storefront (primary test bed) + Etsy (secondary, manual).
- Traffic source: Pinterest pins (4 pins) + organic search. Keep pin set constant during a test so price is the only variable.
- Duration per variant: 14 days minimum (Pinterest lag). Minimum 200 sessions per arm before calling a winner.
- Primary metric: conversion rate (sessions -> purchase). Secondary: revenue per visitor, refund rate, print-addon attach rate.
- Do not run more than one price test at a time on the same product.

## Baseline (Control)
| Field | Value |
|---|---|
| Digital price | $12.00 |
| Compare-at | $18.00 |
| Discount shown | 33% off |
| Print addon | $14.00 |
| Total with print | $26.00 |

## Test variants

### Test A — Lower digital entry ($10)
| Field | Value |
|---|---|
| Digital price | $10.00 |
| Compare-at | $15.00 |
| Discount shown | 33% off |
| Print addon | $12.00 |
| Total with print | $22.00 |
Hypothesis: lower barrier lifts conversion enough to beat baseline revenue per visitor. Risk: anchors "cheap" and lowers perceived value.

### Test B — Higher anchor ($14 digital / $21 compare)
| Field | Value |
|---|---|
| Digital price | $14.00 |
| Compare-at | $21.00 |
| Discount shown | 33% off |
| Print addon | $16.00 |
| Total with print | $30.00 |
Hypothesis: higher price with same 33% ratio signals premium; conversion drops but revenue per visitor rises. Winner if revenue per visitor +20% with conversion drop <25%.

### Test C — Same price, higher compare-at ($12 / $24)
| Field | Value |
|---|---|
| Digital price | $12.00 |
| Compare-at | $24.00 |
| Discount shown | 50% off |
| Print addon | $14.00 |
| Total with print | $26.00 |
Hypothesis: larger visible discount lifts clicks without changing real price. Risk: Etsy/FTC scrutiny if compare-at is not a real prior price; only run if $24 was a real listed price for >=30 days.

### Test D — Print-addon push ($12 / $18 / $12 addon)
| Field | Value |
|---|---|
| Digital price | $12.00 |
| Compare-at | $18.00 |
| Discount shown | 33% off |
| Print addon | $12.00 |
| Total with print | $24.00 |
Hypothesis: cheaper addon lifts attach rate; total revenue per buyer rises even if digital conversion flat.

### Test E — Bundle teaser (base kit + variant later)
Not applicable until second variant is built and approved. Placeholder: "Buy both editions for $18" once ADHD edition exists. Do not run now.

## Decision rules
- Winner = highest revenue per visitor with conversion within 15% of baseline.
- If two variants tie within 5% revenue per visitor, keep the lower price (fewer refunds, better reviews).
- Revert to baseline if refund rate rises above 3% or any chargeback occurs.
- Log results in this file with dates and sample sizes before the next test.

## Guardrails (must hold)
- Never change price on Etsy and storefront in the same 48 hours (confuses analytics).
- Never run a test during a pin viral spike (wait for stable traffic).
- Keep `compareAtUsdCents` honest: only use a compare-at that was a real price for >=30 days.
- No spend on ads to manufacture traffic for a test.

## What is NOT done
- No prices changed. No tests running. No spend. Awaiting approval.