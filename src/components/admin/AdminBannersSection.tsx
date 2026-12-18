import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Edit3,
  Eye,
  EyeOff,
  Image as ImageIcon,
  MessageCircle,
  Plus,
  Save,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type {
  HeroBannerActionType,
  HeroBannerSlide,
  HeroBannerTheme,
  Language,
  StoreCategory,
} from '../../types/store';
import type { AdminBannerFormPayload } from '../../utils/authApi';
import { sanitizeProductImageUrl } from '../../utils/admin';
import { toLocalizedDigits } from '../../utils/commerce';

interface AdminBannersSectionProps {
  lang: Language;
  banners: HeroBannerSlide[];
  categories: StoreCategory[];
  onCreateBanner: (payload: AdminBannerFormPayload) => Promise<void>;
  onUpdateBanner: (bannerId: string, payload: AdminBannerFormPayload) => Promise<void>;
  onDeleteBanner: (bannerId: string) => Promise<void>;
  onReorderBanners: (bannerIds: string[]) => Promise<void>;
}

const EMPTY_FORM: AdminBannerFormPayload = {
  badgeEn: '100% Authentic · Sealed Import',
  badgeBn: '১০০% আসল · সিলড ইম্পোর্ট',
  titleEn: '',
  titleBn: '',
  subtitleEn: '',
  subtitleBn: '',
  ctaLabelEn: 'Shop Now',
  ctaLabelBn: 'এখনই কিনুন',
  secondaryCtaLabelEn: '',
  secondaryCtaLabelBn: '',
  actionType: 'shop',
  targetCategory: 'combos',
  imageUrl: '',
  theme: 'dark',
  active: true,
};

export function AdminBannersSection({
  lang,
  banners,
  categories,
  onCreateBanner,
  onUpdateBanner,
  onDeleteBanner,
  onReorderBanners,
}: AdminBannersSectionProps) {
  const sortedBanners = useMemo(
    () => [...banners].sort((a, b) => a.order - b.order),
    [banners]
  );

  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<AdminBannerFormPayload>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const activeCount = sortedBanners.filter((b) => b.active).length;

  const startEdit = (banner: HeroBannerSlide) => {
    setEditingId(banner.id);
    setErrorMsg('');
    setForm({
      badgeEn: banner.badge.en,
      badgeBn: banner.badge.bn,
      titleEn: banner.title.en,
      titleBn: banner.title.bn,
      subtitleEn: banner.subtitle.en,
      subtitleBn: banner.subtitle.bn,
      ctaLabelEn: banner.ctaLabel.en,
      ctaLabelBn: banner.ctaLabel.bn,
      secondaryCtaLabelEn: banner.secondaryCtaLabel?.en || '',
      secondaryCtaLabelBn: banner.secondaryCtaLabel?.bn || '',
      actionType: banner.actionType,
      targetCategory: banner.targetCategory || categories[0]?.id || 'combos',
      imageUrl: banner.imageUrl || '',
      theme: banner.theme,
      active: banner.active,
    });
  };

  const resetToNew = () => {
    setEditingId(null);
    setErrorMsg('');
    setForm({
      ...EMPTY_FORM,
      targetCategory: categories[0]?.id || 'combos',
    });
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setErrorMsg(
        lang === 'bn'
          ? 'শুধুমাত্র PNG, JPG বা WebP ছবি আপলোড করা যাবে।'
          : 'Only PNG, JPG, or WebP images are allowed.'
      );
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg(
        lang === 'bn'
          ? 'ছবির সাইজ ৫ এমবি-এর কম হতে হবে।'
          : 'Image file must be smaller than 5MB.'
      );
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) return;
      const img = new Image();
      img.onload = () => {
        const maxWidth = 1200;
        const scale = Math.min(1, maxWidth / Math.max(img.width, 1));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          setForm((prev) => ({ ...prev, imageUrl: dataUrl }));
          return;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const compressed = canvas.toDataURL('image/jpeg', 0.84);
        setForm((prev) => ({ ...prev, imageUrl: compressed }));
        setErrorMsg('');
      };
      img.onerror = () => {
        setErrorMsg(
          lang === 'bn' ? 'ছবিটি প্রসেস করা যায়নি।' : 'Could not process the selected image.'
        );
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (form.titleEn.trim().length < 2) {
      setErrorMsg(
        lang === 'bn'
          ? 'ব্যানারের ইংরেজি শিরোনাম কমপক্ষে ২ অক্ষরের হতে হবে।'
          : 'Banner title (English) must be at least 2 characters.'
      );
      return;
    }

    const safeImg = sanitizeProductImageUrl(form.imageUrl);
    if (safeImg === null) {
      setErrorMsg(
        lang === 'bn'
          ? 'সঠিক https:// ছবির লিংক দিন অথবা ছবি আপলোড করুন।'
          : 'Enter a valid https:// image URL or upload an image.'
      );
      return;
    }

    const payload: AdminBannerFormPayload = {
      ...form,
      badgeEn: form.badgeEn.trim(),
      badgeBn: form.badgeBn.trim() || form.badgeEn.trim(),
      titleEn: form.titleEn.trim(),
      titleBn: form.titleBn.trim() || form.titleEn.trim(),
      subtitleEn: form.subtitleEn.trim(),
      subtitleBn: form.subtitleBn.trim() || form.subtitleEn.trim(),
      ctaLabelEn: form.ctaLabelEn.trim() || 'Shop Now',
      ctaLabelBn: form.ctaLabelBn.trim() || form.ctaLabelEn.trim() || 'এখনই কিনুন',
      secondaryCtaLabelEn: (form.secondaryCtaLabelEn || '').trim(),
      secondaryCtaLabelBn:
        (form.secondaryCtaLabelBn || '').trim() || (form.secondaryCtaLabelEn || '').trim(),
      imageUrl: safeImg,
      targetCategory:
        form.actionType === 'category' || (form.secondaryCtaLabelEn || '').trim()
          ? form.targetCategory || categories[0]?.id || 'combos'
          : undefined,
    };

    setSaving(true);
    try {
      if (editingId) {
        await onUpdateBanner(editingId, payload);
      } else {
        await onCreateBanner(payload);
      }
      resetToNew();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not save hero banner.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (banner: HeroBannerSlide) => {
    setBusyId(banner.id);
    try {
      await onUpdateBanner(banner.id, {
        badgeEn: banner.badge.en,
        badgeBn: banner.badge.bn,
        titleEn: banner.title.en,
        titleBn: banner.title.bn,
        subtitleEn: banner.subtitle.en,
        subtitleBn: banner.subtitle.bn,
        ctaLabelEn: banner.ctaLabel.en,
        ctaLabelBn: banner.ctaLabel.bn,
        secondaryCtaLabelEn: banner.secondaryCtaLabel?.en || '',
        secondaryCtaLabelBn: banner.secondaryCtaLabel?.bn || '',
        actionType: banner.actionType,
        targetCategory: banner.targetCategory,
        imageUrl: banner.imageUrl || '',
        theme: banner.theme,
        active: !banner.active,
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleMove = async (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= sortedBanners.length) return;
    const nextOrder = [...sortedBanners];
    const [moved] = nextOrder.splice(index, 1);
    nextOrder.splice(targetIdx, 0, moved);
    setBusyId(moved.id);
    try {
      await onReorderBanners(nextOrder.map((b) => b.id));
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (bannerId: string) => {
    setBusyId(bannerId);
    try {
      await onDeleteBanner(bannerId);
      if (editingId === bannerId) resetToNew();
      setConfirmDeleteId(null);
    } finally {
      setBusyId(null);
    }
  };

  // Live Preview Styling
  const previewBg =
    form.theme === 'dark'
      ? 'bg-gradient-to-br from-[#111827] via-[#1B2232] to-[#7C2D12] text-white'
      : form.theme === 'orange'
        ? 'bg-gradient-to-br from-[#F97316] via-[#EA580C] to-[#9A3412] text-white'
        : 'bg-gradient-to-br from-white via-[#FFF7ED] to-[#FFEDD5] text-[#111827] border border-orange-200';

  const previewBadgeText =
    (lang === 'bn' ? form.badgeBn : form.badgeEn) || form.badgeEn || 'Ashol Product Shop';
  const previewTitleText =
    (lang === 'bn' ? form.titleBn : form.titleEn) ||
    form.titleEn ||
    (lang === 'bn' ? 'আপনার ব্যানারের শিরোনাম এখানে দেখাবে' : 'Your Banner Headline Preview');
  const previewSubtitleText =
    (lang === 'bn' ? form.subtitleBn : form.subtitleEn) ||
    form.subtitleEn ||
    (lang === 'bn'
      ? 'অফারের বিবরণ বা ডেলিভারি তথ্য লিখুন'
      : 'Add your offer details or delivery highlight');
  const previewCtaText =
    (lang === 'bn' ? form.ctaLabelBn : form.ctaLabelEn) || form.ctaLabelEn || 'Shop Now';

  return (
    <div className="space-y-5" data-testid="admin-banners-section">
      {/* Live Mini Preview Strip */}
      <div className="bg-white rounded-xl border border-gray-200 p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div>
            <h2 className="text-sm font-extrabold text-[#111827] flex items-center gap-2">
              <ImageIcon className="w-4 h-4 text-[#F97316]" />
              {lang === 'bn' ? 'হিরো ব্যানার লাইভ প্রিভিউ' : 'Live Hero Banner Preview'}
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">
              {lang === 'bn'
                ? 'নিচের ফর্মে যা লিখবেন বা ছবি দেবেন তা হোমপেজে ঠিক এভাবে দেখাবে'
                : 'Preview how your banner looks live on the storefront homepage'}
            </p>
          </div>
          <span className="text-[11px] font-bold px-2.5 py-1 rounded-md bg-[#F8FAFC] border border-gray-200 text-gray-700 tabular-nums">
            {lang === 'bn'
              ? `সক্রিয় স্লাইড: ${toLocalizedDigits(activeCount, lang)} / ${toLocalizedDigits(sortedBanners.length, lang)}`
              : `Active slides: ${activeCount} / ${sortedBanners.length}`}
          </span>
        </div>

        <div className={`rounded-2xl p-5 sm:p-6 transition-colors ${previewBg}`}>
          <div className="grid grid-cols-1 sm:grid-cols-12 items-center gap-4">
            <div className={form.imageUrl ? 'sm:col-span-8 space-y-2' : 'sm:col-span-12 space-y-2'}>
              <p
                className={`inline-flex items-center gap-1.5 text-[11px] font-bold ${
                  form.theme === 'light' ? 'text-[#EA580C]' : 'text-orange-200'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>{previewBadgeText}</span>
              </p>
              <p className="text-lg sm:text-2xl font-extrabold leading-tight">
                {previewTitleText}
              </p>
              <p
                className={`text-xs sm:text-sm ${
                  form.theme === 'light' ? 'text-slate-700' : 'text-white/85'
                }`}
              >
                {previewSubtitleText}
              </p>
              <div className="pt-1 flex flex-wrap gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold ${
                    form.theme === 'dark'
                      ? 'bg-[#F97316] text-white'
                      : 'bg-[#111827] text-white'
                  }`}
                >
                  {form.actionType === 'whatsapp' && (
                    <MessageCircle className="w-3.5 h-3.5 text-[#25D366]" />
                  )}
                  <span>{previewCtaText}</span>
                  {form.actionType !== 'whatsapp' && <ArrowRight className="w-3.5 h-3.5" />}
                </span>
              </div>
            </div>
            {form.imageUrl && sanitizeProductImageUrl(form.imageUrl) && (
              <div className="sm:col-span-4 flex justify-end">
                <div className="w-full max-w-[200px] aspect-[4/3] rounded-xl overflow-hidden bg-white border border-white/25 shadow-md">
                  <img
                    src={form.imageUrl}
                    alt="Hero banner preview"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main Split: Form (Left) + Active Slides List (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Add / Edit Banner Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-6 bg-white rounded-xl border border-gray-200 p-5 space-y-4 self-start"
        >
          <div className="flex items-center justify-between pb-3 border-b border-gray-100">
            <div>
              <h3 className="text-sm font-extrabold text-[#111827] flex items-center gap-1.5">
                {editingId ? (
                  <Edit3 className="w-4 h-4 text-[#F97316]" />
                ) : (
                  <Plus className="w-4 h-4 text-[#F97316]" />
                )}
                {editingId
                  ? lang === 'bn'
                    ? 'হিরো ব্যানার এডিট করুন'
                    : 'Edit Hero Banner'
                  : lang === 'bn'
                    ? 'নতুন হিরো ব্যানার যোগ করুন'
                    : 'Add New Hero Banner'}
              </h3>
              <p className="text-xs text-gray-500 mt-0.5">
                {lang === 'bn'
                  ? 'ইংরেজি ও বাংলায় শিরোনাম, বাটন ও ছবি সেট করুন'
                  : 'Set bilingual headline, theme, button action, and photo'}
              </p>
            </div>
            {editingId && (
              <button
                type="button"
                onClick={resetToNew}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-gray-200 text-xs font-bold text-gray-600 hover:bg-gray-50 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                {lang === 'bn' ? 'নতুন তৈরি' : 'New Slide'}
              </button>
            )}
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-semibold text-red-700"
            >
              {errorMsg}
            </div>
          )}

          {/* Theme Picker */}
          <div>
            <p className="text-xs font-bold text-gray-700 mb-1.5">
              {lang === 'bn' ? 'ব্যানার থিম / রঙ' : 'Banner Theme'}
            </p>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'dark', en: 'Jet Black', bn: 'ডার্ক (কালো)', swatch: 'bg-[#111827]' },
                  { id: 'light', en: 'Warm White', bn: 'লাইট (সাদা)', swatch: 'bg-[#FFF7ED] border border-orange-300' },
                  { id: 'orange', en: 'Brand Orange', bn: 'কমলা (অরেঞ্জ)', swatch: 'bg-[#F97316]' },
                ] as { id: HeroBannerTheme; en: string; bn: string; swatch: string }[]
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setForm((prev) => ({ ...prev, theme: item.id }))}
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-xs font-bold transition-colors cursor-pointer ${
                    form.theme === item.id
                      ? 'border-[#F97316] bg-orange-50 text-[#EA580C]'
                      : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  <span className={`w-3.5 h-3.5 rounded-full shrink-0 ${item.swatch}`} />
                  <span className="truncate">{item[lang]}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Title EN / BN */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="banner-title-en" className="block text-xs font-bold text-gray-700 mb-1">
                {lang === 'bn' ? 'শিরোনাম (English) *' : 'Headline (EN) *'}
              </label>
              <input
                id="banner-title-en"
                data-testid="banner-title-en-input"
                type="text"
                maxLength={120}
                value={form.titleEn}
                onChange={(e) => setForm((prev) => ({ ...prev, titleEn: e.target.value }))}
                placeholder="e.g., Eid Glow Skincare Deals"
                className="w-full px-3 py-2 rounded-lg border border-gray-300 text-xs focus:outline-none focus:border-[#F97316]"
              />
            </div>
            <div>
              <label htmlFor="banner-title-bn" className="block text-xs font-bold text-gray-700 mb-1">
                {lang === 'bn' ? 'শিরোনাম (বাংলা)' : 'Headline (BN)'}
              </label>
              <input
                id="banner-title-bn"
                type="text"
                maxLength={120}
                value={form.titleBn}
                onChange={(e) => setForm((prev) => ({ ...prev, titleBn: e.target.value }))}
                placeholder="যেমন: ঈদ গ্লো স্কিনকেয়ার অফার"
                className="w-full px-3 py-2 rounded-lg border border-gray-300 text-xs focus:outline-none focus:border-[#F97316]"
              />
            </div>
          </div>

          {/* Subtitle EN / BN */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="banner-sub-en" className="block text-xs font-bold text-gray-700 mb-1">
                {lang === 'bn' ? 'বিবরণ (English)' : 'Subtitle (EN)'}
              </label>
              <input
                id="banner-sub-en"
                type="text"
                maxLength={220}
                value={form.subtitleEn}
                onChange={(e) => setForm((prev) => ({ ...prev, subtitleEn: e.target.value }))}
                placeholder="e.g., Up to 25% off · Fast COD delivery"
                className="w-full px-3 py-2 rounded-lg border border-gray-300 text-xs focus:outline-none focus:border-[#F97316]"
              />
            </div>
            <div>
              <label htmlFor="banner-sub-bn" className="block text-xs font-bold text-gray-700 mb-1">
                {lang === 'bn' ? 'বিবরণ (বাংলা)' : 'Subtitle (BN)'}
              </label>
              <input
                id="banner-sub-bn"
                type="text"
                maxLength={220}
                value={form.subtitleBn}
                onChange={(e) => setForm((prev) => ({ ...prev, subtitleBn: e.target.value }))}
                placeholder="যেমন: ২৫% পর্যন্ত ছাড় · দ্রুত ক্যাশ অন ডেলিভারি"
                className="w-full px-3 py-2 rounded-lg border border-gray-300 text-xs focus:outline-none focus:border-[#F97316]"
              />
            </div>
          </div>

          {/* Badge EN / BN */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="banner-badge-en" className="block text-xs font-bold text-gray-700 mb-1">
                {lang === 'bn' ? 'উপরের ছোট ব্যাজ (EN)' : 'Top Badge (EN)'}
              </label>
              <input
                id="banner-badge-en"
                type="text"
                maxLength={80}
                value={form.badgeEn}
                onChange={(e) => setForm((prev) => ({ ...prev, badgeEn: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border border-gray-300 text-xs focus:outline-none focus:border-[#F97316]"
              />
            </div>
            <div>
              <label htmlFor="banner-badge-bn" className="block text-xs font-bold text-gray-700 mb-1">
                {lang === 'bn' ? 'উপরের ছোট ব্যাজ (বাংলা)' : 'Top Badge (BN)'}
              </label>
              <input
                id="banner-badge-bn"
                type="text"
                maxLength={80}
                value={form.badgeBn}
                onChange={(e) => setForm((prev) => ({ ...prev, badgeBn: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border border-gray-300 text-xs focus:outline-none focus:border-[#F97316]"
              />
            </div>
          </div>

          {/* CTA Label & Action */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="banner-cta-en" className="block text-xs font-bold text-gray-700 mb-1">
                {lang === 'bn' ? 'বাটনের লেখা (EN)' : 'Button Label (EN)'}
              </label>
              <input
                id="banner-cta-en"
                type="text"
                maxLength={40}
                value={form.ctaLabelEn}
                onChange={(e) => setForm((prev) => ({ ...prev, ctaLabelEn: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border border-gray-300 text-xs focus:outline-none focus:border-[#F97316]"
              />
            </div>
            <div>
              <label htmlFor="banner-cta-bn" className="block text-xs font-bold text-gray-700 mb-1">
                {lang === 'bn' ? 'বাটনের লেখা (বাংলা)' : 'Button Label (BN)'}
              </label>
              <input
                id="banner-cta-bn"
                type="text"
                maxLength={40}
                value={form.ctaLabelBn}
                onChange={(e) => setForm((prev) => ({ ...prev, ctaLabelBn: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border border-gray-300 text-xs focus:outline-none focus:border-[#F97316]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="banner-action" className="block text-xs font-bold text-gray-700 mb-1">
                {lang === 'bn' ? 'বাটনে ক্লিক করলে কি হবে' : 'Button Action'}
              </label>
              <select
                id="banner-action"
                value={form.actionType}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    actionType: e.target.value as HeroBannerActionType,
                  }))
                }
                className="w-full px-3 py-2 rounded-lg border border-gray-300 bg-white text-xs focus:outline-none focus:border-[#F97316]"
              >
                <option value="shop">
                  {lang === 'bn' ? 'সব প্রোডাক্ট দেখান (Shop Now)' : 'Scroll to Products (Shop Now)'}
                </option>
                <option value="category">
                  {lang === 'bn' ? 'নির্দিষ্ট ক্যাটাগরি খুলুন' : 'Open Specific Category'}
                </option>
                <option value="whatsapp">
                  {lang === 'bn' ? 'হোয়াটসঅ্যাপে অর্ডার খুলুন' : 'Open WhatsApp Order'}
                </option>
              </select>
            </div>

            {form.actionType === 'category' && (
              <div>
                <label
                  htmlFor="banner-target-cat"
                  className="block text-xs font-bold text-gray-700 mb-1"
                >
                  {lang === 'bn' ? 'টার্গেট ক্যাটাগরি' : 'Target Category'}
                </label>
                <select
                  id="banner-target-cat"
                  value={form.targetCategory || categories[0]?.id || 'combos'}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, targetCategory: e.target.value }))
                  }
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 bg-white text-xs focus:outline-none focus:border-[#F97316]"
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name[lang] || cat.name.en}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* Banner Photo Upload or URL */}
          <div className="space-y-2">
            <label htmlFor="banner-image-url" className="block text-xs font-bold text-gray-700">
              {lang === 'bn' ? 'ব্যানারের ছবি (আপলোড বা লিংক)' : 'Banner Image (Upload or URL)'}
            </label>
            <div className="flex flex-wrap gap-2">
              <input
                id="banner-image-url"
                type="text"
                value={form.imageUrl.startsWith('data:') ? '[Uploaded Image Ready]' : form.imageUrl}
                onChange={(e) => setForm((prev) => ({ ...prev, imageUrl: e.target.value }))}
                placeholder="https://... or upload photo"
                className="flex-1 min-w-[160px] px-3 py-2 rounded-lg border border-gray-300 text-xs focus:outline-none focus:border-[#F97316]"
              />
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleFileUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-gray-300 bg-[#F8FAFC] hover:bg-gray-100 text-xs font-bold text-[#111827] cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5 text-[#F97316]" />
                {lang === 'bn' ? 'আপলোড' : 'Upload'}
              </button>
              {form.imageUrl && (
                <button
                  type="button"
                  onClick={() => setForm((prev) => ({ ...prev, imageUrl: '' }))}
                  className="px-2.5 py-2 rounded-lg border border-gray-200 text-xs font-semibold text-gray-500 hover:text-red-600 cursor-pointer"
                >
                  {lang === 'bn' ? 'মুছুন' : 'Clear'}
                </button>
              )}
            </div>
          </div>

          {/* Active Toggle */}
          <label className="flex items-center gap-2 text-xs font-bold text-[#111827] cursor-pointer">
            <input
              type="checkbox"
              checked={form.active}
              onChange={(e) => setForm((prev) => ({ ...prev, active: e.target.checked }))}
              className="w-4 h-4 accent-[#F97316]"
            />
            <span>
              {lang === 'bn' ? 'হোমপেজে চালু রাখুন (Active)' : 'Show live on homepage (Active)'}
            </span>
          </label>

          <button
            type="submit"
            disabled={saving}
            data-testid="save-banner-btn"
            className="w-full py-2.5 rounded-lg bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-extrabold transition-colors flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>
              {saving
                ? lang === 'bn'
                  ? 'সংরক্ষণ হচ্ছে...'
                  : 'Saving...'
                : editingId
                  ? lang === 'bn'
                    ? 'ব্যানার আপডেট করুন'
                    : 'Update Hero Banner'
                  : lang === 'bn'
                    ? '+ নতুন ব্যানার যোগ করুন'
                    : '+ Add Hero Banner'}
            </span>
          </button>
        </form>

        {/* Saved Banners List */}
        <div className="lg:col-span-6 bg-white rounded-xl border border-gray-200 p-5 space-y-3 self-start">
          <div className="pb-3 border-b border-gray-100">
            <h3 className="text-sm font-extrabold text-[#111827]">
              {lang === 'bn' ? 'বর্তমান হিরো ব্যানারসমূহ' : 'Storefront Hero Banners'}
            </h3>
            <p className="text-xs text-gray-500 mt-0.5">
              {lang === 'bn'
                ? 'তীর চিহ্ন দিয়ে স্লাইডের ক্রম পরিবর্তন করুন বা এডিট / হাইড করুন'
                : 'Reorder slides with arrows, toggle visibility, or edit any banner'}
            </p>
          </div>

          <div className="divide-y divide-gray-100">
            {sortedBanners.map((banner, idx) => {
              const isBusy = busyId === banner.id;
              const isEditing = editingId === banner.id;
              return (
                <div
                  key={banner.id}
                  className={`py-3.5 flex items-start justify-between gap-3 ${
                    isEditing ? 'bg-orange-50/50 -mx-3 px-3 rounded-xl' : ''
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div
                      className={`w-14 h-11 rounded-lg overflow-hidden shrink-0 border flex items-center justify-center ${
                        banner.theme === 'dark'
                          ? 'bg-[#111827] border-gray-800 text-white'
                          : banner.theme === 'orange'
                            ? 'bg-[#F97316] border-orange-600 text-white'
                            : 'bg-[#FFF7ED] border-orange-200 text-[#EA580C]'
                      }`}
                    >
                      {banner.imageUrl ? (
                        <img
                          src={banner.imageUrl}
                          alt={banner.title.en}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <ImageIcon className="w-5 h-5" />
                      )}
                    </div>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[11px] font-bold text-gray-400 tabular-nums">
                          #{toLocalizedDigits(idx + 1, lang)}
                        </span>
                        <p className="text-xs font-extrabold text-[#111827] truncate">
                          {banner.title[lang] || banner.title.en}
                        </p>
                        <span
                          className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                            banner.active
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-gray-100 text-gray-500'
                          }`}
                        >
                          {banner.active
                            ? lang === 'bn'
                              ? 'চালু'
                              : 'Live'
                            : lang === 'bn'
                              ? 'লুকানো'
                              : 'Hidden'}
                        </span>
                      </div>
                      <p className="text-[11px] text-gray-500 truncate mt-0.5">
                        {banner.subtitle[lang] || banner.subtitle.en}
                      </p>
                    </div>
                  </div>

                  {/* Action Controls */}
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      disabled={isBusy || idx === 0}
                      onClick={() => void handleMove(idx, -1)}
                      aria-label={`Move ${banner.title.en} up`}
                      className="p-1.5 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={isBusy || idx === sortedBanners.length - 1}
                      onClick={() => void handleMove(idx, 1)}
                      aria-label={`Move ${banner.title.en} down`}
                      className="p-1.5 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleToggleActive(banner)}
                      aria-label={banner.active ? 'Hide banner' : 'Show banner'}
                      title={banner.active ? (lang === 'bn' ? 'লুকান' : 'Hide') : lang === 'bn' ? 'চালু করুন' : 'Show'}
                      className="p-1.5 rounded-lg border border-gray-200 text-gray-600 hover:border-[#F97316] hover:text-[#EA580C] cursor-pointer"
                    >
                      {banner.active ? (
                        <Eye className="w-3.5 h-3.5" />
                      ) : (
                        <EyeOff className="w-3.5 h-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => startEdit(banner)}
                      aria-label={`Edit ${banner.title.en}`}
                      className="p-1.5 rounded-lg border border-gray-200 text-gray-600 hover:border-[#F97316] hover:text-[#EA580C] cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>

                    {confirmDeleteId === banner.id ? (
                      <span className="inline-flex items-center gap-1 ml-1">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleDelete(banner.id)}
                          className="px-2 py-1 rounded bg-red-600 text-white text-[11px] font-bold cursor-pointer"
                        >
                          {lang === 'bn' ? 'মুছুন' : 'Del'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2 py-1 rounded border border-gray-200 text-[11px] text-gray-600 cursor-pointer"
                        >
                          {lang === 'bn' ? 'না' : 'No'}
                        </button>
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={isBusy || sortedBanners.length <= 1}
                        onClick={() => setConfirmDeleteId(banner.id)}
                        aria-label={`Delete ${banner.title.en}`}
                        title={
                          sortedBanners.length <= 1
                            ? lang === 'bn'
                              ? 'কমপক্ষে ১টি ব্যানার থাকতে হবে'
                              : 'At least 1 banner must remain'
                            : undefined
                        }
                        className="p-1.5 rounded-lg border border-gray-200 text-gray-400 hover:text-red-600 hover:border-red-200 disabled:opacity-30 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
