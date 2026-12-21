import type {
  Language,
  Product,
  PublicStoreSettings,
  StoreCategory,
} from '../types/store';
import { getStoreFaqs } from '../data/storeFaqs.ts';
import { BRAND_LOGO_URL, formatBdt } from './commerce.ts';

export const DEFAULT_SEO_TITLE_EN = 'Ashol Product Shop — Authentic Skincare & Cosmetics BD';
export const DEFAULT_SEO_TITLE_BN = 'আসল প্রোডাক্ট শপ — ১০০% আসল স্কিনকেয়ার ও কসমেটিকস';
export const DEFAULT_SEO_DESC_EN =
  'Buy 100% authentic skincare & cosmetics in Bangladesh. Cash on Delivery in Brahmanbaria (৳70) and all 64 districts (৳120).';
export const DEFAULT_SEO_DESC_BN =
  'বাংলাদেশে ১০০% আসল স্কিনকেয়ার ও কসমেটিকস কিনুন ক্যাশ অন ডেলিভারিতে। ব্রাহ্মণবাড়িয়া ৳৭০ ও সারা বাংলাদেশ ৳১২০ ডেলিভারি।';
export const DEFAULT_SEO_KEYWORDS =
  'Ashol Product Shop, authentic cosmetics Bangladesh, original skincare BD, Brahmanbaria cosmetics shop, cash on delivery skincare, আসল প্রোডাক্ট শপ, আসল কসমেটিকস বাংলাদেশ';

const GA4_ID_REGEX = /^G-[A-Z0-9]{6,16}$/;
const FB_PIXEL_ID_REGEX = /^\d{10,20}$/;
const GOOGLE_VERIFY_REGEX = /^[A-Za-z0-9._-]{10,120}$/;

export function validateGa4MeasurementId(raw: unknown): string | null {
  if (raw === undefined || raw === null) return '';
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim().toUpperCase();
  if (!trimmed) return '';
  return GA4_ID_REGEX.test(trimmed) ? trimmed : null;
}

export function validateFacebookPixelId(raw: unknown): string | null {
  if (raw === undefined || raw === null) return '';
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return '';
  return FB_PIXEL_ID_REGEX.test(trimmed) ? trimmed : null;
}

export function validateGoogleSiteVerification(raw: unknown): string | null {
  if (raw === undefined || raw === null) return '';
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return '';
  return GOOGLE_VERIFY_REGEX.test(trimmed) ? trimmed : null;
}

export function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function normalizeSiteOrigin(rawOrigin?: string): string {
  if (!rawOrigin || typeof rawOrigin !== 'string') {
    return 'https://www.asholproductshop.xyz';
  }
  const trimmed = rawOrigin.trim().replace(/\/+$/, '');
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return `${parsed.protocol}//${parsed.host}`;
    }
  } catch {
    // fallback below
  }
  return 'https://www.asholproductshop.xyz';
}

export function resolveAbsoluteAssetUrl(
  rawUrl: string | undefined,
  origin: string
): string {
  const safeOrigin = normalizeSiteOrigin(origin);
  const fallback = `${safeOrigin}${BRAND_LOGO_URL}`;
  if (!rawUrl || typeof rawUrl !== 'string') return fallback;
  const trimmed = rawUrl.trim();
  if (!trimmed) return fallback;

  // Never put base64 data URIs or javascript: URIs into OG / JSON-LD image URLs
  if (/^(?:data:|javascript:|vbscript:)/i.test(trimmed)) {
    return fallback;
  }

  if (trimmed.startsWith('/')) {
    if (trimmed.includes('..')) return fallback;
    return `${safeOrigin}${trimmed}`;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    // fallback below
  }
  return fallback;
}

export function buildProductShareUrl(origin: string, product: Pick<Product, 'id' | 'slug'>): string {
  const safeOrigin = normalizeSiteOrigin(origin);
  const key = encodeURIComponent(product.slug || product.id);
  return `${safeOrigin}/?product=${key}`;
}

export function buildCategoryShareUrl(origin: string, categoryId: string): string {
  const safeOrigin = normalizeSiteOrigin(origin);
  return `${safeOrigin}/?category=${encodeURIComponent(categoryId)}`;
}

export interface SeoMetaPayload {
  title: string;
  description: string;
  keywords: string;
  canonicalUrl: string;
  ogType: 'website' | 'product';
  ogImage: string;
  locale: 'en_US' | 'bn_BD';
  robots: 'index, follow' | 'noindex, nofollow';
  googleSiteVerification?: string;
}

export function buildHomeSeoMeta(
  lang: Language,
  settings: Partial<PublicStoreSettings> | undefined,
  origin: string
): SeoMetaPayload {
  const safeOrigin = normalizeSiteOrigin(origin);
  const title =
    lang === 'bn'
      ? settings?.seoTitleBn?.trim() || DEFAULT_SEO_TITLE_BN
      : settings?.seoTitleEn?.trim() || DEFAULT_SEO_TITLE_EN;
  const description =
    lang === 'bn'
      ? settings?.seoDescriptionBn?.trim() || DEFAULT_SEO_DESC_BN
      : settings?.seoDescriptionEn?.trim() || DEFAULT_SEO_DESC_EN;
  const keywords = settings?.seoKeywords?.trim() || DEFAULT_SEO_KEYWORDS;

  return {
    title: title.slice(0, 80),
    description: description.slice(0, 180),
    keywords: keywords.slice(0, 300),
    canonicalUrl: `${safeOrigin}/`,
    ogType: 'website',
    ogImage: resolveAbsoluteAssetUrl(BRAND_LOGO_URL, safeOrigin),
    locale: lang === 'bn' ? 'bn_BD' : 'en_US',
    robots: 'index, follow',
    googleSiteVerification: validateGoogleSiteVerification(settings?.googleSiteVerification) || '',
  };
}

export function buildCategorySeoMeta(
  category: StoreCategory,
  lang: Language,
  settings: Partial<PublicStoreSettings> | undefined,
  origin: string
): SeoMetaPayload {
  const safeOrigin = normalizeSiteOrigin(origin);
  const base = buildHomeSeoMeta(lang, settings, safeOrigin);
  const catName = category.name[lang] || category.name.en;
  const title =
    lang === 'bn'
      ? `${catName} — আসল প্রোডাক্ট শপ | ক্যাশ অন ডেলিভারি`
      : `${catName} — Authentic Skincare | Ashol Product Shop`;
  const description =
    lang === 'bn'
      ? `আসল প্রোডাক্ট শপ থেকে ১০০% অথেন্টিক ${catName} কিনুন। ব্রাহ্মণবাড়িয়া ৳${settings?.brahmanbariaDeliveryFee ?? 70} ও সারা বাংলাদেশ ৳${settings?.outsideDeliveryFee ?? 120} ক্যাশ অন ডেলিভারি।`
      : `Shop 100% authentic ${catName} at Ashol Product Shop. Fast Cash on Delivery in Brahmanbaria (৳${settings?.brahmanbariaDeliveryFee ?? 70}) and all over Bangladesh (৳${settings?.outsideDeliveryFee ?? 120}).`;

  return {
    ...base,
    title: title.slice(0, 80),
    description: description.slice(0, 180),
    canonicalUrl: buildCategoryShareUrl(safeOrigin, category.id),
  };
}

export function buildProductSeoMeta(
  product: Product,
  lang: Language,
  settings: Partial<PublicStoreSettings> | undefined,
  origin: string
): SeoMetaPayload {
  const safeOrigin = normalizeSiteOrigin(origin);
  const base = buildHomeSeoMeta(lang, settings, safeOrigin);
  const name = product.name[lang] || product.name.en;
  const pack = product.packInfo[lang] || product.packInfo.en;
  const priceText = formatBdt(product.price, lang);
  const title =
    lang === 'bn'
      ? `${name} (${priceText}) — আসল প্রোডাক্ট শপ`
      : `${name} (${priceText}) — Ashol Product Shop`;
  const rawDesc =
    product.description[lang] ||
    product.description.en ||
    `${name} (${pack}) — ${priceText}.`;
  const description =
    lang === 'bn'
      ? `${name} (${pack}) মাত্র ${priceText}। ${rawDesc} ক্যাশ অন ডেলিভারি সারা বাংলাদেশে।`
      : `Buy original ${name} (${pack}) for ${priceText} at Ashol Product Shop. ${rawDesc}`;

  return {
    ...base,
    title: title.slice(0, 80),
    description: description.slice(0, 180),
    canonicalUrl: buildProductShareUrl(safeOrigin, product),
    ogType: 'product',
    ogImage: resolveAbsoluteAssetUrl(product.imageUrl || BRAND_LOGO_URL, safeOrigin),
  };
}

export function buildProductJsonLd(
  origin: string,
  lang: Language,
  product: Product,
  settings?: Partial<PublicStoreSettings>
): Record<string, unknown> {
  const safeOrigin = normalizeSiteOrigin(origin);
  const productUrl = buildProductShareUrl(safeOrigin, product);
  const shippingFee = settings?.outsideDeliveryFee ?? 120;

  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name[lang] || product.name.en,
    description: product.description[lang] || product.description.en,
    sku: product.id,
    image: [resolveAbsoluteAssetUrl(product.imageUrl || BRAND_LOGO_URL, safeOrigin)],
    brand: {
      '@type': 'Brand',
      name: 'Ashol Product Shop',
    },
    offers: {
      '@type': 'Offer',
      url: productUrl,
      priceCurrency: 'BDT',
      price: String(product.price),
      availability:
        product.stock > 0
          ? 'https://schema.org/InStock'
          : 'https://schema.org/OutOfStock',
      itemCondition: 'https://schema.org/NewCondition',
      seller: {
        '@type': 'Organization',
        name: 'Ashol Product Shop',
      },
      shippingDetails: {
        '@type': 'OfferShippingDetails',
        shippingRate: {
          '@type': 'MonetaryAmount',
          value: String(shippingFee),
          currency: 'BDT',
        },
        shippingDestination: {
          '@type': 'DefinedRegion',
          addressCountry: 'BD',
        },
      },
    },
  };
}

export function buildStoreJsonLd(
  origin: string,
  lang: Language,
  settings: Partial<PublicStoreSettings> | undefined,
  products: Product[]
): Record<string, unknown> {
  const safeOrigin = normalizeSiteOrigin(origin);
  const logoUrl = resolveAbsoluteAssetUrl(BRAND_LOGO_URL, safeOrigin);
  const faqs = getStoreFaqs(settings);
  const whatsapp = (settings?.whatsappNumber || '01789631882').replace(/[^\d+]/g, '');

  const inStockItems = products.slice(0, 20).map((product, index) => ({
    '@type': 'ListItem',
    position: index + 1,
    url: buildProductShareUrl(safeOrigin, product),
    name: product.name[lang] || product.name.en,
  }));

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'HealthAndBeautyBusiness',
        '@id': `${safeOrigin}/#store`,
        name: 'Ashol Product Shop',
        alternateName: 'আসল প্রোডাক্ট শপ',
        url: `${safeOrigin}/`,
        logo: logoUrl,
        image: logoUrl,
        description:
          lang === 'bn'
            ? settings?.seoDescriptionBn || DEFAULT_SEO_DESC_BN
            : settings?.seoDescriptionEn || DEFAULT_SEO_DESC_EN,
        telephone: whatsapp.startsWith('+') ? whatsapp : `+88${whatsapp}`,
        priceRange: '৳৳',
        currenciesAccepted: 'BDT',
        paymentAccepted: 'Cash on Delivery',
        address: {
          '@type': 'PostalAddress',
          addressLocality: 'Brahmanbaria',
          addressCountry: 'BD',
        },
        areaServed: {
          '@type': 'Country',
          name: 'Bangladesh',
        },
      },
      {
        '@type': 'WebSite',
        '@id': `${safeOrigin}/#website`,
        url: `${safeOrigin}/`,
        name: 'Ashol Product Shop',
        inLanguage: lang === 'bn' ? 'bn-BD' : 'en-US',
        potentialAction: {
          '@type': 'SearchAction',
          target: `${safeOrigin}/?q={search_term_string}`,
          'query-input': 'required name=search_term_string',
        },
      },
      ...(inStockItems.length > 0
        ? [
            {
              '@type': 'ItemList',
              '@id': `${safeOrigin}/#catalog`,
              name:
                lang === 'bn'
                  ? 'আসল স্কিনকেয়ার ও কসমেটিকস তালিকা'
                  : 'Authentic Skincare & Cosmetics Catalog',
              numberOfItems: inStockItems.length,
              itemListElement: inStockItems,
            },
          ]
        : []),
      {
        '@type': 'FAQPage',
        '@id': `${safeOrigin}/#faq`,
        mainEntity: faqs.map((faq) => ({
          '@type': 'Question',
          name: faq.question[lang],
          acceptedAnswer: {
            '@type': 'Answer',
            text: faq.answer[lang],
          },
        })),
      },
    ],
  };
}

export function buildRobotsTxt(origin: string): string {
  const safeOrigin = normalizeSiteOrigin(origin);
  return [
    'User-agent: *',
    'Allow: /',
    'Disallow: /api/',
    'Disallow: /admin',
    '',
    `Sitemap: ${safeOrigin}/sitemap.xml`,
    '',
  ].join('\n');
}

export function buildSitemapXml(
  origin: string,
  products: Product[],
  categories: StoreCategory[],
  lastModIso?: string
): string {
  const safeOrigin = normalizeSiteOrigin(origin);
  const lastmod = (lastModIso || new Date().toISOString()).slice(0, 10);

  const entries: { loc: string; changefreq: string; priority: string }[] = [
    { loc: `${safeOrigin}/`, changefreq: 'daily', priority: '1.0' },
  ];

  for (const cat of categories) {
    entries.push({
      loc: buildCategoryShareUrl(safeOrigin, cat.id),
      changefreq: 'weekly',
      priority: '0.8',
    });
  }

  for (const product of products) {
    entries.push({
      loc: buildProductShareUrl(safeOrigin, product),
      changefreq: 'daily',
      priority: '0.9',
    });
  }

  const urlsXml = entries
    .map(
      (entry) =>
        `  <url>\n    <loc>${escapeXml(entry.loc)}</loc>\n    <lastmod>${escapeXml(lastmod)}</lastmod>\n    <changefreq>${entry.changefreq}</changefreq>\n    <priority>${entry.priority}</priority>\n  </url>`
    )
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlsXml}\n</urlset>\n`;
}

/**
 * Safely replaces <title> and OG/Twitter/Canonical tags in HTML for shared product links.
 * All dynamic strings are strictly escaped with escapeHtmlAttr before insertion.
 */
export function injectHeadSeoIntoHtml(html: string, meta: SeoMetaPayload): string {
  const safeTitle = escapeHtmlAttr(meta.title);
  const safeDesc = escapeHtmlAttr(meta.description);
  const safeKeywords = escapeHtmlAttr(meta.keywords);
  const safeCanonical = escapeHtmlAttr(meta.canonicalUrl);
  const safeImage = escapeHtmlAttr(meta.ogImage);
  const safeRobots = escapeHtmlAttr(meta.robots);
  const safeLocale = escapeHtmlAttr(meta.locale);
  const safeOgType = escapeHtmlAttr(meta.ogType);

  const verificationTag = meta.googleSiteVerification
    ? `\n    <meta name="google-site-verification" content="${escapeHtmlAttr(meta.googleSiteVerification)}" />`
    : '';

  const injectedBlock = `
    <title>${safeTitle}</title>
    <meta name="description" content="${safeDesc}" />
    <meta name="keywords" content="${safeKeywords}" />
    <meta name="robots" content="${safeRobots}" />
    <link rel="canonical" href="${safeCanonical}" />
    <meta property="og:site_name" content="Ashol Product Shop" />
    <meta property="og:locale" content="${safeLocale}" />
    <meta property="og:type" content="${safeOgType}" />
    <meta property="og:url" content="${safeCanonical}" />
    <meta property="og:title" content="${safeTitle}" />
    <meta property="og:description" content="${safeDesc}" />
    <meta property="og:image" content="${safeImage}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${safeTitle}" />
    <meta name="twitter:description" content="${safeDesc}" />
    <meta name="twitter:image" content="${safeImage}" />${verificationTag}`;

  // Strip existing managed title/og/twitter/description/canonical tags cleanly before injecting fresh ones
  let cleaned = html
    .replace(/<title>[\s\S]*?<\/title>/i, '')
    .replace(/<meta\s+name="(?:description|keywords|robots|google-site-verification|twitter:[^"]+)"[^>]*\/?>/gi, '')
    .replace(/<meta\s+property="og:[^"]+"[^>]*\/?>/gi, '')
    .replace(/<link\s+rel="canonical"[^>]*\/?>/gi, '');

  return cleaned.replace(/<head[^>]*>/i, (match) => `${match}${injectedBlock}`);
}

function upsertMetaTag(
  attrName: 'name' | 'property',
  attrValue: string,
  content: string
): void {
  if (typeof document === 'undefined') return;
  let el = document.head.querySelector(`meta[${attrName}="${attrValue}"]`) as HTMLMetaElement | null;
  if (!content) {
    if (el) el.remove();
    return;
  }
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonicalLink(href: string): void {
  if (typeof document === 'undefined') return;
  let el = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', 'canonical');
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

export function applyClientSeo(
  meta: SeoMetaPayload,
  jsonLdPayload: Record<string, unknown> | null,
  lang: Language
): void {
  if (typeof document === 'undefined') return;

  document.documentElement.lang = lang === 'bn' ? 'bn' : 'en';
  document.title = meta.title;

  upsertMetaTag('name', 'description', meta.description);
  upsertMetaTag('name', 'keywords', meta.keywords);
  upsertMetaTag('name', 'robots', meta.robots);
  upsertMetaTag('name', 'google-site-verification', meta.googleSiteVerification || '');
  upsertCanonicalLink(meta.canonicalUrl);

  upsertMetaTag('property', 'og:site_name', 'Ashol Product Shop');
  upsertMetaTag('property', 'og:type', meta.ogType);
  upsertMetaTag('property', 'og:locale', meta.locale);
  upsertMetaTag('property', 'og:url', meta.canonicalUrl);
  upsertMetaTag('property', 'og:title', meta.title);
  upsertMetaTag('property', 'og:description', meta.description);
  upsertMetaTag('property', 'og:image', meta.ogImage);

  upsertMetaTag('name', 'twitter:card', 'summary_large_image');
  upsertMetaTag('name', 'twitter:title', meta.title);
  upsertMetaTag('name', 'twitter:description', meta.description);
  upsertMetaTag('name', 'twitter:image', meta.ogImage);

  const scriptId = 'ashol-seo-jsonld';
  let scriptEl = document.getElementById(scriptId) as HTMLScriptElement | null;
  if (!jsonLdPayload || meta.robots === 'noindex, nofollow') {
    if (scriptEl) scriptEl.remove();
    return;
  }
  if (!scriptEl) {
    scriptEl = document.createElement('script');
    scriptEl.id = scriptId;
    scriptEl.type = 'application/ld+json';
    document.head.appendChild(scriptEl);
  }
  // Safe textContent assignment (no innerHTML)
  scriptEl.textContent = JSON.stringify(jsonLdPayload);
}
