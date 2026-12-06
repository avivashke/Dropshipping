export interface Env {
  DB: D1Database;
  ASSETS: Fetcher;
  APP_NAME: string;
  APP_URL: string;
  DEFAULT_CURRENCY: string;
  OWNER_EMAIL: string;
  WHATSAPP_NUMBER: string;
  EMAIL_FROM?: string;
  PADDLE_ENV?: 'sandbox' | 'production';
  PADDLE_CLIENT_TOKEN?: string;
  PADDLE_API_KEY?: string;
  PADDLE_WEBHOOK_SECRET?: string;
  PADDLE_PRICE_WEEKLY?: string;
  PADDLE_PRICE_DAILY?: string;
  PADDLE_PRICE_HABIT?: string;
  PADDLE_PRICE_HOME?: string;
  PADDLE_PRICE_BUDGET?: string;
  PADDLE_PRICE_BUNDLE?: string;
  GEMINI_API_KEY?: string;
  OPENROUTER_API_KEY?: string;
  HF_TOKEN?: string;
  RESEND_API_KEY?: string;
  ADMIN_SECRET?: string;
  DOWNLOAD_SECRET?: string;
}

export type SupportedCurrency = 'USD' | 'EUR' | 'GBP';
export type PdfKind = 'weekly' | 'daily' | 'habit' | 'home' | 'budget' | 'bundle' | 'free';
export type FulfillmentType = 'digital' | 'print_and_digital';
export type AiProvider =
  | 'gemini'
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
