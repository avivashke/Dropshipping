import type {
  CartItemInput,
  FulfillmentType,
  PdfKind,
  PricedCartItem,
  Product,
  ShippingZone,
  SupportedCurrency,
} from '../types';

export const CURRENCY_RATES: Record<
  SupportedCurrency,
  { symbol: string; rate: number; label: string }
> = {
  USD: { symbol: '$', rate: 1, label: 'USD ($)' },
  EUR: { symbol: '€', rate: 0.92, label: 'EUR (€)' },
  GBP: { symbol: '£', rate: 0.79, label: 'GBP (£)' },
};

export const PROMO_CODES: Record<
  string,
  { percentOff?: number; freeShipping?: boolean; label: string }
> = {
  WELCOME10: { percentOff: 10, label: '10% Welcome Discount' },
  QUIET15: { percentOff: 15, label: '15% Studio Member Discount' },
  FREESHIP: { freeShipping: true, label: 'Free Worldwide Print Shipping' },
};

export const SHIPPING_ZONES: ShippingZone[] = [
  {
    code: 'US',
    name: 'United States',
    hub: 'Charlotte, NC & Phoenix, AZ Print Hubs',
    carrier: 'USPS Priority / UPS Ground',
    dispatchDays: [1, 2],
    transitDays: [3, 5],
    shippingUsdCents: 690,
    freeThresholdUsdCents: 4500,
    taxNote: 'Pay with Visa, Mastercard, Amex, or PayPal — printed domestically inside the US.',
  },
  {
    code: 'GB',
    name: 'United Kingdom',
    hub: 'London & Manchester Print Hubs',
    carrier: 'Royal Mail Tracked 48 / DPD',
    dispatchDays: [1, 2],
    transitDays: [2, 4],
    shippingUsdCents: 590,
    freeThresholdUsdCents: 4500,
    taxNote: 'Printed locally in the UK — fast tracked delivery in GBP with zero customs delay.',
  },
  {
    code: 'EU',
    name: 'European Union (DE, FR, NL, ES, IT...)',
    hub: 'Frankfurt & Amsterdam EU Print Hubs',
    carrier: 'DHL Parcel / DPD Europe',
    dispatchDays: [1, 2],
    transitDays: [3, 6],
    shippingUsdCents: 690,
    freeThresholdUsdCents: 4500,
    taxNote: 'Dispatched inside the EU in EUR — no cross-border import duties.',
  },
  {
    code: 'IL',
    name: 'Israel',
    hub: 'EU Mediterranean Express Hub',
    carrier: 'DHL Express / Israel Post Tracked',
    dispatchDays: [1, 2],
    transitDays: [5, 8],
    shippingUsdCents: 890,
    freeThresholdUsdCents: 5000,
    taxNote: 'Instant PDF delivered immediately; tracked parcel ships duty-clear under threshold.',
  },
  {
    code: 'CA',
    name: 'Canada',
    hub: 'Toronto & Vancouver Print Hubs',
    carrier: 'Canada Post Expedited / UPS',
    dispatchDays: [1, 2],
    transitDays: [3, 6],
    shippingUsdCents: 790,
    freeThresholdUsdCents: 4500,
    taxNote: 'Printed domestically in Canada — secure checkout with Visa, Mastercard, or PayPal.',
  },
  {
    code: 'AU',
    name: 'Australia & New Zealand',
    hub: 'Sydney & Melbourne Print Hubs',
    carrier: 'Australia Post eParcel Tracked',
    dispatchDays: [1, 2],
    transitDays: [3, 6],
    shippingUsdCents: 790,
    freeThresholdUsdCents: 4500,
    taxNote: 'Printed locally in Australia — tracked domestic courier delivery.',
  },
  {
    code: 'ROW',
    name: 'Rest of World (140+ countries)',
    hub: 'Nearest Regional Print Hub (US / EU / SG)',
    carrier: 'DHL Global Mail Tracked',
    dispatchDays: [2, 3],
    transitDays: [6, 11],
    shippingUsdCents: 990,
    freeThresholdUsdCents: 5500,
    taxNote: 'Instant PDF opens immediately; global Visa/Mastercard & PayPal checkout supported.',
  },
];

export const DEFAULT_PRODUCTS: Product[] = [
  {
    slug: 'weekly-reset-planner',
    name: 'The Weekly Reset Planner',
    tagline: 'One page a week. Everything out of your head and into a plan.',
    category: 'planners',
    kind: 'single',
    priceUsdCents: 1400,
    compareAtUsdCents: 2200,
    printAddonUsdCents: 1400,
    pageCount: 7,
    imageUrl: '/images/weekly.jpg',
    badge: 'Best seller',
    bestseller: true,
    summary:
      'A seven-page undated planning system for the week ahead: top priorities, clean Mon–Sun grid, meals, brain dump, and a fifteen-minute Sunday reset.',
    includes: [
      'Weekly spread with Mon–Sun writing space',
      'Top three priorities + wins box',
      'Brain dump & next-week inbox',
      'Meal plan with grocery column',
      'Weekly review prompts',
      '15-minute Sunday Reset checklist',
      'A4 + US Letter print-ready PDFs',
    ],
    goodFor: ['Freelancers', 'Busy households', 'Paper-first planners'],
    pdf: 'weekly',
  },
  {
    slug: 'daily-focus-planner',
    name: 'The Daily Focus Planner',
    tagline: 'A single page that replaces three to-do apps.',
    category: 'planners',
    kind: 'single',
    priceUsdCents: 900,
    compareAtUsdCents: 1400,
    printAddonUsdCents: 1200,
    pageCount: 5,
    imageUrl: '/images/daily.jpg',
    badge: 'Focus favorite',
    bestseller: false,
    summary:
      'Five focused pages for one clear day at a time: three priorities, 6am–9pm hourly timeline, two deep-work blocks, and a two-minute evening shutdown.',
    includes: [
      'Daily spread with 6am–9pm timeline',
      'Top three + Not Today parking lot',
      'Two deep-work focus blocks',
      'End-of-day shutdown prompts',
      'A4 + US Letter print-ready PDFs',
    ],
    goodFor: ['Deep work', 'Students', 'Remote teams'],
    pdf: 'daily',
  },
  {
    slug: 'habit-tracker-pack',
    name: 'The Habit Tracker Pack',
    tagline: 'Mark the day. Watch the streak build itself.',
    category: 'habits',
    kind: 'single',
    priceUsdCents: 1200,
    compareAtUsdCents: 1800,
    printAddonUsdCents: 1200,
    pageCount: 4,
    imageUrl: '/images/habit.jpg',
    badge: null,
    bestseller: false,
    summary:
      'A monthly 12-habit grid, a 66-day neural streak tracker, and a short weekly reflection — clean, tactile habit building without notification fatigue.',
    includes: [
      'Monthly grid for 12 habits x 31 days',
      '66-day streak tracker',
      'Weekly habit reflection page',
      'A4 + US Letter print-ready PDFs',
    ],
    goodFor: ['Morning routines', 'Training plans', 'Reading goals'],
    pdf: 'habit',
  },
  {
    slug: 'home-systems-binder',
    name: 'The Home Systems Binder',
    tagline: 'Stop re-deciding how your house runs.',
    category: 'home',
    kind: 'single',
    priceUsdCents: 1600,
    compareAtUsdCents: 2400,
    printAddonUsdCents: 1600,
    pageCount: 8,
    imageUrl: '/images/home.jpg',
    badge: null,
    bestseller: false,
    summary:
      'Eight calm operational sheets for a tidy home: cleaning zones, seasonal maintenance log, household inventory, trades contacts, and monthly reset.',
    includes: [
      'Weekly cleaning routine by zone',
      'Monthly deep-clean checklist',
      'Home maintenance & warranty log',
      'Household inventory sheet',
      'Trades & emergency directory',
      'Seasonal reset checklist',
      'A4 + US Letter print-ready PDFs',
    ],
    goodFor: ['New homeowners', 'Renters', 'Shared households'],
    pdf: 'home',
  },
  {
    slug: 'simple-budget-planner',
    name: 'The Simple Budget Planner',
    tagline: 'One month, one page, no spreadsheet.',
    category: 'finance',
    kind: 'single',
    priceUsdCents: 1500,
    compareAtUsdCents: 2200,
    printAddonUsdCents: 1400,
    pageCount: 8,
    imageUrl: '/images/budget.jpg',
    badge: null,
    bestseller: false,
    summary:
      'A clear printable budget you will actually keep up with: income & fixed costs, bills calendar, savings goal bars, debt payoff log, and monthly net check-in.',
    includes: [
      'Monthly budget sheet (income + expenses)',
      'Bills & subscriptions calendar',
      'Savings goals with progress bars',
      'Debt payoff log',
      'Monthly check-in & net total',
      'A4 + US Letter print-ready PDFs',
    ],
    goodFor: ['First budgets', 'Debt payoff', 'Goal savers'],
    pdf: 'budget',
  },
  {
    slug: 'complete-collection',
    name: 'The Complete Quietfold Collection',
    tagline: 'Every planner in the studio, in one 30-page master edition.',
    category: 'bundles',
    kind: 'bundle',
    priceUsdCents: 3900,
    compareAtUsdCents: 6600,
    printAddonUsdCents: 2200,
    pageCount: 30,
    imageUrl: '/images/collection.jpg',
    badge: 'Save 41%',
    bestseller: true,
    summary:
      'All five signature planners in one cohesive system plus the bonus Reset Checklist. Instant A4 & US Letter PDFs — or add spiral-bound global print delivery.',
    includes: [
      'The Weekly Reset Planner (7 pages)',
      'The Daily Focus Planner (5 pages)',
      'The Habit Tracker Pack (4 pages)',
      'The Home Systems Binder (8 pages)',
      'The Simple Budget Planner (8 pages)',
      'Bonus: The Reset Checklist (2 pages)',
      'A4 + US Letter PDFs, undated forever',
    ],
    goodFor: ['Starting fresh', 'Gifting', 'Complete desk reset'],
    pdf: 'bundle',
  },
  {
    slug: 'reset-checklist',
    name: 'The Reset Checklist',
    tagline: 'A free two-page reset for your week and your home.',
    category: 'free',
    kind: 'free',
    priceUsdCents: 0,
    compareAtUsdCents: null,
    printAddonUsdCents: 0,
    pageCount: 2,
    imageUrl: '/images/checklist.jpg',
    badge: 'Free sample',
    bestseller: false,
    summary:
      'Try our typography and paper layout free: a fifteen-minute Sunday reset and a one-page calm house reset in both A4 and US Letter.',
    includes: ['15-minute Sunday reset checklist', 'One-page house reset sheet', 'A4 + US Letter PDFs'],
    goodFor: ['Trying Quietfold', 'Calmer Sundays'],
    pdf: 'free',
  },
  {
    slug: 'gentle-weekly-reset',
    name: 'The Gentle Weekly Reset Kit',
    tagline: 'One room a day. Twenty minutes. A calm house, without the overwhelm.',
    category: 'home',
    kind: 'single',
    priceUsdCents: 1200,
    compareAtUsdCents: 1800,
    printAddonUsdCents: 1400,
    pageCount: 15,
    imageUrl: '/images/gentle-weekly-reset.jpg',
    badge: 'NEW',
    bestseller: false,
    summary:
      'A 15-page undated viral-ready reset system: fridge-friendly weekly zone plan, morning and evening reset checklists, five room-by-room 20-minute room resets, a 10-minute guests-are-coming reset, brain dump, and 12-week reset tracker.',
    includes: [
      'Fridge-friendly weekly zone plan (Mon-Sun)',
      'Morning + evening reset checklists',
      'Five 20-minute room resets: kitchen, bathroom, living, bedroom, entrance',
      '10-minute guests-are-coming emergency reset',
      'Brain dump + tomorrow list',
      '12-week reset tracker + monthly deep-zone page',
      'A4 + US Letter print-ready PDFs (plus Goodnotes)',
    ],
    goodFor: ['Overwhelmed renters', 'Busy parents', 'Fridge-plan lovers', 'ADHD-friendly routines'],
    pdf: 'reset',
    draft: true,
  },
];

export function convertUsdCents(usdCents: number, currency: SupportedCurrency): number {
  const rate = CURRENCY_RATES[currency]?.rate ?? 1;
  return Math.round(usdCents * rate);
}

export function formatMoney(cents: number, currency: SupportedCurrency = 'USD'): string {
  const symbol = CURRENCY_RATES[currency]?.symbol ?? '$';
  const value = cents / 100;
  return value % 1 === 0 ? `${symbol}${value}` : `${symbol}${value.toFixed(2)}`;
}

export function getProduct(slug: string, list: Product[] = DEFAULT_PRODUCTS): Product | undefined {
  return list.find((p) => p.slug === slug);
}

export function getShippingZone(countryCode: string): ShippingZone {
  const code = (countryCode || 'US').toUpperCase();
  const euCountries = new Set([
    'DE', 'FR', 'NL', 'ES', 'IT', 'BE', 'AT', 'SE', 'DK', 'FI', 'IE', 'PT', 'PL', 'CZ', 'GR', 'EU',
  ]);
  const key = euCountries.has(code) ? 'EU' : code === 'NZ' ? 'AU' : code;
  return SHIPPING_ZONES.find((z) => z.code === key) || SHIPPING_ZONES[SHIPPING_ZONES.length - 1];
}

export async function loadProductsFromDb(db: D1Database): Promise<Product[]> {
  try {
    const res = await db
      .prepare('SELECT * FROM products WHERE active = 1 ORDER BY bestseller DESC, price_usd_cents ASC')
      .all<Record<string, unknown>>();
    if (!res.results || res.results.length === 0) return DEFAULT_PRODUCTS;

    return res.results.map((row) => ({
      slug: String(row.slug),
      name: String(row.name),
      tagline: String(row.tagline),
      category: String(row.category || 'planners'),
      kind: (row.kind as Product['kind']) || 'single',
      priceUsdCents: Number(row.price_usd_cents || 0),
      compareAtUsdCents: row.compare_at_usd_cents ? Number(row.compare_at_usd_cents) : null,
      printAddonUsdCents: Number(row.print_addon_usd_cents || 0),
      pageCount: Number(row.page_count || 6),
      imageUrl: String(row.image_url || '/images/weekly.jpg'),
      badge: row.badge ? String(row.badge) : null,
      bestseller: Boolean(row.bestseller),
      summary: String(row.summary || ''),
      includes: safeJsonArray(row.includes_json),
      goodFor: safeJsonArray(row.good_for_json),
      pdf: (row.pdf_kind as PdfKind) || 'weekly',
    }));
  } catch {
    return DEFAULT_PRODUCTS;
  }
}

function safeJsonArray(raw: unknown): string[] {
  if (typeof raw !== 'string') return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

export function priceCart(params: {
  items: CartItemInput[];
  products: Product[];
  currency: SupportedCurrency;
  fulfillmentType: FulfillmentType;
  shippingCountry: string;
  promoCode?: string;
}) {
  const pricedItems: PricedCartItem[] = [];
  let subtotalUsdCents = 0;
  let compareSubtotalUsdCents = 0;
  let totalUnits = 0;

  for (const input of params.items) {
    const product = getProduct(input.slug, params.products);
    if (!product || product.draft || product.priceUsdCents <= 0) continue;
    const qty = Math.min(20, Math.max(1, Math.floor(Number(input.qty) || 1)));
    const unitUsd =
      params.fulfillmentType === 'print_and_digital'
        ? product.priceUsdCents + product.printAddonUsdCents
        : product.priceUsdCents;
    const compareUnitUsd =
      (product.compareAtUsdCents ?? product.priceUsdCents) +
      (params.fulfillmentType === 'print_and_digital' ? product.printAddonUsdCents : 0);

    const unitCurrency = convertUsdCents(unitUsd, params.currency);
    const compareCurrency = convertUsdCents(compareUnitUsd, params.currency);

    subtotalUsdCents += unitUsd * qty;
    compareSubtotalUsdCents += compareUnitUsd * qty;
    totalUnits += qty;

    pricedItems.push({
      slug: product.slug,
      name: product.name,
      qty,
      unitUsdCents: unitUsd,
      unitCurrencyCents: unitCurrency,
      lineCurrencyCents: unitCurrency * qty,
      compareAtCurrencyCents: compareCurrency * qty,
      imageUrl: product.imageUrl,
      pdf: product.pdf,
    });
  }

  const subtotalCurrencyCents = pricedItems.reduce((acc, i) => acc + i.lineCurrencyCents, 0);

  // Automatic 15% multi-item bundle discount when buying 2+ separate planners (and not already buying only the bundle)
  const hasBundle = pricedItems.some((i) => i.slug === 'complete-collection');
  let bundleDiscountCents = 0;
  if (totalUnits >= 2 && !hasBundle) {
    bundleDiscountCents = Math.round(subtotalCurrencyCents * 0.15);
  }

  // Promo code discount
  const normalizedPromo = (params.promoCode || '').trim().toUpperCase();
  const promo = normalizedPromo ? PROMO_CODES[normalizedPromo] : undefined;
  let promoDiscountCents = 0;
  if (promo?.percentOff) {
    promoDiscountCents = Math.round(
      (subtotalCurrencyCents - bundleDiscountCents) * (promo.percentOff / 100)
    );
  }

  const discountCents = bundleDiscountCents + promoDiscountCents;

  // Shipping calculation
  const zone = getShippingZone(params.shippingCountry);
  let shippingUsdCents = 0;
  if (params.fulfillmentType === 'print_and_digital') {
    const netUsd = Math.max(0, subtotalUsdCents - Math.round((discountCents / (CURRENCY_RATES[params.currency]?.rate || 1))));
    const qualifiesFree = netUsd >= zone.freeThresholdUsdCents || Boolean(promo?.freeShipping);
    shippingUsdCents = qualifiesFree ? 0 : zone.shippingUsdCents;
  }
  const shippingCents = convertUsdCents(shippingUsdCents, params.currency);
  const amountCents = Math.max(0, subtotalCurrencyCents - discountCents + shippingCents);

  return {
    items: pricedItems,
    subtotalCents: subtotalCurrencyCents,
    compareSubtotalCents: convertUsdCents(compareSubtotalUsdCents, params.currency),
    bundleDiscountCents,
    promoDiscountCents,
    discountCents,
    appliedPromo: promo ? normalizedPromo : null,
    appliedPromoLabel: promo?.label || null,
    shippingCents,
    shippingZone: zone,
    freeShippingRemainingCents:
      params.fulfillmentType === 'print_and_digital' && shippingCents > 0
        ? Math.max(
            0,
            convertUsdCents(zone.freeThresholdUsdCents, params.currency) -
              (subtotalCurrencyCents - discountCents)
          )
        : 0,
    amountCents,
    currency: params.currency,
  };
}
