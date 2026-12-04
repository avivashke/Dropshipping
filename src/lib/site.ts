export const SITE = {
  name: "Quietfold",
  tagline: "Printable planners for a calmer week",
  description:
    "Undated printable planners and home systems. Download once, print forever, in A4 and US Letter.",
  domain: "quietfold.co",
  supportEmail: "hello@quietfold.co",
  currency: "USD",
  guaranteeDays: 30,
  /**
   * Real customer quotes only. Empty on purpose — the section stays
   * hidden until you paste genuine reviews you have permission to use.
   * Fabricated testimonials are illegal advertising in most markets.
   */
  testimonials: [] as { quote: string; name: string; detail: string }[],
};

/**
 * Shown on the terms and privacy pages. Fill the address before launch —
 * EU/UK consumer law expects a real seller identity and address.
 */
export const BUSINESS = {
  legalName: "Quietfold Studio — אביב אשכנזי (Aviv Ashkenazi)",
  address: "Tel Aviv, Israel (digital studio · mailto:avivashke95@gmail.com)",
  country: "Israel",
  vat: "Applicable VAT (18% in Israel) calculated at checkout where required",
};

export const TRUST = [
  "Instant download",
  "A4 + US Letter",
  "Print at home, forever",
  `${SITE.guaranteeDays}-day money-back`,
];

export const WHY = [
  {
    title: "Nothing to ship, nothing to stock",
    body: "Every product is a PDF. The moment someone pays, the file is theirs — no warehouse, no courier, no customs form.",
  },
  {
    title: "Undated, so it never expires",
    body: "No year printed on any page. Buy it in March, start it in September, reuse it every week for years.",
  },
  {
    title: "Designed to actually be used",
    body: "Few boxes, generous writing space, real prompts. Each page was built to be printed on plain A4 or Letter paper at home.",
  },
];

export const FAQ = [
  {
    q: "How do I get my files?",
    a: "The download links appear on the confirmation page the second payment clears, and arrive by email at the same time. They are yours to keep — re-download any time within 7 days of purchase, from any device.",
  },
  {
    q: "Is it a physical planner?",
    a: "No. Quietfold is a digital studio: you receive print-ready PDFs. You print the pages you need at home, at a print shop, or use them on a tablet in a PDF annotation app.",
  },
  {
    q: "What paper size do I need?",
    a: "Every product comes in both A4 and US Letter, so it prints correctly anywhere in the world. Choose your size on the download page or in your email.",
  },
  {
    q: "Can I print it more than once?",
    a: "Yes. Print a page as many times as you like for personal use — new week, new copy. The licence is for one person's personal use; sharing the files or reselling prints is not permitted.",
  },
  {
    q: "Do the pages work in Goodnotes or Notability?",
    a: "They do. Import the PDF into any annotation app on iPad, Android or a tablet laptop and write on it with a stylus.",
  },
  {
    q: "What if it isn't for me?",
    a: `Email ${SITE.supportEmail} within ${SITE.guaranteeDays} days and you get a full refund, no questions and no need to return anything — there is nothing to return.`,
  },
  {
    q: "Do I need an account?",
    a: "No account, no password. Checkout only asks for an email so your files and receipt can reach you.",
  },
  {
    q: "How are taxes handled?",
    a: "Checkout is processed by our payment provider, which calculates and collects the tax that applies where you live and shows it before you pay.",
  },
];
