import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCategorySeoMeta,
  buildHomeSeoMeta,
  buildProductJsonLd,
  buildProductSeoMeta,
  buildProductShareUrl,
  buildRobotsTxt,
  buildSitemapXml,
  buildStoreJsonLd,
  escapeHtmlAttr,
  escapeXml,
  injectHeadSeoIntoHtml,
  resolveAbsoluteAssetUrl,
  validateFacebookPixelId,
  validateGa4MeasurementId,
  validateGoogleSiteVerification,
} from './seo';
import { DEFAULT_CATEGORIES, PRODUCTS as DEFAULT_PRODUCTS } from '../data/products';

describe('SEO Tracking & Verification ID Validation (Anti-Injection)', () => {
  it('accepts valid GA4 IDs and rejects script/XSS payloads', () => {
    assert.equal(validateGa4MeasurementId(''), '');
    assert.equal(validateGa4MeasurementId('g-ab12cd34ef'), 'G-AB12CD34EF');
    assert.equal(validateGa4MeasurementId('G-12345678'), 'G-12345678');
    assert.equal(validateGa4MeasurementId('G-1234<script>alert(1)</script>'), null);
    assert.equal(validateGa4MeasurementId('javascript:alert(1)'), null);
  });

  it('accepts valid numeric Meta Pixel IDs and rejects non-digits', () => {
    assert.equal(validateFacebookPixelId(''), '');
    assert.equal(validateFacebookPixelId('123456789012345'), '123456789012345');
    assert.equal(validateFacebookPixelId('12345'), null);
    assert.equal(validateFacebookPixelId('1234567890";alert(1);//'), null);
  });

  it('accepts valid Google Search Console verification tokens and rejects HTML', () => {
    assert.equal(validateGoogleSiteVerification(''), '');
    assert.equal(
      validateGoogleSiteVerification('abcDEF123456_-xyz'),
      'abcDEF123456_-xyz'
    );
    assert.equal(validateGoogleSiteVerification('"><script>evil()</script>'), null);
  });
});

describe('SEO Escaping & URL Safety', () => {
  it('escapes XML and HTML attribute special characters', () => {
    assert.equal(escapeXml('A & B <tag> "q" \'s\''), 'A &amp; B &lt;tag&gt; &quot;q&quot; &apos;s&apos;');
    assert.equal(
      escapeHtmlAttr('Mask "Glow" <script> & Co'),
      'Mask &quot;Glow&quot; &lt;script&gt; &amp; Co'
    );
  });

  it('resolves relative asset URLs and blocks data:/javascript: URLs', () => {
    const origin = 'https://asholproductshop.com';
    assert.equal(
      resolveAbsoluteAssetUrl('/assets/pic.png', origin),
      'https://asholproductshop.com/assets/pic.png'
    );
    assert.ok(
      resolveAbsoluteAssetUrl('javascript:alert(1)', origin).startsWith(
        'https://asholproductshop.com/assets/'
      )
    );
    assert.ok(
      resolveAbsoluteAssetUrl('data:image/png;base64,AAAA', origin).startsWith(
        'https://asholproductshop.com/assets/'
      )
    );
  });
});

describe('Structured Data (JSON-LD), Sitemap, Robots & HTML Injection', () => {
  const origin = 'https://asholproductshop.com';

  it('builds bilingual home, category, and product SEO metadata', () => {
    const homeEn = buildHomeSeoMeta('en', undefined, origin);
    assert.ok(homeEn.title.includes('Ashol Product Shop'));
    assert.equal(homeEn.canonicalUrl, `${origin}/`);
    assert.equal(homeEn.robots, 'index, follow');

    const catBn = buildCategorySeoMeta(DEFAULT_CATEGORIES[0], 'bn', undefined, origin);
    assert.ok(catBn.title.includes(DEFAULT_CATEGORIES[0].name.bn));
    assert.equal(catBn.canonicalUrl, `${origin}/?category=${DEFAULT_CATEGORIES[0].id}`);

    const prod = DEFAULT_PRODUCTS[0];
    const prodMeta = buildProductSeoMeta(prod, 'en', undefined, origin);
    assert.ok(prodMeta.title.includes(prod.name.en));
    assert.equal(prodMeta.ogType, 'product');
    assert.equal(prodMeta.canonicalUrl, buildProductShareUrl(origin, prod));
  });

  it('generates valid Store + WebSite + ItemList + FAQPage JSON-LD', () => {
    const ld = buildStoreJsonLd(origin, 'en', undefined, DEFAULT_PRODUCTS);
    const graph = ld['@graph'] as Record<string, unknown>[];
    assert.equal(ld['@context'], 'https://schema.org');
    assert.ok(graph.some((node) => node['@type'] === 'HealthAndBeautyBusiness'));
    assert.ok(graph.some((node) => node['@type'] === 'WebSite'));
    assert.ok(graph.some((node) => node['@type'] === 'ItemList'));
    assert.ok(graph.some((node) => node['@type'] === 'FAQPage'));
  });

  it('generates Product JSON-LD with BDT currency and stock availability', () => {
    const prod = DEFAULT_PRODUCTS[0];
    const ld = buildProductJsonLd(origin, 'en', prod, { outsideDeliveryFee: 120 });
    assert.equal(ld['@type'], 'Product');
    const offers = ld.offers as Record<string, unknown>;
    assert.equal(offers.priceCurrency, 'BDT');
    assert.equal(offers.price, String(prod.price));
    assert.equal(offers.availability, 'https://schema.org/InStock');
  });

  it('generates valid sitemap.xml and robots.txt', () => {
    const robots = buildRobotsTxt(origin);
    assert.ok(robots.includes('Disallow: /api/'));
    assert.ok(robots.includes('Disallow: /admin'));
    assert.ok(robots.includes(`Sitemap: ${origin}/sitemap.xml`));

    const xml = buildSitemapXml(origin, DEFAULT_PRODUCTS, DEFAULT_CATEGORIES, '2026-12-17');
    assert.ok(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>'));
    assert.ok(xml.includes(`<loc>${origin}/</loc>`));
    assert.ok(xml.includes(`/?product=${DEFAULT_PRODUCTS[0].slug}`));
    assert.ok(xml.includes(`/?category=${DEFAULT_CATEGORIES[0].id}`));
  });

  it('safely injects escaped OG metadata into HTML without XSS', () => {
    const template = '<!doctype html><html><head><title>Old</title><meta property="og:title" content="Old" /></head><body></body></html>';
    const meta = buildHomeSeoMeta(
      'en',
      { seoTitleEn: 'Ashol "Safe" <script>alert(1)</script>' },
      origin
    );
    const out = injectHeadSeoIntoHtml(template, meta);
    assert.ok(!out.includes('<script>alert(1)</script>'));
    assert.ok(out.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));
    assert.ok(out.includes('property="og:image"'));
    assert.ok(out.includes('rel="canonical"'));
  });
});
