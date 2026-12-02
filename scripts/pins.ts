/**
 * Builds Pinterest-ready pin images from the real planner pages.
 *
 *   bun run pins
 *
 * Every pin is composed as a 1000x1500 PDF (cream paper, serif headline, the
 * actual first page of the product PDF) and then converted to PNG with `sips`.
 * Output: public/pins/*.png  +  docs/PINS.md (title, description, board).
 *
 * No extra dependencies: pdf-lib is already the PDF engine, sips ships with macOS.
 */
import { execFileSync } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import type { PDFFont, RGB } from "pdf-lib";
import { buildPdf } from "../src/lib/pdf/build";
import { PRODUCTS } from "../src/lib/catalog";
import type { Product } from "../src/lib/catalog";

const W = 1000;
const H = 1500;
const OUT_DIR = "public/pins";
const SITE = "https://quietfold.avivashke95.workers.dev";

const INK: RGB = rgb(0.137, 0.125, 0.11);
const MUTED: RGB = rgb(0.48, 0.45, 0.41);
const HAIR: RGB = rgb(0.8, 0.77, 0.72);
const CLAY: RGB = rgb(0.7, 0.33, 0.22);
const CLAY_LIGHT: RGB = rgb(0.85, 0.72, 0.64);
const TINT: RGB = rgb(0.973, 0.953, 0.91);
const PAPER: RGB = rgb(1, 0.996, 0.988);
const DARK_PAPER: RGB = rgb(0.81, 0.78, 0.72);

type Fonts = { serif: PDFFont; sans: PDFFont; bold: PDFFont };

type Variant = {
  layout: "editorial" | "band";
  kicker: string;
  /** Line breaks are explicit; long lines are wrapped automatically. */
  headline: string;
  sub: string;
  /** Pinterest pin title (max 100 chars). */
  title: string;
  /** Pinterest pin description (keyword-rich, max 500 chars). */
  description: string;
};

type PinSpec = { product: Product; variants: Variant[] };

const PLANNER = (slug: string) => PRODUCTS.find((p) => p.slug === slug)!;

const SPECS: PinSpec[] = [
  {
    product: PLANNER("weekly-reset-planner"),
    variants: [
      {
        layout: "editorial",
        kicker: "PRINTABLE WEEKLY PLANNER",
        headline: "A calmer week,\non one page.",
        sub: "Undated · prints on A4 or US Letter · $14",
        title: "Printable Weekly Planner — Undated Weekly Reset Plan, A4 + US Letter",
        description:
          "A seven-page printable weekly planner: Mon–Sun writing space, top three priorities, meal plan and a brain dump. Undated, so it works any week of any year. Print at home on A4 or US Letter, or use it on a tablet. Instant PDF download from Quietfold.",
      },
      {
        layout: "band",
        kicker: "SUNDAY RESET",
        headline: "Fifteen minutes\non Sunday.",
        sub: "The weekly reset checklist that sets up the week",
        title: "Sunday Reset Checklist — 15-Minute Weekly Reset Printable",
        description:
          "The fifteen-minute Sunday reset: clear the surfaces, empty the head, pick three priorities and start Monday without the panic. Part of the printable Weekly Reset Planner, undated and print-ready in A4 and US Letter. Instant download, print forever.",
      },
      {
        layout: "editorial",
        kicker: "PAPER, NOT AN APP",
        headline: "Everything out\nof your head.",
        sub: "Priorities, a brain dump, one clean week grid",
        title: "Weekly Planner Printable — Brain Dump & Priority Page",
        description:
          "If three apps and zero finished tasks sounds familiar, this is the antidote: one page a week with a clean grid, a top-three list and a brain dump for everything else. Printable PDF, A4 and US Letter, no subscription and nothing to ship.",
      },
      {
        layout: "band",
        kicker: "UNDATED PLANNER",
        headline: "Start any week.\nAny year.",
        sub: "No year printed anywhere · reprint forever",
        title: "Undated Weekly Planner Printable — Start Any Week",
        description:
          "Nothing expires: there is no year printed on any page, so the same PDF works next month and next year. Seven print-ready pages for the week, the meals, the review and the reset. A4 + US Letter included. Instant download.",
      },
    ],
  },
  {
    product: PLANNER("daily-focus-planner"),
    variants: [
      {
        layout: "editorial",
        kicker: "PRINTABLE DAILY PLANNER",
        headline: "Three things.\nThen the day.",
        sub: "One page a day · A4 + US Letter · $9",
        title: "Printable Daily Planner — Three Priorities & Hourly Timeline",
        description:
          "A one-page daily planner that replaces three to-do apps: three priorities, a 6am–9pm timeline, two focus blocks and a two-minute shutdown. Undated printable PDF in A4 and US Letter. Print a page a day at home.",
      },
      {
        layout: "band",
        kicker: "DEEP WORK DAY PAGE",
        headline: "Two blocks.\nThe rest waits.",
        sub: "Focus blocks with space for real notes",
        title: "Focus Day Planner Printable — Two Deep Work Blocks",
        description:
          "Built for days that need output, not activity: two protected focus blocks, a ·not today· parking lot, and a shutdown ritual so the day actually closes. Printable daily page, undated, A4 + US Letter. Instant PDF download.",
      },
      {
        layout: "editorial",
        kicker: "DAILY PAGE",
        headline: "Six to nine,\non one page.",
        sub: "An hourly line you can actually write on",
        title: "Hourly Daily Planner Printable — 6am to 9pm Day Page",
        description:
          "An hourly timeline for a real working day, with room to write instead of type. Print one page each morning, or a stack for the month. Undated printable daily planner in A4 and US Letter, instant download from Quietfold.",
      },
      {
        layout: "band",
        kicker: "THE TWO-MINUTE SHUTDOWN",
        headline: "End the day\non purpose.",
        sub: "A short shutdown list for a closed laptop",
        title: "Daily Shutdown Routine Printable — End of Day Checklist",
        description:
          "The last two minutes of the day decide tomorrow: close the loops, park the loose ends, write tomorrow's first task. Comes with the printable Daily Focus Planner, undated, A4 and US Letter PDF.",
      },
    ],
  },
  {
    product: PLANNER("habit-tracker-pack"),
    variants: [
      {
        layout: "editorial",
        kicker: "PRINTABLE HABIT TRACKER",
        headline: "Mark the day.\nBuild the streak.",
        sub: "12 habits × 31 days · A4 + US Letter · $12",
        title: "Printable Habit Tracker — Monthly Grid, 12 Habits × 31 Days",
        description:
          "A monthly habit grid for up to twelve habits across thirty-one days, plus a 66-day streak tracker and a short weekly review. Ticking a box beats opening another app. Undated printable PDF in A4 and US Letter.",
      },
      {
        layout: "band",
        kicker: "66-DAY STREAK",
        headline: "Sixty-six days.\nThen it sticks.",
        sub: "The streak tracker for one habit at a time",
        title: "66 Day Habit Tracker Printable — Streak Tracker PDF",
        description:
          "Sixty-six days is the honest length of a new habit. This page tracks one habit, one day at a time, so a broken streak is visible before it becomes a broken month. Printable PDF, A4 + US Letter, undated.",
      },
      {
        layout: "editorial",
        kicker: "HABIT GRID",
        headline: "Twelve habits.\nOne page.",
        sub: "Print it, stick it on the fridge",
        title: "Habit Tracker Printable — 12 Habits on One Page",
        description:
          "The boring, effective version of habit tracking: twelve rows, thirty-one columns, one page on the fridge. Undated, so a new month is a fresh copy. A4 and US Letter printable PDF, instant download.",
      },
      {
        layout: "band",
        kicker: "MORNING ROUTINE",
        headline: "The routine,\nnot the resolution.",
        sub: "A weekly review page for the habits that slip",
        title: "Morning Routine Habit Tracker Printable — Weekly Review",
        description:
          "Track the morning routine you actually want, then review it once a week instead of once a year. Includes the monthly grid, the 66-day streak page and a weekly habit review. Undated printable PDF, A4 + US Letter.",
      },
    ],
  },
  {
    product: PLANNER("home-systems-binder"),
    variants: [
      {
        layout: "editorial",
        kicker: "HOME BINDER PRINTABLE",
        headline: "Stop re-deciding\nhow your house runs.",
        sub: "Cleaning zones, maintenance, inventory · $16",
        title: "Home Management Binder Printables — Cleaning, Maintenance, Inventory",
        description:
          "Eight printable pages that make a home feel calm: cleaning routines by zone, a monthly deep-clean list, a maintenance log, household inventory and the trades and emergency contacts. Undated, A4 and US Letter, instant PDF.",
      },
      {
        layout: "band",
        kicker: "CLEANING SCHEDULE",
        headline: "One zone a day.\nNever the whole house.",
        sub: "A weekly cleaning routine you will keep",
        title: "Printable Cleaning Schedule by Zone — Weekly Cleaning Routine",
        description:
          "Split the house into zones and clean one a day instead of losing a Saturday. Printable weekly cleaning routine plus a monthly deep-clean checklist. Undated home binder pages, A4 and US Letter, instant download.",
      },
      {
        layout: "editorial",
        kicker: "MAINTENANCE LOG",
        headline: "The list you\nwish you had.",
        sub: "Filters, boiler, gutters, warranties",
        title: "Home Maintenance Log Printable — Service & Warranty Tracker",
        description:
          "Every filter change, service visit and warranty date on one page, so nothing is discovered by breaking. Printable home maintenance log and household inventory, undated, A4 and US Letter PDF.",
      },
      {
        layout: "band",
        kicker: "SEASONAL RESET",
        headline: "A house reset,\nin one page.",
        sub: "Spring, summer, autumn, winter",
        title: "Seasonal Home Reset Checklist Printable — Four Seasons",
        description:
          "A one-page seasonal reset for each season: what to air, wash, store and check before the weather turns. Part of the printable Home Systems Binder. Undated, A4 + US Letter, instant download from Quietfold.",
      },
    ],
  },
  {
    product: PLANNER("simple-budget-planner"),
    variants: [
      {
        layout: "editorial",
        kicker: "PRINTABLE BUDGET PLANNER",
        headline: "One month.\nOne page.",
        sub: "Income, fixed costs, what is left · $15",
        title: "Printable Budget Planner — One Page Monthly Budget",
        description:
          "A printable budget you will actually keep up with: money in, fixed costs, variable spending and one honest box for what is left. No spreadsheet, no subscription. Undated PDF in A4 and US Letter.",
      },
      {
        layout: "band",
        kicker: "BILLS TRACKER",
        headline: "Every bill,\none calendar.",
        sub: "No more surprise debits on the 14th",
        title: "Bill Payment Tracker Printable — Monthly Bills Calendar",
        description:
          "See every bill and subscription on one calendar before it leaves the account, and cancel what you forgot about. Printable bills tracker from the Simple Budget Planner, undated, A4 + US Letter.",
      },
      {
        layout: "editorial",
        kicker: "SAVINGS GOALS",
        headline: "Progress you\ncan see.",
        sub: "Goals, deadlines, a bar you fill in by hand",
        title: "Savings Goal Tracker Printable — Progress Chart PDF",
        description:
          "A savings page with a goal, a deadline and a bar you colour in by hand — because a number going up in an app is easy to ignore. Printable savings and debt payoff pages, undated, A4 and US Letter.",
      },
      {
        layout: "band",
        kicker: "DEBT PAYOFF",
        headline: "The debt log\nthat gets used.",
        sub: "Balance, rate, minimum, paid",
        title: "Debt Payoff Tracker Printable — Debt Log PDF",
        description:
          "One row per debt: balance, rate, minimum payment and what you actually paid this month. Printable debt payoff log plus a monthly check-in page. Undated, A4 and US Letter, instant download from Quietfold.",
      },
    ],
  },
  {
    product: PLANNER("complete-collection"),
    variants: [
      {
        layout: "band",
        kicker: "THE COMPLETE COLLECTION",
        headline: "Five planners.\nOne system.",
        sub: "30 pages · one download · $39",
        title: "Printable Planner Bundle — 5 Planners, 30 Pages, A4 + US Letter",
        description:
          "The whole studio in one print-ready book: weekly, daily, habits, home and budget planners, 30 pages, plus the Reset Checklist free. Save 41% against buying them one by one. Undated PDF, A4 and US Letter, instant download.",
      },
      {
        layout: "editorial",
        kicker: "PLANNER BUNDLE",
        headline: "Everything,\nfor less than two.",
        sub: "Five planners for $39 instead of $66",
        title: "Printable Planner Bundle — Weekly, Daily, Habit, Home & Budget",
        description:
          "Buy the collection instead of one planner: five undated printable planners, thirty pages, A4 and US Letter in the same download. One payment, no subscription, print any page as many times as you like.",
      },
      {
        layout: "band",
        kicker: "START OVER, ON PAPER",
        headline: "A full reset,\nin one PDF.",
        sub: "The week, the day, the house and the money",
        title: "Printable Life Reset Planner Bundle — Weekly, Home, Budget",
        description:
          "When everything needs a reset at once, print all of it: the week, the day, the habits, the house and the money in one PDF. Thirty undated pages, A4 and US Letter, instant download.",
      },
      {
        layout: "editorial",
        kicker: "THE WHOLE STUDIO",
        headline: "Week, day, habits,\nhouse and money.",
        sub: "One brand, one paper, one system",
        title: "Complete Printable Planner Set — Undated, Print at Home",
        description:
          "Five planners designed to sit next to each other on the same paper: same margins, same type, same quiet palette. Print the pages you need, when you need them. 30-page PDF, A4 and US Letter.",
      },
    ],
  },
  {
    product: PLANNER("reset-checklist"),
    variants: [
      {
        layout: "band",
        kicker: "FREE PRINTABLE",
        headline: "The fifteen-minute\nSunday reset.",
        sub: "Free PDF · A4 + US Letter",
        title: "Free Printable Sunday Reset Checklist — 15 Minute Weekly Reset",
        description:
          "A free two-page printable: the fifteen-minute Sunday reset and a one-page house reset. Clear the surfaces, empty your head, pick three priorities for the week. Free PDF in A4 and US Letter, no purchase needed.",
      },
      {
        layout: "editorial",
        kicker: "FREE DOWNLOAD",
        headline: "A house reset,\nin one page.",
        sub: "Free printable · print it today",
        title: "Free Printable House Reset Checklist — One Page Home Reset",
        description:
          "One page, twelve small jobs, a house that feels reset by dinner. Free printable house reset checklist from Quietfold Studio, A4 and US Letter PDF, download and print at home.",
      },
      {
        layout: "band",
        kicker: "FREE CHECKLIST",
        headline: "Start the week\nwithout the panic.",
        sub: "Two pages · no app · no account",
        title: "Free Weekly Reset Checklist Printable — Start the Week Calm",
        description:
          "The free checklist that makes Monday easier: fifteen minutes on Sunday, a short list, and a week that already has a plan. Printable PDF, A4 and US Letter. Free download from Quietfold Studio.",
      },
      {
        layout: "editorial",
        kicker: "FREE PRINTABLE PDF",
        headline: "Two pages.\nPrint it today.",
        sub: "A calmer week starts on paper",
        title: "Free Printable Checklist PDF — Weekly & Home Reset",
        description:
          "Two free printable pages: the weekly reset and the house reset. Print at home on plain paper, stick it on the fridge, start the week ahead of it. A4 and US Letter included.",
      },
    ],
  },
];

function wrapText(text: string, font: PDFFont, size: number, maxW: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (font.widthOfTextAtSize(next, size) > maxW && line) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function headlineLines(text: string, font: PDFFont, size: number, maxW: number): string[] {
  return text.split("\n").flatMap((part) => wrapText(part, font, size, maxW));
}

type DrawTextOpts = { size: number; font: PDFFont; color?: RGB; center?: boolean; right?: boolean };

function drawText(
  page: ReturnType<PDFDocument["addPage"]>,
  x: number,
  top: number,
  text: string,
  o: DrawTextOpts,
): void {
  const width = o.font.widthOfTextAtSize(text, o.size);
  const dx = o.center ? x - width / 2 : o.right ? x - width : x;
  page.drawText(text, {
    x: dx,
    y: H - top - o.size * 0.85,
    size: o.size,
    font: o.font,
    color: o.color ?? INK,
  });
}

async function composePin(
  product: Product,
  variant: Variant,
  pageBytes: Uint8Array,
  pageIndex: number,
): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const serif = await doc.embedFont(StandardFonts.TimesRomanBold);
  const sans = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const fonts: Fonts = { serif, sans, bold };

  const pin = doc.addPage([W, H]);
  const source = await PDFDocument.load(pageBytes);
  const pageCount = source.getPageCount();
  const sourceIndex = Math.min(pageIndex, pageCount - 1);
  const sourcePage = source.getPage(sourceIndex);
  const srcW = sourcePage.getWidth();
  const srcH = sourcePage.getHeight();
  const ratio = srcH / srcW;
  const [embedded] = await doc.embedPdf(pageBytes, [sourceIndex]);

  const editorial = variant.layout === "editorial";

  if (editorial) {
    pin.drawRectangle({ x: 0, y: 0, width: W, height: H, color: TINT });
    pin.drawRectangle({
      x: 40,
      y: 40,
      width: W - 80,
      height: H - 80,
      borderColor: HAIR,
      borderWidth: 1.4,
    });

    drawText(pin, W / 2, 108, variant.kicker, { size: 21, font: bold, color: CLAY, center: true });
    pin.drawLine({
      start: { x: W / 2 - 34, y: H - 152 },
      end: { x: W / 2 + 34, y: H - 152 },
      thickness: 2,
      color: CLAY,
    });

    const headSize = 82;
    const lines = headlineLines(variant.headline, serif, headSize, 820);
    let top = 186;
    for (const line of lines) {
      drawText(pin, W / 2, top, line, { size: headSize, font: serif, color: INK, center: true });
      top += 92;
    }

    const subSize = 27;
    for (const line of headlineLines(variant.sub, sans, subSize, 760)) {
      drawText(pin, W / 2, top + 14, line, { size: subSize, font: sans, color: MUTED, center: true });
      top += 36;
    }

    const imageTop = Math.max(top + 46, 486);
    const available = 1400 - imageTop;
    const imgH = Math.min(available, 900);
    const imgW = imgH / ratio;
    const imgX = (W - imgW) / 2;
    const imgY = H - imageTop - imgH;

    pin.drawRectangle({
      x: imgX + 14,
      y: imgY - 16,
      width: imgW,
      height: imgH,
      color: rgb(0.86, 0.84, 0.79),
      opacity: 0.55,
    });
    pin.drawRectangle({
      x: imgX,
      y: imgY,
      width: imgW,
      height: imgH,
      color: PAPER,
      borderColor: HAIR,
      borderWidth: 1,
    });
    pin.drawPage(embedded, { x: imgX, y: imgY, width: imgW, height: imgH });

    drawText(pin, 62, 1418, "quietfold.co", { size: 21, font: bold, color: INK });
    drawText(pin, W - 62, 1418, "Instant PDF · A4 + US Letter", {
      size: 19,
      font: sans,
      color: MUTED,
      right: true,
    });
    return doc.save();
  }

  // "band" layout: paper top, dark footer band with the headline.
  const bandTop = 980;
  pin.drawRectangle({ x: 0, y: 0, width: W, height: H, color: PAPER });
  pin.drawRectangle({ x: 0, y: 0, width: W, height: H - bandTop, color: INK });

  const imgH = 866;
  const imgW = imgH / ratio;
  const imgX = (W - imgW) / 2;
  const imgY = H - 62 - imgH;

  pin.drawRectangle({
    x: imgX + 16,
    y: imgY - 18,
    width: imgW,
    height: imgH,
    color: rgb(0.86, 0.84, 0.79),
    opacity: 0.6,
  });
  pin.drawRectangle({
    x: imgX,
    y: imgY,
    width: imgW,
    height: imgH,
    color: PAPER,
    borderColor: HAIR,
    borderWidth: 1,
  });
  pin.drawPage(embedded, { x: imgX, y: imgY, width: imgW, height: imgH });

  drawText(pin, W / 2, bandTop + 62, variant.kicker, {
    size: 21,
    font: bold,
    color: CLAY_LIGHT,
    center: true,
  });

  const headSize = 72;
  const lines = headlineLines(variant.headline, serif, headSize, 840);
  let top = bandTop + 112;
  for (const line of lines) {
    drawText(pin, W / 2, top, line, { size: headSize, font: serif, color: PAPER, center: true });
    top += 82;
  }

  const subSize = 24;
  for (const line of headlineLines(variant.sub, sans, subSize, 800)) {
    drawText(pin, W / 2, top + 18, line, { size: subSize, font: sans, color: DARK_PAPER, center: true });
    top += 32;
  }

  pin.drawLine({
    start: { x: 62, y: 78 },
    end: { x: W - 62, y: 78 },
    thickness: 1,
    color: rgb(0.32, 0.3, 0.28),
  });
  drawText(pin, 62, 1424, "quietfold.co", { size: 19, font: bold, color: PAPER });
  drawText(pin, W - 62, 1424, "Instant PDF · A4 + US Letter", {
    size: 18,
    font: sans,
    color: DARK_PAPER,
    right: true,
  });

  void fonts;
  return doc.save();
}

async function main(): Promise<void> {
  await mkdir(OUT_DIR, { recursive: true });
  await mkdir(tmpdir(), { recursive: true });

  const rows: { file: string; slug: string; variant: Variant }[] = [];

  for (const spec of SPECS) {
    const { product } = spec;
    const pdf = await buildPdf([product], "a4");

    for (const [index, variant] of spec.variants.entries()) {
      // Page 0 is the cover and page 1 the "how to use" note; the real spread
      // (2, then 3) is what sells the printable.
      const pageIndex = variant.layout === "band" ? 3 : 2;
      const bytes = await composePin(product, variant, pdf, pageIndex);
      const base = `${product.slug}-${index + 1}`;
      const pdfPath = join(tmpdir(), `quietfold-${base}.pdf`);
      const pngPath = join(OUT_DIR, `${base}.png`);

      await writeFile(pdfPath, bytes);
      execFileSync("sips", ["-s", "format", "png", pdfPath, "--out", pngPath], {
        stdio: "ignore",
      });

      rows.push({ file: `${base}.png`, slug: product.slug, variant });
      console.log(`✓ ${pngPath}`);
    }
  }

  const manifest = rows.map((row) => ({
    file: `/pins/${row.file}`,
    product: row.slug,
    title: row.variant.title,
    description: row.variant.description,
    board: row.variant.kicker,
    link:
      row.slug === "reset-checklist"
        ? `${SITE}/product/reset-checklist`
        : `${SITE}/product/${row.slug}`,
  }));
  await writeFile(join(OUT_DIR, "pins.json"), JSON.stringify(manifest, null, 2));

  const md = [
    "# Quietfold — Pinterest copy sheet",
    "",
    "Each row is one finished pin: image already built at 1000×1500, title and description",
    "ready to paste into Pinterest, and the page it should link to.",
    "",
    "Generated by `bun run pins` — do not edit by hand, change `scripts/pins.ts`.",
    "",
    "| # | Image | Title | Board | Link |",
    "|---|---|---|---|---|",
    ...manifest.map(
      (pin, i) => `| ${i + 1} | \`public${pin.file}\` | ${pin.title} | ${pin.board} | ${pin.link} |`,
    ),
    "",
    "## Descriptions",
    "",
    ...manifest.flatMap((pin, i) => [
      `### ${i + 1}. ${pin.title}`,
      "",
      `**Image:** \`public${pin.file}\`  `,
      `**Board:** ${pin.board}  `,
      `**Link:** ${pin.link}`,
      "",
      pin.description,
      "",
    ]),
  ].join("\n");

  await writeFile("docs/PINS.md", md);

  console.log(`\n${rows.length} pins → ${OUT_DIR}/  ·  copy sheet → docs/PINS.md`);
}

await main();
