import { useMemo, useState, type FormEvent } from 'react';
import {
  Activity,
  Copy,
  ExternalLink,
  Megaphone,
  Plus,
  Search,
  Sparkles,
  Tag,
  Trash2,
} from 'lucide-react';
import type {
  AdminCoupon,
  CouponType,
  LandingPageRecord,
  Language,
  Product,
  SearchLogEntry,
  StoreSettings,
} from '../../types/store';
import { summarizeSearchAnalytics } from '../../utils/erpEngine';
import { formatBdt, toLocalizedDigits } from '../../utils/commerce';

interface AdminMarketingSectionProps {
  lang: Language;
  products: Product[];
  coupons: AdminCoupon[];
  landingPages: LandingPageRecord[];
  searchLogs: SearchLogEntry[];
  settings: StoreSettings;
  onSaveCoupons: (next: AdminCoupon[]) => void;
  onSaveLandingPages: (next: LandingPageRecord[]) => void;
  onSaveTrackingSettings: (patch: Partial<StoreSettings>) => Promise<void>;
  onSaveCustomKeywords: (keywords: Record<string, string[]>) => void;
  onNotify: (msg: string) => void;
}

export function AdminMarketingSection({
  lang,
  products,
  coupons,
  landingPages,
  searchLogs,
  settings,
  onSaveCoupons,
  onSaveLandingPages,
  onSaveTrackingSettings,
  onSaveCustomKeywords,
  onNotify,
}: AdminMarketingSectionProps) {
  const [subTab, setSubTab] = useState<'coupons' | 'landing' | 'tracking' | 'search'>('coupons');

  // Coupon form
  const [cpnCode, setCpnCode] = useState('');
  const [cpnType, setCpnType] = useState<CouponType>('percent');
  const [cpnValue, setCpnValue] = useState('10');
  const [cpnMin, setCpnMin] = useState('400');
  const [cpnMaxUsage, setCpnMaxUsage] = useState('100');
  const [cpnExpiry, setCpnExpiry] = useState('2027-12-31');
  const [cpnDesc, setCpnDesc] = useState('');

  // Landing Page form
  const [lpTitleEn, setLpTitleEn] = useState('');
  const [lpTitleBn, setLpTitleBn] = useState('');
  const [lpSlug, setLpSlug] = useState('');
  const [lpProductId, setLpProductId] = useState(products[0]?.id || '');
  const [lpCampaignTag, setLpCampaignTag] = useState('fb_campaign');
  const [lpCta, setLpCta] = useState('Order Now (Cash on Delivery)');

  // Pixel / GA4 / GTM form
  const [fbPixel, setFbPixel] = useState(settings.facebookPixelId || '');
  const [ga4Id, setGa4Id] = useState(settings.googleAnalyticsId || '');
  const [gtmId, setGtmId] = useState(settings.googleTagManagerId || '');
  const [trackingSaving, setTrackingSaving] = useState(false);

  // Custom search keywords
  const [kwRoot, setKwRoot] = useState('');
  const [kwSynonyms, setKwSynonyms] = useState('');

  const searchSummary = useMemo(() => summarizeSearchAnalytics(searchLogs), [searchLogs]);

  const handleCreateCoupon = (e: FormEvent) => {
    e.preventDefault();
    const code = cpnCode.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    if (code.length < 3) return;
    const next: AdminCoupon = {
      id: `cpn_${Date.now()}`,
      code,
      type: cpnType,
      value: Math.max(1, Math.round(Number(cpnValue) || 10)),
      minSubtotal: Math.max(0, Math.round(Number(cpnMin) || 0)),
      maxUsage: Math.max(1, Math.round(Number(cpnMaxUsage) || 100)),
      expiresAtIso: cpnExpiry || undefined,
      active: true,
      usageCount: 0,
      description: cpnDesc.trim() || `${cpnValue}${cpnType === 'percent' ? '%' : '৳'} off`,
      createdAtIso: new Date().toISOString(),
    };
    onSaveCoupons([next, ...coupons]);
    setCpnCode('');
    setCpnDesc('');
    onNotify(lang === 'bn' ? `কুপন ${code} তৈরি হয়েছে` : `Coupon ${code} created`);
  };

  const handleCreateLandingPage = (e: FormEvent) => {
    e.preventDefault();
    if (lpTitleEn.trim().length < 3) return;
    const slug = (lpSlug.trim() || lpTitleEn.trim())
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    const now = new Date().toISOString();
    const next: LandingPageRecord = {
      id: `lp_${Date.now()}`,
      slug: slug || `offer-${Date.now().toString().slice(-4)}`,
      titleEn: lpTitleEn.trim(),
      titleBn: lpTitleBn.trim() || lpTitleEn.trim(),
      subtitleEn: '100% Authentic Sealed Skincare · Cash on Delivery Across 64 Districts',
      subtitleBn: '১০০% আসল সিলড স্কিনকেয়ার · সারাদেশের ৬৪ জেলায় ক্যাশ অন ডেলিভারি',
      badgeText: 'SPECIAL CAMPAIGN',
      productId: lpProductId || products[0]?.id || '',
      highlights: [
        '100% Authentic & Sealed Product',
        'No Advance Needed — Pay Cash on Delivery',
        'Fast Delivery Across All 64 Districts',
      ],
      ctaText: lpCta.trim() || 'Order Now',
      campaignTag: lpCampaignTag.trim() || 'campaign',
      published: true,
      views: 0,
      ordersCount: 0,
      createdAtIso: now,
      updatedAtIso: now,
    };
    onSaveLandingPages([next, ...landingPages]);
    setLpTitleEn('');
    setLpTitleBn('');
    setLpSlug('');
    onNotify(lang === 'bn' ? 'নতুন ল্যান্ডিং পেজ তৈরি হয়েছে' : 'Landing page created');
  };

  const handleSavePixels = async (e: FormEvent) => {
    e.preventDefault();
    setTrackingSaving(true);
    try {
      await onSaveTrackingSettings({
        facebookPixelId: fbPixel.trim(),
        googleAnalyticsId: ga4Id.trim(),
        googleTagManagerId: gtmId.trim(),
      });
      onNotify(lang === 'bn' ? 'পিক্সেল ও ট্র্যাকিং সেভ হয়েছে' : 'Tracking IDs saved');
    } finally {
      setTrackingSaving(false);
    }
  };

  const handleAddKeyword = (e: FormEvent) => {
    e.preventDefault();
    const root = kwRoot.trim().toLowerCase();
    const syns = kwSynonyms
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (!root || syns.length === 0) return;
    const current = { ...(settings.customSearchKeywords || {}) };
    current[root] = Array.from(new Set([...(current[root] || []), ...syns]));
    onSaveCustomKeywords(current);
    setKwRoot('');
    setKwSynonyms('');
    onNotify(lang === 'bn' ? 'কাস্টম সার্চ কিওয়ার্ড যোগ হয়েছে' : 'Custom search keyword added');
  };

  return (
    <div className="space-y-5">
      {/* Sub-tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-gray-200 pb-3">
        <button
          type="button"
          onClick={() => setSubTab('coupons')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold cursor-pointer ${
            subTab === 'coupons'
              ? 'bg-[#111827] text-white'
              : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
          }`}
        >
          <Tag className="w-3.5 h-3.5 text-[#F97316]" />
          {lang === 'bn' ? 'কুপন ও ডিসকাউন্ট' : 'Coupons & Discounts'}
        </button>
        <button
          type="button"
          onClick={() => setSubTab('landing')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold cursor-pointer ${
            subTab === 'landing'
              ? 'bg-[#111827] text-white'
              : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5 text-[#F97316]" />
          {lang === 'bn' ? 'ল্যান্ডিং পেজ' : 'Landing Pages'}
        </button>
        <button
          type="button"
          onClick={() => setSubTab('tracking')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold cursor-pointer ${
            subTab === 'tracking'
              ? 'bg-[#111827] text-white'
              : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
          }`}
        >
          <Activity className="w-3.5 h-3.5 text-[#F97316]" />
          {lang === 'bn' ? 'পিক্সেল, GA4 ও GTM' : 'Pixels, GA4 & GTM'}
        </button>
        <button
          type="button"
          onClick={() => setSubTab('search')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold cursor-pointer ${
            subTab === 'search'
              ? 'bg-[#111827] text-white'
              : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
          }`}
        >
          <Search className="w-3.5 h-3.5 text-[#F97316]" />
          {lang === 'bn' ? 'সার্চ অ্যানালিটিক্স' : 'Search Analytics'}
        </button>
      </div>

      {/* 1. Coupons */}
      {subTab === 'coupons' && (
        <div className="space-y-4">
          <form onSubmit={handleCreateCoupon} className="bg-white rounded-xl border border-gray-200 p-4 space-y-3">
            <h2 className="text-sm font-extrabold text-[#111827]">
              {lang === 'bn' ? 'নতুন ডিসকাউন্ট কুপন তৈরি করুন' : 'Create Discount Coupon'}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-6 gap-2.5">
              <input
                type="text"
                value={cpnCode}
                onChange={(e) => setCpnCode(e.target.value.toUpperCase())}
                placeholder="CODE (e.g. EID15)"
                required
                className="px-3 py-2 rounded-lg border border-gray-300 text-xs font-mono uppercase"
              />
              <select
                value={cpnType}
                onChange={(e) => setCpnType(e.target.value as CouponType)}
                className="px-3 py-2 rounded-lg border border-gray-300 bg-white text-xs font-bold"
              >
                <option value="percent">% Percent</option>
                <option value="fixed">৳ Fixed</option>
              </select>
              <input
                type="number"
                min={1}
                value={cpnValue}
                onChange={(e) => setCpnValue(e.target.value)}
                placeholder="Value"
                className="px-3 py-2 rounded-lg border border-gray-300 text-xs tabular-nums"
              />
              <input
                type="number"
                min={0}
                value={cpnMin}
                onChange={(e) => setCpnMin(e.target.value)}
                placeholder="Min Order ৳"
                className="px-3 py-2 rounded-lg border border-gray-300 text-xs tabular-nums"
              />
              <input
                type="number"
                min={1}
                value={cpnMaxUsage}
                onChange={(e) => setCpnMaxUsage(e.target.value)}
                placeholder="Max Uses"
                className="px-3 py-2 rounded-lg border border-gray-300 text-xs tabular-nums"
              />
              <input
                type="date"
                value={cpnExpiry}
                onChange={(e) => setCpnExpiry(e.target.value)}
                className="px-3 py-2 rounded-lg border border-gray-300 text-xs"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <input
                type="text"
                value={cpnDesc}
                onChange={(e) => setCpnDesc(e.target.value)}
                placeholder={lang === 'bn' ? 'কুপনের বিবরণ (ঐচ্ছিক)' : 'Short description (optional)'}
                className="flex-1 min-w-[200px] px-3 py-2 rounded-lg border border-gray-300 text-xs"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-bold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                {lang === 'bn' ? 'কুপন তৈরি' : 'Create Coupon'}
              </button>
            </div>
          </form>

          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#F8FAFC] border-b border-gray-200 text-[11px] font-semibold uppercase text-gray-500">
                  <th className="py-3 px-4">{lang === 'bn' ? 'কোড' : 'Code'}</th>
                  <th className="py-3 px-3">{lang === 'bn' ? 'ছাড়' : 'Discount'}</th>
                  <th className="py-3 px-3">{lang === 'bn' ? 'ন্যূনতম অর্ডার' : 'Min Order'}</th>
                  <th className="py-3 px-3">{lang === 'bn' ? 'ব্যবহার / সীমা' : 'Usage'}</th>
                  <th className="py-3 px-3">{lang === 'bn' ? 'মেয়াদ' : 'Expiry'}</th>
                  <th className="py-3 px-4 text-right">{lang === 'bn' ? 'অ্যাকশন' : 'Actions'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {coupons.map((c) => (
                  <tr key={c.id} className="hover:bg-[#F8FAFC]">
                    <td className="py-3 px-4">
                      <p className="font-mono font-extrabold text-[#111827]">{c.code}</p>
                      <p className="text-[11px] text-gray-500">{c.description}</p>
                    </td>
                    <td className="py-3 px-3 font-bold text-[#EA580C] tabular-nums">
                      {c.type === 'percent' ? `${c.value}%` : formatBdt(c.value, lang)}
                    </td>
                    <td className="py-3 px-3 tabular-nums">{formatBdt(c.minSubtotal, lang)}</td>
                    <td className="py-3 px-3 tabular-nums">
                      <strong>{c.usageCount}</strong> / {c.maxUsage ?? '∞'}
                    </td>
                    <td className="py-3 px-3 text-gray-500 tabular-nums">
                      {c.expiresAtIso ? c.expiresAtIso.slice(0, 10) : 'No expiry'}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap space-x-2">
                      <button
                        type="button"
                        onClick={() =>
                          onSaveCoupons(
                            coupons.map((item) =>
                              item.id === c.id ? { ...item, active: !item.active } : item
                            )
                          )
                        }
                        className={`px-2.5 py-1 rounded text-[11px] font-bold cursor-pointer ${
                          c.active ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-100 text-gray-500'
                        }`}
                      >
                        {c.active ? 'ACTIVE' : 'PAUSED'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onSaveCoupons(coupons.filter((item) => item.id !== c.id))}
                        className="p-1 text-gray-400 hover:text-red-600 cursor-pointer"
                        aria-label={`Delete coupon ${c.code}`}
                      >
                        <Trash2 className="w-3.5 h-3.5 inline" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 2. Landing Pages */}
      {subTab === 'landing' && (
        <div className="space-y-4">
          <form onSubmit={handleCreateLandingPage} className="bg-white rounded-xl border border-gray-200 p-4 space-y-3">
            <h2 className="text-sm font-extrabold text-[#111827]">
              {lang === 'bn' ? 'নতুন ক্যাম্পেইন ল্যান্ডিং পেজ তৈরি করুন' : 'Create Product / Campaign Landing Page'}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                type="text"
                value={lpTitleEn}
                onChange={(e) => setLpTitleEn(e.target.value)}
                placeholder="Landing Page Title (English)"
                required
                className="px-3 py-2 rounded-lg border border-gray-300 text-xs"
              />
              <input
                type="text"
                value={lpTitleBn}
                onChange={(e) => setLpTitleBn(e.target.value)}
                placeholder="ল্যান্ডিং পেজ টাইটেল (বাংলা)"
                className="px-3 py-2 rounded-lg border border-gray-300 text-xs"
              />
              <input
                type="text"
                value={lpSlug}
                onChange={(e) => setLpSlug(e.target.value)}
                placeholder="Custom URL slug (e.g. eid-skincare-offer)"
                className="px-3 py-2 rounded-lg border border-gray-300 text-xs font-mono"
              />
              <select
                value={lpProductId}
                onChange={(e) => setLpProductId(e.target.value)}
                className="px-3 py-2 rounded-lg border border-gray-300 bg-white text-xs font-semibold"
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name[lang]} ({formatBdt(p.price, lang)})
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={lpCampaignTag}
                onChange={(e) => setLpCampaignTag(e.target.value)}
                placeholder="Campaign Tag (e.g. fb_ads_jan)"
                className="px-3 py-2 rounded-lg border border-gray-300 text-xs font-mono"
              />
              <input
                type="text"
                value={lpCta}
                onChange={(e) => setLpCta(e.target.value)}
                placeholder="CTA Button Text"
                className="px-3 py-2 rounded-lg border border-gray-300 text-xs"
              />
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-bold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              {lang === 'bn' ? 'ল্যান্ডিং পেজ পাবলিশ করুন' : 'Create Landing Page'}
            </button>
          </form>

          <div className="space-y-3">
            {landingPages.map((lp) => {
              const shareUrl = `${window.location.origin}/?page=${lp.slug}`;
              const convRate = lp.views > 0 ? ((lp.ordersCount / lp.views) * 100).toFixed(1) : '0.0';
              return (
                <div
                  key={lp.id}
                  className="bg-white rounded-xl border border-gray-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-extrabold text-[#111827]">
                        {lang === 'bn' ? lp.titleBn : lp.titleEn}
                      </p>
                      <span className="text-[11px] font-mono text-[#EA580C]">?page={lp.slug}</span>
                    </div>
                    <p className="text-xs text-gray-500 tabular-nums">
                      Tag: <strong className="font-mono">{lp.campaignTag}</strong> · Views:{' '}
                      <strong>{lp.views}</strong> · Orders: <strong>{lp.ordersCount}</strong> · CVR:{' '}
                      <strong className="text-emerald-700">{convRate}%</strong>
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        void navigator.clipboard?.writeText(shareUrl);
                        onNotify(lang === 'bn' ? 'লিংক কপি হয়েছে' : 'Landing page URL copied');
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-gray-200 text-xs font-bold text-[#111827] hover:bg-gray-50 cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      {lang === 'bn' ? 'লিংক কপি' : 'Copy Link'}
                    </button>
                    <a
                      href={`/?page=${lp.slug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-gray-200 text-xs font-bold text-blue-700 hover:bg-blue-50"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      {lang === 'bn' ? 'দেখুন' : 'Preview'}
                    </a>
                    <button
                      type="button"
                      onClick={() =>
                        onSaveLandingPages(
                          landingPages.map((item) =>
                            item.id === lp.id ? { ...item, published: !item.published } : item
                          )
                        )
                      }
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                        lp.published ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-100 text-gray-500'
                      }`}
                    >
                      {lp.published ? 'LIVE' : 'DRAFT'}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onSaveLandingPages(landingPages.filter((item) => item.id !== lp.id))
                      }
                      className="p-1.5 text-gray-400 hover:text-red-600 cursor-pointer"
                      aria-label="Delete landing page"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 3. Pixels, GA4 & GTM */}
      {subTab === 'tracking' && (
        <div className="space-y-4">
          <form onSubmit={handleSavePixels} className="bg-white rounded-xl border border-gray-200 p-5 space-y-4">
            <h2 className="text-sm font-extrabold text-[#111827] flex items-center gap-2">
              <Megaphone className="w-4 h-4 text-[#F97316]" />
              {lang === 'bn'
                ? 'Facebook Pixel, Google Analytics & Tag Manager'
                : 'Facebook Pixel, Google Analytics (GA4) & Google Tag Manager (GTM)'}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Facebook Pixel ID
                </label>
                <input
                  type="text"
                  value={fbPixel}
                  onChange={(e) => setFbPixel(e.target.value)}
                  placeholder="e.g. 123456789012345"
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Google Analytics 4 (Measurement ID)
                </label>
                <input
                  type="text"
                  value={ga4Id}
                  onChange={(e) => setGa4Id(e.target.value)}
                  placeholder="e.g. G-XXXXXXXXXX"
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Google Tag Manager (Container ID)
                </label>
                <input
                  type="text"
                  value={gtmId}
                  onChange={(e) => setGtmId(e.target.value)}
                  placeholder="e.g. GTM-XXXXXXX"
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 text-xs font-mono"
                />
              </div>
            </div>

            <div className="rounded-lg bg-[#F8FAFC] border border-gray-200 p-3.5 text-xs space-y-1.5">
              <p className="font-bold text-[#111827]">
                {lang === 'bn' ? 'স্বয়ংক্রিয় কনভার্শন ইভেন্ট চালু আছে:' : 'Active Conversion Events Wired:'}
              </p>
              <p className="text-gray-600 font-mono">
                ViewContent · AddToCart · InitiateCheckout · Purchase (with BDT value & Order ID)
              </p>
            </div>

            <button
              type="submit"
              disabled={trackingSaving}
              className="px-5 py-2.5 rounded-lg bg-[#111827] hover:bg-gray-800 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
            >
              {trackingSaving
                ? lang === 'bn'
                  ? 'সেভ হচ্ছে...'
                  : 'Saving...'
                : lang === 'bn'
                  ? 'ট্র্যাকিং সেভ করুন'
                  : 'Save Tracking IDs'}
            </button>
          </form>
        </div>
      )}

      {/* 4. Smart Search Analytics */}
      {subTab === 'search' && (
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-3.5">
            <div className="bg-white rounded-xl border border-gray-200 p-4">
              <p className="text-[11px] font-semibold uppercase text-gray-500">
                {lang === 'bn' ? 'মোট সার্চ' : 'Total Searches'}
              </p>
              <p className="mt-1.5 text-xl font-extrabold text-[#111827] tabular-nums">
                {toLocalizedDigits(searchSummary.totalSearches, lang)}
              </p>
            </div>
            <div className="bg-white rounded-xl border border-gray-200 p-4">
              <p className="text-[11px] font-semibold uppercase text-gray-500">
                {lang === 'bn' ? 'ইউনিক কিওয়ার্ড' : 'Unique Keywords'}
              </p>
              <p className="mt-1.5 text-xl font-extrabold text-[#111827] tabular-nums">
                {toLocalizedDigits(searchSummary.uniqueQueries, lang)}
              </p>
            </div>
            <div className="bg-white rounded-xl border border-gray-200 p-4">
              <p className="text-[11px] font-semibold uppercase text-gray-500">
                {lang === 'bn' ? 'রেজাল্টহীন সার্চ' : 'Zero-Result Searches'}
              </p>
              <p className="mt-1.5 text-xl font-extrabold text-amber-700 tabular-nums">
                {toLocalizedDigits(searchSummary.zeroResultCount, lang)}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-white rounded-xl border border-gray-200 p-4 space-y-2.5">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-gray-600">
                {lang === 'bn' ? 'সবচেয়ে বেশি খোঁজা কিওয়ার্ড' : 'Most Searched Keywords'}
              </h3>
              {searchSummary.topKeywords.length === 0 ? (
                <p className="text-xs text-gray-400">No search data yet.</p>
              ) : (
                <div className="divide-y divide-gray-100 text-xs">
                  {searchSummary.topKeywords.map((kw) => (
                    <div key={kw.query} className="py-2 flex items-center justify-between">
                      <span className="font-bold text-[#111827]">{kw.query}</span>
                      <span className="text-gray-500 tabular-nums">
                        {kw.count}× · avg {kw.avgResults} results
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white rounded-xl border border-gray-200 p-4 space-y-2.5">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-amber-700">
                {lang === 'bn' ? 'রেজাল্ট ছাড়া সার্চ (সুযোগ)' : 'Zero-Result Searches (Demand Gap)'}
              </h3>
              {searchSummary.zeroResultQueries.length === 0 ? (
                <p className="text-xs text-emerald-700">
                  {lang === 'bn' ? 'সব সার্চেই প্রোডাক্ট পাওয়া গেছে!' : 'Every customer search matched products!'}
                </p>
              ) : (
                <div className="divide-y divide-gray-100 text-xs">
                  {searchSummary.zeroResultQueries.map((kw) => (
                    <div key={kw.query} className="py-2 flex items-center justify-between">
                      <span className="font-bold text-[#111827]">{kw.query}</span>
                      <span className="text-amber-700 font-bold tabular-nums">{kw.count}×</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Custom Search Keywords / Bilingual Synonyms */}
          <form onSubmit={handleAddKeyword} className="bg-white rounded-xl border border-gray-200 p-4 space-y-3">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-gray-600">
              {lang === 'bn' ? 'কাস্টম সার্চ কিওয়ার্ড ও সিনোনিম' : 'Custom Search Keywords & Synonyms'}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
              <input
                type="text"
                value={kwRoot}
                onChange={(e) => setKwRoot(e.target.value)}
                placeholder="Root word (e.g. toner)"
                className="sm:col-span-4 px-3 py-2 rounded-lg border border-gray-300 text-xs"
              />
              <input
                type="text"
                value={kwSynonyms}
                onChange={(e) => setKwSynonyms(e.target.value)}
                placeholder="Synonyms (comma separated: টোনার, mist, glow)"
                className="sm:col-span-6 px-3 py-2 rounded-lg border border-gray-300 text-xs"
              />
              <button
                type="submit"
                className="sm:col-span-2 px-3 py-2 rounded-lg bg-[#111827] text-white text-xs font-bold cursor-pointer"
              >
                {lang === 'bn' ? '+ যোগ' : '+ Add'}
              </button>
            </div>
            {Object.keys(settings.customSearchKeywords || {}).length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1 text-xs">
                {Object.entries(settings.customSearchKeywords || {}).map(([root, syns]) => (
                  <div
                    key={root}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-gray-200 bg-[#F8FAFC]"
                  >
                    <strong>{root}:</strong> {syns.join(', ')}
                    <button
                      type="button"
                      onClick={() => {
                        const copy = { ...(settings.customSearchKeywords || {}) };
                        delete copy[root];
                        onSaveCustomKeywords(copy);
                      }}
                      className="text-gray-400 hover:text-red-600 cursor-pointer"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}
          </form>
        </div>
      )}
    </div>
  );
}
