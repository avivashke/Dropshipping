export interface Env {
  DB: D1Database;
  ASSETS: Fetcher;
  APP_NAME: string;
  APP_URL: string;
  DEFAULT_CURRENCY: string;
  OWNER_EMAIL: string;
  WHATSAPP_NUMBER: string;
  EMAIL_FROM?: string;
  PAYPAL_ENV?: 'sandbox' | 'live';
  PAYPAL_CLIENT_ID?: string;
  PAYPAL_CLIENT_SECRET?: string;
  PINTEREST_ACCESS_TOKEN?: string;
  PINTEREST_REFRESH_TOKEN?: string;
  PINTEREST_CLIENT_ID?: string;
  PINTEREST_CLIENT_SECRET?: string;
  GEMINI_API_KEY?: string;
  KIMI_BASE_URL?: string;
  OPENROUTER_API_KEY?: string;
  HF_TOKEN?: string;
  RESEND_API_KEY?: string;
  ADMIN_SECRET?: string;
  DOWNLOAD_SECRET?: string;
  MARKETING_DRAFT_ONLY?: string;
}

export type SupportedCurrency = 'USD' | 'EUR' | 'GBP';
export type PdfKind =
  | 'weekly'
  | 'daily'
  | 'habit'
  | 'home'
  | 'budget'
  | 'reset'
  | 'bundle'
  | 'free';
export type FulfillmentType = 'digital' | 'print_and_digital';
export type AiProvider =
  | 'gemini'
  | 'kimi'
  | 'pollinations-free'
  | 'openrouter-free'
  | 'huggingface-free'
  | 'template';

export interface Product {
  slug: string;
  name: string;
  tagline: string;
  category: string;
  kind: 'single' | 'bundle' | 'free';
  priceUsdCents: number;
  compareAtUsdCents: number | null;
  printAddonUsdCents: number;
  pageCount: number;
  imageUrl: string;
  badge: string | null;
  bestseller: boolean;
  summary: string;
  includes: string[];
  goodFor: string[];
  pdf: PdfKind;
  /** Draft products are wired for PDF generation but hidden from the storefront. */
  draft?: boolean;
}

export interface CartItemInput {
  slug: string;
  qty: number;
}

export interface PricedCartItem {
  slug: string;
  name: string;
  qty: number;
  unitUsdCents: number;
  unitCurrencyCents: number;
  lineCurrencyCents: number;
  compareAtCurrencyCents: number;
  imageUrl: string;
  pdf: PdfKind;
}

export interface ShippingZone {
  code: string;
  name: string;
  hub: string;
  carrier: string;
  dispatchDays: [number, number];
  transitDays: [number, number];
  shippingUsdCents: number;
  freeThresholdUsdCents: number;
  taxNote: string;
}

export interface GeneratedMarketingKit {
  headline: string;
  subheadline: string;
  productDescription: string;
  bulletBenefits: string[];
  ads: {
    metaPrimary: string;
    metaHeadline: string;
    tiktokHook: string;
    pinterestPin: string;
  };
  seoGeo: {
    seoTitle: string;
    metaDescription: string;
    targetKeywords: string[];
    geoSummary: string;
    faq: Array<{ q: string; a: string }>;
  };
}
