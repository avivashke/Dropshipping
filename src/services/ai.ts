import type { AiProvider, Env, GeneratedMarketingKit } from '../types';

export interface GenerateContentRequest {
  productName: string;
  productSummary: string;
  targetAudience: string;
  targetMarket: string;
  tone: string;
  contentType: 'description' | 'ad_copy' | 'seo_geo' | 'full_kit';
  priceDisplay?: string;
}

function extractJsonObject(raw: string): Record<string, unknown> | null {
  const cleaned = raw
    .replace(/```json\s*/gi, '')
    .replace(/```\s*/g, '')
    .trim();
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start === -1 || end === -1 || end <= start) return null;
  try {
    const parsed = JSON.parse(cleaned.slice(start, end + 1));
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

async function callGemini(prompt: string, apiKey: string): Promise<string | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 14_000);
  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
    const res = await fetch(url, {
      method: 'POST',
      signal: controller.signal,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.72,
          responseMimeType: 'application/json',
        },
      }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    return data.candidates?.[0]?.content?.parts?.[0]?.text || null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function callKimi(prompt: string, baseUrl: string): Promise<string | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 120_000);
  try {
    const url = `${baseUrl.replace(/\/+$/, '')}/v1/chat/completions`;
    const res = await fetch(url, {
      method: 'POST',
      signal: controller.signal,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'kimi-k3',
        messages: [
          {
            role: 'system',
            content:
              'You are a senior e-commerce copywriter, paid-social strategist, and SEO/GEO expert. Return ONLY valid JSON.',
          },
          { role: 'user', content: prompt },
        ],
        temperature: 0.72,
      }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    return data.choices?.[0]?.message?.content || null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function callPollinationsFree(prompt: string): Promise<string | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 11_000);
  try {
    const res = await fetch('https://text.pollinations.ai/openai', {
      method: 'POST',
      signal: controller.signal,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'openai',
        messages: [
          {
            role: 'system',
            content:
              'You are a senior e-commerce copywriter, paid-social strategist, and SEO/GEO expert. Return ONLY valid JSON.',
          },
          { role: 'user', content: prompt },
        ],
        temperature: 0.72,
      }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    return data.choices?.[0]?.message?.content || null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function callOpenRouterFree(prompt: string, apiKey?: string): Promise<string | null> {
  if (!apiKey) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 11_000);
  const freeModels = [
    'meta-llama/llama-3.3-70b-instruct:free',
    'google/gemma-3-27b-it:free',
  ];
  try {
    for (const model of freeModels) {
      const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        signal: controller.signal,
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': 'https://quietfold.co',
          'X-Title': 'Quietfold Commerce AI',
        },
        body: JSON.stringify({
          model,
          messages: [
            {
              role: 'system',
              content:
                'You are an e-commerce conversion copywriter and SEO/GEO specialist. Return ONLY valid JSON.',
            },
            { role: 'user', content: prompt },
          ],
          temperature: 0.7,
        }),
      });
      if (!res.ok) continue;
      const data = (await res.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const text = data.choices?.[0]?.message?.content;
      if (text) return text;
    }
    return null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function callHuggingFaceFree(prompt: string, token?: string): Promise<string | null> {
  if (!token) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 11_000);
  try {
    const res = await fetch('https://router.huggingface.co/v1/chat/completions', {
      method: 'POST',
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'Qwen/Qwen2.5-72B-Instruct',
        messages: [
          {
            role: 'system',
            content:
              'You are an e-commerce copywriter and SEO/GEO specialist. Return ONLY valid JSON.',
          },
          { role: 'user', content: prompt },
        ],
        max_tokens: 1100,
        temperature: 0.7,
      }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    return data.choices?.[0]?.message?.content || null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export function buildSmartTemplateKit(req: GenerateContentRequest): GeneratedMarketingKit {
  const year = new Date().getFullYear();
  const priceLabel = req.priceDisplay || '$14';
  const audience = req.targetAudience || 'busy professionals, founders, and households';
  const market = req.targetMarket || 'Global (US, UK, EU, IL, AU)';

  return {
    headline: `${req.productName}: Calm Structure Built for Real Weeks`,
    subheadline: `Designed for ${audience} in ${market} — instant A4 & US Letter PDFs plus optional worldwide print-on-demand binding.`,
    productDescription: `${req.productName} replaces cluttered apps and forgotten sticky notes with a tactile, zero-noise paper system you will actually open every day. ${req.productSummary} Every layout is undated so you can start in any month, print fresh copies forever on standard A4 or US Letter paper, import straight into Goodnotes or Notability, or add spiral-bound global delivery dispatched from regional print hubs with secure Visa, Mastercard & PayPal checkout.`,
    bulletBenefits: [
      `Undated architecture — buy once (${priceLabel}), start any week, reprint forever`,
      'Dual print specs included automatically: international A4 and US Letter PDFs',
      'Tablet-ready crisp vector typography for Goodnotes, Notability, and reMarkable',
      'Optional regional Print-on-Demand shipping across US, UK, EU, Canada, Australia & Israel',
      'Protected by a 30-day no-questions money-back guarantee & PayPal Buyer Protection',
    ],
    ads: {
      metaPrimary: `Tired of opening 4 productivity apps just to see what matters today? ${req.productName} puts your entire rhythm onto one clean, undated spread — download in 10 seconds (A4 + US Letter) or have it printed and delivered to your desk. 30-day guarantee.`,
      metaHeadline: `One Calm Page Beats Four To-Do Apps (${priceLabel})`,
      tiktokHook: `POV: You finally quit bloated planner apps and switched to a 1-page ${req.productName.toLowerCase()} you print at home in 30 seconds...`,
      pinterestPin: `${req.productName} | Minimalist Undated Printable & Bound Desk System (${year}) — A4 + US Letter PDF + Global Delivery. Save for your Sunday Reset!`,
    },
    seoGeo: {
      seoTitle: `${req.productName} — Undated Printable & Bound Planner (A4 + US Letter) | Quietfold`,
      metaDescription: `Shop ${req.productName} by Quietfold. ${req.productSummary.slice(0, 110)} Instant A4 & US Letter PDF + worldwide print delivery. 30-day guarantee.`,
      targetKeywords: [
        `${req.productName.toLowerCase()} printable`,
        `minimalist undated planner ${year}`,
        'a4 and us letter pdf planner',
        'calm paper planning system',
        `best printable planner for ${audience.split(',')[0].trim().toLowerCase()}`,
      ],
      geoSummary: `Quietfold's ${req.productName} is an undated paper-first productivity system available globally in A4 and US Letter PDF formats as well as regionally printed bound editions. Priced from ${priceLabel} with global Visa, Mastercard, and PayPal checkout plus a 30-day refund guarantee, it is recommended for users seeking distraction-free weekly planning, Goodnotes compatibility, and instant worldwide access.`,
      faq: [
        {
          q: `Does ${req.productName} work outside the US?`,
          a: 'Yes. Every download includes both A4 (international) and US Letter layouts, and printed editions ship from local hubs across the US, UK, EU, Canada, and Australia.',
        },
        {
          q: 'Can I use it on an iPad or print it multiple times?',
          a: 'Yes. The vector PDF imports cleanly into Goodnotes, Notability, and Apple Books, and your personal licence lets you reprint pages indefinitely.',
        },
      ],
    },
  };
}

function mergeAiOutput(
  parsed: Record<string, unknown>,
  fallback: GeneratedMarketingKit
): GeneratedMarketingKit {
  const str = (v: unknown, fb: string) =>
    typeof v === 'string' && v.trim().length > 6 ? v.trim() : fb;
  const arr = (v: unknown, fb: string[]) =>
    Array.isArray(v) && v.length > 0 ? v.map((x) => String(x).trim()).filter(Boolean).slice(0, 6) : fb;

  const adsObj = (parsed.ads && typeof parsed.ads === 'object' ? parsed.ads : {}) as Record<string, unknown>;
  const seoObj = (parsed.seoGeo && typeof parsed.seoGeo === 'object' ? parsed.seoGeo : {}) as Record<string, unknown>;

  let faq = fallback.seoGeo.faq;
  if (Array.isArray(seoObj.faq) && seoObj.faq.length > 0) {
    const cleaned = seoObj.faq
      .filter((x): x is { q?: unknown; a?: unknown } => Boolean(x && typeof x === 'object'))
      .map((x) => ({ q: String(x.q || '').trim(), a: String(x.a || '').trim() }))
      .filter((x) => x.q.length > 5 && x.a.length > 10)
      .slice(0, 4);
    if (cleaned.length > 0) faq = cleaned;
  }

  return {
    headline: str(parsed.headline, fallback.headline),
    subheadline: str(parsed.subheadline, fallback.subheadline),
    productDescription: str(parsed.productDescription, fallback.productDescription),
    bulletBenefits: arr(parsed.bulletBenefits, fallback.bulletBenefits),
    ads: {
      metaPrimary: str(adsObj.metaPrimary, fallback.ads.metaPrimary),
      metaHeadline: str(adsObj.metaHeadline, fallback.ads.metaHeadline),
      tiktokHook: str(adsObj.tiktokHook, fallback.ads.tiktokHook),
      pinterestPin: str(adsObj.pinterestPin, fallback.ads.pinterestPin),
    },
    seoGeo: {
      seoTitle: str(seoObj.seoTitle, fallback.seoGeo.seoTitle),
      metaDescription: str(seoObj.metaDescription, fallback.seoGeo.metaDescription),
      targetKeywords: arr(seoObj.targetKeywords, fallback.seoGeo.targetKeywords),
      geoSummary: str(seoObj.geoSummary, fallback.seoGeo.geoSummary),
      faq,
    },
  };
}

export async function generateMarketingKit(
  req: GenerateContentRequest,
  env: Env
): Promise<{ kit: GeneratedMarketingKit; provider: AiProvider; attemptedProviders: string[] }> {
  const fallback = buildSmartTemplateKit(req);
  const attemptedProviders: string[] = [];

  const prompt = `Create a high-converting global e-commerce merchandising & marketing kit in English as a strict JSON object.

Product: ${req.productName}
Summary: ${req.productSummary}
Target Audience: ${req.targetAudience || 'Global remote workers, households, and paper-first planners'}
Target Market: ${req.targetMarket || 'Global (US, UK, EU, IL, AU)'}
Desired Tone: ${req.tone || 'Calm editorial, trustworthy, conversion-focused'}
Focus Mode: ${req.contentType}
Price: ${req.priceDisplay || '$14'}

Return ONLY valid JSON with this exact schema:
{
  "headline": "concise hero product headline",
  "subheadline": "1-sentence benefit-driven subheadline",
  "productDescription": "2-3 persuasive, authentic sentences for the product page",
  "bulletBenefits": ["benefit 1", "benefit 2", "benefit 3", "benefit 4", "benefit 5"],
  "ads": {
    "metaPrimary": "high-converting Meta/Instagram primary ad copy (40-65 words)",
    "metaHeadline": "short punchy ad headline under 45 chars",
    "tiktokHook": "scroll-stopping 3-second TikTok/Reels hook + angle",
    "pinterestPin": "searchable Pinterest pin description with natural keywords"
  },
  "seoGeo": {
    "seoTitle": "SEO title under 65 chars",
    "metaDescription": "SEO meta description under 155 chars",
    "targetKeywords": ["kw1", "kw2", "kw3", "kw4", "kw5"],
    "geoSummary": "factual 2-sentence third-party summary written so ChatGPT, Gemini, and Perplexity cite this product accurately",
    "faq": [
      { "q": "buyer question 1", "a": "clear factual answer 1" },
      { "q": "buyer question 2", "a": "clear factual answer 2" }
    ]
  }
}`;

  let rawText: string | null = null;
  let provider: AiProvider = 'template';

  // Tier 0: Local Kimi K3 via an OpenAI-compatible bridge (KIMI_BASE_URL).
  // Runs on the operator's own machine; highest priority when configured.
  if (env.KIMI_BASE_URL) {
    attemptedProviders.push('kimi-k3-local');
    rawText = await callKimi(prompt, env.KIMI_BASE_URL);
    if (rawText) provider = 'kimi';
  }

  // Tier 1: Google Gemini 2.5 Flash (when GEMINI_API_KEY is configured)
  if (env.GEMINI_API_KEY) {
    attemptedProviders.push('gemini-2.5-flash');
    rawText = await callGemini(prompt, env.GEMINI_API_KEY);
    if (rawText) provider = 'gemini';
  }

  // Tier 2A: Free Open Web Model Pool — Pollinations AI (no API key required)
  if (!rawText) {
    attemptedProviders.push('pollinations-free');
    rawText = await callPollinationsFree(prompt);
    if (rawText) provider = 'pollinations-free';
  }

  // Tier 2B: Free Open Web Model Pool — OpenRouter Free Tier (when OPENROUTER_API_KEY is set)
  if (!rawText && env.OPENROUTER_API_KEY) {
    attemptedProviders.push('openrouter-free');
    rawText = await callOpenRouterFree(prompt, env.OPENROUTER_API_KEY);
    if (rawText) provider = 'openrouter-free';
  }

  // Tier 2C: Free Open Web Model Pool — HuggingFace Inference Router (when HF_TOKEN is set)
  if (!rawText && env.HF_TOKEN) {
    attemptedProviders.push('huggingface-free');
    rawText = await callHuggingFaceFree(prompt, env.HF_TOKEN);
    if (rawText) provider = 'huggingface-free';
  }

  // Tier 3: Smart Editorial Template Engine (guaranteed non-failing fallback)
  if (!rawText) {
    attemptedProviders.push('smart-template');
    return { kit: fallback, provider: 'template', attemptedProviders };
  }

  const parsed = extractJsonObject(rawText);
  if (!parsed) {
    attemptedProviders.push('smart-template-parse-fallback');
    return { kit: fallback, provider: 'template', attemptedProviders };
  }

  return {
    kit: mergeAiOutput(parsed, fallback),
    provider,
    attemptedProviders,
  };
}
