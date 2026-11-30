export type MockKind = "weekly" | "daily" | "habit" | "home" | "budget" | "collection";
export type PdfKind = "weekly" | "daily" | "habit" | "home" | "budget" | "bundle" | "free";

export type Product = {
  slug: string;
  name: string;
  tagline: string;
  /** price in cents (USD) */
  price: number;
  compareAt?: number;
  pageCount: number;
  image: string;
  badge?: string;
  bestseller?: boolean;
  summary: string;
  includes: string[];
  goodFor: string[];
  mock: MockKind;
  pdf: PdfKind;
  kind: "single" | "bundle" | "free";
};

export const PRODUCTS: Product[] = [
  {
    slug: "weekly-reset-planner",
    name: "The Weekly Reset Planner",
    tagline: "One page a week. Everything out of your head and into a plan.",
    price: 1400,
    compareAt: 2200,
    pageCount: 7,
    image: "/images/weekly.jpg",
    bestseller: true,
    badge: "Best seller",
    summary:
      "A seven-page printable system for the week ahead: priorities, a clean day grid, meals, a brain dump and a fifteen-minute Sunday reset.",
    includes: [
      "Weekly spread with Mon–Sun writing space",
      "Top three priorities + a wins box",
      "Brain dump and next-week list",
      "Meal plan with a grocery column",
      "Weekly review prompts",
      "The Sunday Reset checklist",
      "A4 + US Letter PDFs, undated",
    ],
    goodFor: ["Freelancers", "Busy households", "Anyone who plans on paper"],
    mock: "weekly",
    pdf: "weekly",
    kind: "single",
  },
  {
    slug: "daily-focus-planner",
    name: "The Daily Focus Planner",
    tagline: "A single page that replaces three to-do apps.",
    price: 900,
    compareAt: 1400,
    pageCount: 5,
    image: "/images/daily.jpg",
    summary:
      "Five pages for one clear day at a time: three priorities, an hourly timeline, two focus blocks and a two-minute shutdown.",
    includes: [
      "Daily page with a 6am–9pm timeline",
      "Top three + a 'not today' parking lot",
      "Two focus blocks with space for notes",
      "End-of-day shutdown prompts",
      "A4 + US Letter PDFs, undated",
    ],
    goodFor: ["Deep work", "Students", "Remote teams"],
    mock: "daily",
    pdf: "daily",
    kind: "single",
  },
  {
    slug: "habit-tracker-pack",
    name: "The Habit Tracker Pack",
    tagline: "Mark the day. Watch the streak build itself.",
    price: 1200,
    compareAt: 1800,
    pageCount: 4,
    image: "/images/habit.jpg",
    summary:
      "A monthly habit grid, a 66-day streak tracker and a short weekly review — the boring, effective version of habit tracking.",
    includes: [
      "Monthly grid for up to 12 habits × 31 days",
      "66-day streak tracker",
      "Weekly habit review page",
      "A4 + US Letter PDFs, undated",
    ],
    goodFor: ["Morning routines", "Training plans", "Reading goals"],
    mock: "habit",
    pdf: "habit",
    kind: "single",
  },
  {
    slug: "home-systems-binder",
    name: "The Home Systems Binder",
    tagline: "Stop re-deciding how your house runs.",
    price: 1600,
    compareAt: 2400,
    pageCount: 8,
    image: "/images/home.jpg",
    summary:
      "Eight pages of the boring lists that make a home feel calm: cleaning zones, maintenance log, inventory, contacts and the seasonal reset.",
    includes: [
      "Weekly cleaning routine by zone",
      "Monthly deep-clean checklist",
      "Home maintenance log",
      "Household inventory and warranty notes",
      "Trades and emergency contacts",
      "Seasonal reset checklist",
      "A4 + US Letter PDFs, undated",
    ],
    goodFor: ["New homeowners", "Renters", "Shared flats"],
    mock: "home",
    pdf: "home",
    kind: "single",
  },
  {
    slug: "simple-budget-planner",
    name: "The Simple Budget Planner",
    tagline: "One month, one page, no spreadsheet.",
    price: 1500,
    compareAt: 2200,
    pageCount: 8,
    image: "/images/budget.jpg",
    summary:
      "A printable budget you will actually keep up with: income and fixed costs, a bills calendar, savings goals, a debt log and a monthly check-in.",
    includes: [
      "Monthly budget sheet (income + expenses)",
      "Bills and subscriptions tracker",
      "Savings goals with progress bars",
      "Debt payoff log",
      "Monthly check-in and net total",
      "A4 + US Letter PDFs, undated",
    ],
    goodFor: ["First budgets", "Debt payoff", "Saving for something"],
    mock: "budget",
    pdf: "budget",
    kind: "single",
  },
  {
    slug: "complete-collection",
    name: "The Complete Quietfold Collection",
    tagline: "Every planner in the studio, in one 30-page book.",
    price: 3900,
    compareAt: 6600,
    pageCount: 30,
    image: "/images/collection.jpg",
    badge: "Save 41%",
    summary:
      "All five planners in a single print-ready PDF, plus the Reset Checklist. The cheapest way to own the whole system.",
    includes: [
      "The Weekly Reset Planner (7 pages)",
      "The Daily Focus Planner (5 pages)",
      "The Habit Tracker Pack (4 pages)",
      "The Home Systems Binder (8 pages)",
      "The Simple Budget Planner (8 pages)",
      "The Reset Checklist (2 pages, bonus)",
      "A4 + US Letter PDFs, undated",
    ],
    goodFor: ["New to paper planning", "Gifting", "Starting over"],
    mock: "collection",
    pdf: "bundle",
    kind: "bundle",
  },
  {
    slug: "reset-checklist",
    name: "The Reset Checklist",
    tagline: "A free two-page reset for your week and your home.",
    price: 0,
    pageCount: 2,
    image: "/images/checklist.jpg",
    summary:
      "The free two-page checklist from the studio: a fifteen-minute Sunday reset and a one-page house reset.",
    includes: ["Sunday reset, fifteen minutes", "The one-page house reset", "A4 + US Letter PDF"],
    goodFor: ["Trying the studio", "A calmer Sunday"],
    mock: "weekly",
    pdf: "free",
    kind: "free",
  },
];

export const PAID_PRODUCTS = PRODUCTS.filter((p) => p.kind !== "free");
export const BUNDLE = PRODUCTS.find((p) => p.kind === "bundle")!;
export const FREEBIE = PRODUCTS.find((p) => p.kind === "free")!;

export function getProduct(slug: string): Product | undefined {
  return PRODUCTS.find((p) => p.slug === slug);
}

export function formatMoney(cents: number): string {
  const value = cents / 100;
  return value % 1 === 0 ? `$${value}` : `$${value.toFixed(2)}`;
}

export function savings(p: Product): number {
  return p.compareAt ? p.compareAt - p.price : 0;
}

export type CartLine = { slug: string; qty: number };

export function cartTotals(lines: CartLine[]) {
  const items = lines
    .map((l) => {
      const product = getProduct(l.slug);
      return product && product.price > 0 ? { product, qty: Math.max(1, l.qty) } : null;
    })
    .filter((v): v is { product: Product; qty: number } => Boolean(v));

  const subtotal = items.reduce((sum, i) => sum + i.product.price * i.qty, 0);
  const compare = items.reduce(
    (sum, i) => sum + (i.product.compareAt ?? i.product.price) * i.qty,
    0,
  );
  return { items, subtotal, compare, saving: Math.max(0, compare - subtotal) };
}
