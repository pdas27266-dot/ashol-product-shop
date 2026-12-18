import React, { useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Globe,
  Save,
  Search,
  ShieldCheck,
} from 'lucide-react';
import type { Language, StoreSettings } from '../../types/store';
import {
  DEFAULT_SEO_DESC_BN,
  DEFAULT_SEO_DESC_EN,
  DEFAULT_SEO_KEYWORDS,
  DEFAULT_SEO_TITLE_BN,
  DEFAULT_SEO_TITLE_EN,
  validateFacebookPixelId,
  validateGa4MeasurementId,
  validateGoogleSiteVerification,
} from '../../utils/seo';
import { toLocalizedDigits } from '../../utils/commerce';

interface AdminSeoSectionProps {
  lang: Language;
  settings: StoreSettings;
  productsCount: number;
  categoriesCount: number;
  onSaveSettings: (next: StoreSettings) => Promise<void>;
}

export function AdminSeoSection({
  lang,
  settings,
  productsCount,
  categoriesCount,
  onSaveSettings,
}: AdminSeoSectionProps) {
  const [seoTitleEn, setSeoTitleEn] = useState(settings.seoTitleEn || DEFAULT_SEO_TITLE_EN);
  const [seoTitleBn, setSeoTitleBn] = useState(settings.seoTitleBn || DEFAULT_SEO_TITLE_BN);
  const [seoDescriptionEn, setSeoDescriptionEn] = useState(
    settings.seoDescriptionEn || DEFAULT_SEO_DESC_EN
  );
  const [seoDescriptionBn, setSeoDescriptionBn] = useState(
    settings.seoDescriptionBn || DEFAULT_SEO_DESC_BN
  );
  const [seoKeywords, setSeoKeywords] = useState(settings.seoKeywords || DEFAULT_SEO_KEYWORDS);
  const [googleSiteVerification, setGoogleSiteVerification] = useState(
    settings.googleSiteVerification || ''
  );
  const [googleAnalyticsId, setGoogleAnalyticsId] = useState(settings.googleAnalyticsId || '');
  const [facebookPixelId, setFacebookPixelId] = useState(settings.facebookPixelId || '');

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState<'sitemap' | 'robots' | ''>('');

  useEffect(() => {
    setSeoTitleEn(settings.seoTitleEn || DEFAULT_SEO_TITLE_EN);
    setSeoTitleBn(settings.seoTitleBn || DEFAULT_SEO_TITLE_BN);
    setSeoDescriptionEn(settings.seoDescriptionEn || DEFAULT_SEO_DESC_EN);
    setSeoDescriptionBn(settings.seoDescriptionBn || DEFAULT_SEO_DESC_BN);
    setSeoKeywords(settings.seoKeywords || DEFAULT_SEO_KEYWORDS);
    setGoogleSiteVerification(settings.googleSiteVerification || '');
    setGoogleAnalyticsId(settings.googleAnalyticsId || '');
    setFacebookPixelId(settings.facebookPixelId || '');
  }, [settings]);

  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'https://asholproductshop.com';
  const sitemapUrl = `${origin}/sitemap.xml`;
  const robotsUrl = `${origin}/robots.txt`;

  const previewTitle =
    lang === 'bn'
      ? seoTitleBn.trim() || DEFAULT_SEO_TITLE_BN
      : seoTitleEn.trim() || DEFAULT_SEO_TITLE_EN;
  const previewDesc =
    lang === 'bn'
      ? seoDescriptionBn.trim() || DEFAULT_SEO_DESC_BN
      : seoDescriptionEn.trim() || DEFAULT_SEO_DESC_EN;

  const handleCopy = async (kind: 'sitemap' | 'robots', value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedUrl(kind);
      window.setTimeout(() => setCopiedUrl(''), 2000);
    } catch {
      // Ignore if clipboard unavailable
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSavedNotice(false);

    const validVerify = validateGoogleSiteVerification(googleSiteVerification);
    if (validVerify === null) {
      setError(
        lang === 'bn'
          ? 'Google Search Console ভেরিফিকেশন কোড সঠিক নয় (খালি রাখুন অথবা সঠিক কোড দিন)।'
          : 'Google Search Console verification code is invalid (10–120 letters/numbers/dashes, or leave empty).'
      );
      return;
    }

    const validGa4 = validateGa4MeasurementId(googleAnalyticsId);
    if (validGa4 === null) {
      setError(
        lang === 'bn'
          ? 'Google Analytics ID সঠিক ফরম্যাটে দিন (যেমন: G-XXXXXXXXXX) অথবা খালি রাখুন।'
          : 'Google Analytics ID must match G-XXXXXXXXXX (or leave empty).'
      );
      return;
    }

    const validPixel = validateFacebookPixelId(facebookPixelId);
    if (validPixel === null) {
      setError(
        lang === 'bn'
          ? 'Facebook Pixel ID শুধুমাত্র ১০–২০ সংখ্যার হতে হবে (অথবা খালি রাখুন)।'
          : 'Facebook Pixel ID must be 10–20 digits only (or leave empty).'
      );
      return;
    }

    setSaving(true);
    try {
      await onSaveSettings({
        ...settings,
        seoTitleEn: seoTitleEn.trim() || DEFAULT_SEO_TITLE_EN,
        seoTitleBn: seoTitleBn.trim() || DEFAULT_SEO_TITLE_BN,
        seoDescriptionEn: seoDescriptionEn.trim() || DEFAULT_SEO_DESC_EN,
        seoDescriptionBn: seoDescriptionBn.trim() || DEFAULT_SEO_DESC_BN,
        seoKeywords: seoKeywords.trim() || DEFAULT_SEO_KEYWORDS,
        googleSiteVerification: validVerify,
        googleAnalyticsId: validGa4,
        facebookPixelId: validPixel,
      });
      setSavedNotice(true);
      window.setTimeout(() => setSavedNotice(false), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save SEO settings.');
    } finally {
      setSaving(false);
    }
  };

  const totalIndexedUrls = 1 + productsCount + categoriesCount;

  return (
    <div className="space-y-6" data-testid="admin-seo-section">
      {/* 1. Live Google Search Result Preview + Health Status */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-7 bg-white border border-gray-200 rounded-2xl p-5">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2">
              <Search className="w-4 h-4 text-[#F97316]" />
              <h2 className="text-sm font-extrabold text-[#111827]">
                {lang === 'bn' ? 'Google সার্চ লাইভ প্রিভিউ' : 'Live Google Search Preview'}
              </h2>
            </div>
            <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
              {lang === 'bn' ? 'অটো SEO চালু' : 'Auto SEO Active'}
            </span>
          </div>

          <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 space-y-1.5">
            <div className="flex items-center gap-2 text-xs text-slate-600">
              <Globe className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="truncate font-medium">Ashol Product Shop</span>
              <span className="text-slate-300">·</span>
              <span className="truncate text-slate-400">{origin}/</span>
            </div>
            <p className="text-base sm:text-lg font-bold text-[#1a0dab] leading-snug break-words">
              {previewTitle}
            </p>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed break-words">
              {previewDesc}
            </p>
            <div className="pt-1 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
              <span>✓ Cash on Delivery</span>
              <span>·</span>
              <span>✓ Brahmanbaria ৳{toLocalizedDigits(settings.brahmanbariaDeliveryFee, lang)}</span>
              <span>·</span>
              <span>✓ All 64 Districts ৳{toLocalizedDigits(settings.outsideDeliveryFee, lang)}</span>
            </div>
          </div>
        </div>

        {/* Auto-Protected SEO Checklist */}
        <div className="xl:col-span-5 bg-white border border-gray-200 rounded-2xl p-5 space-y-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <h2 className="text-sm font-extrabold text-[#111827]">
              {lang === 'bn' ? 'সক্রিয় SEO সুরক্ষা ও ফাইল' : 'Active SEO Protections & Feeds'}
            </h2>
          </div>

          <ul className="space-y-2 text-xs text-slate-700">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>
                {lang === 'bn'
                  ? `অটো Sitemap চালু (${toLocalizedDigits(totalIndexedUrls, lang)}টি পেজ ও প্রোডাক্ট লিংক)`
                  : `Dynamic XML Sitemap active (${totalIndexedUrls} store, category & product URLs)`}
              </span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>
                {lang === 'bn'
                  ? 'Product, Store ও FAQ Schema (Google Rich Snippets) সক্রিয়'
                  : 'Product, Store & FAQ Schema.org JSON-LD Rich Snippets active'}
              </span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>
                {lang === 'bn'
                  ? 'অ্যাডমিন প্যানেল ও API Google থেকে সম্পূর্ণ গোপন (noindex)'
                  : 'Admin panel & private APIs blocked from search crawlers (noindex)'}
              </span>
            </li>
          </ul>

          <div className="pt-2 border-t border-slate-100 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => void handleCopy('sitemap', sitemapUrl)}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 hover:border-[#F97316] text-xs font-bold text-[#111827] transition-colors cursor-pointer"
            >
              {copiedUrl === 'sitemap' ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span>{lang === 'bn' ? 'কপি হয়েছে' : 'Copied'}</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-slate-500" />
                  <span>Sitemap URL</span>
                </>
              )}
            </button>

            <a
              href="/sitemap.xml"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 hover:border-[#111827] text-xs font-bold text-[#111827] transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5 text-slate-500" />
              <span>{lang === 'bn' ? 'Sitemap দেখুন' : 'View Sitemap'}</span>
            </a>

            <button
              type="button"
              onClick={() => void handleCopy('robots', robotsUrl)}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 hover:border-[#F97316] text-xs font-bold text-[#111827] transition-colors cursor-pointer"
            >
              {copiedUrl === 'robots' ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span>{lang === 'bn' ? 'কপি হয়েছে' : 'Copied'}</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-slate-500" />
                  <span>Robots.txt</span>
                </>
              )}
            </button>

            <a
              href="/robots.txt"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 hover:border-[#111827] text-xs font-bold text-[#111827] transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5 text-slate-500" />
              <span>{lang === 'bn' ? 'Robots দেখুন' : 'View Robots'}</span>
            </a>
          </div>
        </div>
      </div>

      {/* 2. Editable SEO & Optional Verification/Tracking Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-white border border-gray-200 rounded-2xl p-5 space-y-5"
      >
        <div>
          <h3 className="text-sm font-extrabold text-[#111827]">
            {lang === 'bn' ? 'হোমপেজ SEO টাইটেল ও ডেসক্রিপশন' : 'Storefront SEO Title & Description'}
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            {lang === 'bn'
              ? 'সেরা ডিফল্ট আগেই সেট করা আছে — চাইলে নিজের মতো এডিট করতে পারবেন।'
              : 'Optimal defaults are already pre-filled — customize anytime.'}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <div className="flex items-center justify-between mb-1">
              <label htmlFor="seo-title-en" className="text-xs font-bold text-[#111827]">
                {lang === 'bn' ? 'SEO টাইটেল (ইংরেজি)' : 'SEO Title (English)'}
              </label>
              <span className="text-[11px] text-slate-400 tabular-nums">
                {seoTitleEn.length}/60
              </span>
            </div>
            <input
              id="seo-title-en"
              type="text"
              maxLength={80}
              value={seoTitleEn}
              onChange={(e) => setSeoTitleEn(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm focus:outline-none focus:border-[#F97316]"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label htmlFor="seo-title-bn" className="text-xs font-bold text-[#111827]">
                {lang === 'bn' ? 'SEO টাইটেল (বাংলা)' : 'SEO Title (Bangla)'}
              </label>
              <span className="text-[11px] text-slate-400 tabular-nums">
                {seoTitleBn.length}/60
              </span>
            </div>
            <input
              id="seo-title-bn"
              type="text"
              maxLength={80}
              value={seoTitleBn}
              onChange={(e) => setSeoTitleBn(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm focus:outline-none focus:border-[#F97316]"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label htmlFor="seo-desc-en" className="text-xs font-bold text-[#111827]">
                {lang === 'bn' ? 'মেটা ডেসক্রিপশন (ইংরেজি)' : 'Meta Description (English)'}
              </label>
              <span className="text-[11px] text-slate-400 tabular-nums">
                {seoDescriptionEn.length}/160
              </span>
            </div>
            <textarea
              id="seo-desc-en"
              rows={3}
              maxLength={180}
              value={seoDescriptionEn}
              onChange={(e) => setSeoDescriptionEn(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm focus:outline-none focus:border-[#F97316]"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label htmlFor="seo-desc-bn" className="text-xs font-bold text-[#111827]">
                {lang === 'bn' ? 'মেটা ডেসক্রিপশন (বাংলা)' : 'Meta Description (Bangla)'}
              </label>
              <span className="text-[11px] text-slate-400 tabular-nums">
                {seoDescriptionBn.length}/160
              </span>
            </div>
            <textarea
              id="seo-desc-bn"
              rows={3}
              maxLength={180}
              value={seoDescriptionBn}
              onChange={(e) => setSeoDescriptionBn(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm focus:outline-none focus:border-[#F97316]"
            />
          </div>
        </div>

        <div>
          <label htmlFor="seo-keywords" className="block text-xs font-bold text-[#111827] mb-1">
            {lang === 'bn' ? 'সার্চ কীওয়ার্ড (কমা দিয়ে আলাদা)' : 'Search Keywords (comma-separated)'}
          </label>
          <input
            id="seo-keywords"
            type="text"
            maxLength={300}
            value={seoKeywords}
            onChange={(e) => setSeoKeywords(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm focus:outline-none focus:border-[#F97316]"
          />
        </div>

        {/* Optional Tracking & Verification */}
        <div className="pt-4 border-t border-slate-100 space-y-3">
          <div>
            <h4 className="text-sm font-extrabold text-[#111827]">
              {lang === 'bn'
                ? 'ঐচ্ছিক: Google ও Facebook কানেকশন'
                : 'Optional: Google Search Console, GA4 & Meta Pixel'}
            </h4>
            <p className="text-xs text-slate-500 mt-0.5">
              {lang === 'bn'
                ? 'এখন না থাকলে খালি রাখুন — কোনো সমস্যা হবে না। পরে আইডি বসালেই অটোমেটিক কাজ করবে।'
                : 'Completely optional — leave blank if you do not use them yet. Strict format validation keeps your site safe.'}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label
                htmlFor="seo-gsc-verify"
                className="block text-xs font-bold text-[#111827] mb-1"
              >
                Google Search Console Code
              </label>
              <input
                id="seo-gsc-verify"
                type="text"
                placeholder="e.g. abc123XYZ_verification_code"
                value={googleSiteVerification}
                onChange={(e) => setGoogleSiteVerification(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm font-mono focus:outline-none focus:border-[#F97316]"
              />
            </div>

            <div>
              <label htmlFor="seo-ga4-id" className="block text-xs font-bold text-[#111827] mb-1">
                Google Analytics 4 (GA4 ID)
              </label>
              <input
                id="seo-ga4-id"
                type="text"
                placeholder="G-XXXXXXXXXX"
                value={googleAnalyticsId}
                onChange={(e) => setGoogleAnalyticsId(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm font-mono focus:outline-none focus:border-[#F97316]"
              />
            </div>

            <div>
              <label htmlFor="seo-fb-pixel" className="block text-xs font-bold text-[#111827] mb-1">
                Facebook / Meta Pixel ID
              </label>
              <input
                id="seo-fb-pixel"
                type="text"
                inputMode="numeric"
                placeholder="123456789012345"
                value={facebookPixelId}
                onChange={(e) => setFacebookPixelId(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm font-mono focus:outline-none focus:border-[#F97316]"
              />
            </div>
          </div>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
            {error}
          </div>
        )}

        {savedNotice && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-700">
            {lang === 'bn'
              ? 'SEO সেটিংস সফলভাবে সেভ ও লাইভ হয়েছে।'
              : 'SEO settings saved and live across your storefront.'}
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-xs sm:text-sm font-bold transition-colors disabled:opacity-50 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>
              {saving
                ? lang === 'bn'
                  ? 'সেভ হচ্ছে...'
                  : 'Saving...'
                : lang === 'bn'
                  ? 'SEO সেটিংস সেভ করুন'
                  : 'Save SEO Settings'}
            </span>
          </button>
        </div>
      </form>
    </div>
  );
}
