import { useState, type FormEvent } from 'react';
import {
  FileText,
  Image as ImageIcon,
  Plus,
  Save,
  Settings,
  Trash2,
} from 'lucide-react';
import type {
  CmsPageRecord,
  HeroBannerSlide,
  Language,
  StoreCategory,
  StoreSettings,
} from '../../types/store';
import type { AdminBannerFormPayload } from '../../utils/authApi';
import { AdminBannersSection } from './AdminBannersSection';

interface AdminContentSettingsSectionProps {
  lang: Language;
  cmsPages: CmsPageRecord[];
  banners: HeroBannerSlide[];
  categories: StoreCategory[];
  settings: StoreSettings;
  onSaveCmsPages: (next: CmsPageRecord[]) => void;
  onSaveGeneralSettings: (next: StoreSettings) => Promise<void>;
  onCreateBanner: (payload: AdminBannerFormPayload) => Promise<void>;
  onUpdateBanner: (bannerId: string, payload: AdminBannerFormPayload) => Promise<void>;
  onDeleteBanner: (bannerId: string) => Promise<void>;
  onReorderBanners: (bannerIds: string[]) => Promise<void>;
  onNotify: (msg: string) => void;
}

export function AdminContentSettingsSection({
  lang,
  cmsPages,
  banners,
  categories,
  settings,
  onSaveCmsPages,
  onSaveGeneralSettings,
  onCreateBanner,
  onUpdateBanner,
  onDeleteBanner,
  onReorderBanners,
  onNotify,
}: AdminContentSettingsSectionProps) {
  const [subTab, setSubTab] = useState<'pages' | 'banners' | 'settings'>('pages');
  const [activePageId, setActivePageId] = useState<string>(cmsPages[0]?.id || '');

  // New Custom CMS Page form
  const [newPageTitleEn, setNewPageTitleEn] = useState('');
  const [newPageTitleBn, setNewPageTitleBn] = useState('');

  // General Store Settings state
  const [formSettings, setFormSettings] = useState<StoreSettings>({ ...settings });
  const [savingSettings, setSavingSettings] = useState(false);

  const selectedPage = cmsPages.find((p) => p.id === activePageId) || cmsPages[0] || null;

  const updateSelectedPage = (patch: Partial<CmsPageRecord>) => {
    if (!selectedPage) return;
    const now = new Date().toISOString();
    onSaveCmsPages(
      cmsPages.map((p) => (p.id === selectedPage.id ? { ...p, ...patch, updatedAtIso: now } : p))
    );
  };

  const handleCreateCustomPage = (e: FormEvent) => {
    e.preventDefault();
    if (newPageTitleEn.trim().length < 2) return;
    const slug = newPageTitleEn
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    const next: CmsPageRecord = {
      id: `cms_custom_${Date.now()}`,
      slug: slug || `page-${Date.now().toString().slice(-4)}`,
      titleEn: newPageTitleEn.trim(),
      titleBn: newPageTitleBn.trim() || newPageTitleEn.trim(),
      contentEn: 'Write your custom page content here.',
      contentBn: 'এখানে আপনার পেজের তথ্য লিখুন।',
      isSystemPage: false,
      published: true,
      updatedAtIso: new Date().toISOString(),
    };
    onSaveCmsPages([...cmsPages, next]);
    setActivePageId(next.id);
    setNewPageTitleEn('');
    setNewPageTitleBn('');
    onNotify(lang === 'bn' ? 'নতুন কাস্টম পেজ তৈরি হয়েছে' : 'Custom page created');
  };

  const handleSaveSettingsSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await onSaveGeneralSettings(formSettings);
      onNotify(lang === 'bn' ? 'ওয়েবসাইট সেটিংস সেভ হয়েছে' : 'Website settings saved');
    } finally {
      setSavingSettings(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Sub-tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-gray-200 pb-3">
        <button
          type="button"
          onClick={() => setSubTab('pages')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold cursor-pointer ${
            subTab === 'pages'
              ? 'bg-[#111827] text-white'
              : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
          }`}
        >
          <FileText className="w-3.5 h-3.5 text-[#F97316]" />
          {lang === 'bn' ? 'CMS ও পলিসি পেজ' : 'CMS & Policy Pages'}
        </button>
        <button
          type="button"
          onClick={() => setSubTab('banners')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold cursor-pointer ${
            subTab === 'banners'
              ? 'bg-[#111827] text-white'
              : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
          }`}
        >
          <ImageIcon className="w-3.5 h-3.5 text-[#F97316]" />
          {lang === 'bn' ? 'হোমপেজ ব্যানার' : 'Homepage Banners'}
        </button>
        <button
          type="button"
          onClick={() => setSubTab('settings')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold cursor-pointer ${
            subTab === 'settings'
              ? 'bg-[#111827] text-white'
              : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
          }`}
        >
          <Settings className="w-3.5 h-3.5 text-[#F97316]" />
          {lang === 'bn' ? 'জেনারেল ওয়েবসাইট সেটিংস' : 'General Website Settings'}
        </button>
      </div>

      {/* 1. CMS Pages */}
      {subTab === 'pages' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-4 space-y-3">
            <div className="bg-white rounded-xl border border-gray-200 p-3 space-y-1.5">
              {cmsPages.map((page) => (
                <button
                  key={page.id}
                  type="button"
                  onClick={() => setActivePageId(page.id)}
                  className={`w-full text-left px-3 py-2 rounded-lg text-xs font-bold flex items-center justify-between cursor-pointer ${
                    selectedPage?.id === page.id
                      ? 'bg-[#111827] text-white'
                      : 'text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  <span className="truncate">{lang === 'bn' ? page.titleBn : page.titleEn}</span>
                  <span className="text-[10px] uppercase opacity-75">
                    {page.published ? 'LIVE' : 'OFF'}
                  </span>
                </button>
              ))}
            </div>

            <form
              onSubmit={handleCreateCustomPage}
              className="bg-white rounded-xl border border-gray-200 p-3.5 space-y-2"
            >
              <p className="text-[11px] font-extrabold uppercase text-gray-500">
                {lang === 'bn' ? 'নতুন কাস্টম পেজ' : 'Create Custom Page'}
              </p>
              <input
                type="text"
                value={newPageTitleEn}
                onChange={(e) => setNewPageTitleEn(e.target.value)}
                placeholder="Page Title (EN)"
                required
                className="w-full px-3 py-1.5 rounded-lg border border-gray-300 text-xs"
              />
              <input
                type="text"
                value={newPageTitleBn}
                onChange={(e) => setNewPageTitleBn(e.target.value)}
                placeholder="পেজ টাইটেল (বাংলা)"
                className="w-full px-3 py-1.5 rounded-lg border border-gray-300 text-xs"
              />
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#F97316] text-white text-xs font-bold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                {lang === 'bn' ? 'পেজ যোগ করুন' : 'Add Custom Page'}
              </button>
            </form>
          </div>

          {selectedPage && (
            <div className="lg:col-span-8 bg-white rounded-xl border border-gray-200 p-5 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-gray-100">
                <div>
                  <h2 className="text-sm font-extrabold text-[#111827]">{selectedPage.titleEn}</h2>
                  <p className="text-[11px] font-mono text-gray-500">/{selectedPage.slug}</p>
                </div>
                <div className="flex items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 text-xs font-bold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectedPage.published}
                      onChange={(e) => updateSelectedPage({ published: e.target.checked })}
                      className="w-4 h-4 accent-[#F97316]"
                    />
                    {lang === 'bn' ? 'পাবলিশড' : 'Published'}
                  </label>
                  {!selectedPage.isSystemPage && (
                    <button
                      type="button"
                      onClick={() => {
                        const rest = cmsPages.filter((p) => p.id !== selectedPage.id);
                        onSaveCmsPages(rest);
                        setActivePageId(rest[0]?.id || '');
                      }}
                      className="p-1.5 rounded text-red-600 hover:bg-red-50 cursor-pointer"
                      aria-label="Delete custom page"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-gray-600 mb-1">Title (EN)</label>
                  <input
                    type="text"
                    value={selectedPage.titleEn}
                    onChange={(e) => updateSelectedPage({ titleEn: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-gray-300 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-gray-600 mb-1">টাইটেল (বাংলা)</label>
                  <input
                    type="text"
                    value={selectedPage.titleBn}
                    onChange={(e) => updateSelectedPage({ titleBn: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-gray-300 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-600 mb-1">
                  Page Content (English)
                </label>
                <textarea
                  rows={5}
                  value={selectedPage.contentEn}
                  onChange={(e) => updateSelectedPage({ contentEn: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 text-xs leading-relaxed"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-600 mb-1">
                  পেজ কন্টেন্ট (বাংলা)
                </label>
                <textarea
                  rows={5}
                  value={selectedPage.contentBn}
                  onChange={(e) => updateSelectedPage({ contentBn: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 text-xs leading-relaxed"
                />
              </div>

              <button
                type="button"
                onClick={() =>
                  onNotify(lang === 'bn' ? 'পেজ পরিবর্তন সেভ হয়েছে' : 'Page changes saved')
                }
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#111827] text-white text-xs font-bold cursor-pointer"
              >
                <Save className="w-3.5 h-3.5 text-[#F97316]" />
                {lang === 'bn' ? 'সেভ নিশ্চিত করুন' : 'Confirm Save'}
              </button>
            </div>
          )}
        </div>
      )}

      {/* 2. Hero Banners */}
      {subTab === 'banners' && (
        <AdminBannersSection
          lang={lang}
          banners={banners}
          categories={categories}
          onCreateBanner={onCreateBanner}
          onUpdateBanner={onUpdateBanner}
          onDeleteBanner={onDeleteBanner}
          onReorderBanners={onReorderBanners}
        />
      )}

      {/* 3. General Website Settings */}
      {subTab === 'settings' && (
        <form onSubmit={handleSaveSettingsSubmit} className="bg-white rounded-xl border border-gray-200 p-5 space-y-4">
          <h2 className="text-sm font-extrabold text-[#111827]">
            {lang === 'bn' ? 'জেনারেল ওয়েবসাইট ও ব্র্যান্ড সেটিংস' : 'General Website & Storefront Settings'}
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Store Name (EN)</label>
              <input
                type="text"
                value={formSettings.storeNameEn || ''}
                onChange={(e) => setFormSettings({ ...formSettings, storeNameEn: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-gray-300 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">দোকানের নাম (বাংলা)</label>
              <input
                type="text"
                value={formSettings.storeNameBn || ''}
                onChange={(e) => setFormSettings({ ...formSettings, storeNameBn: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-gray-300 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Logo URL</label>
              <input
                type="url"
                value={formSettings.logoUrl || ''}
                onChange={(e) => setFormSettings({ ...formSettings, logoUrl: e.target.value })}
                placeholder="/logo.png"
                className="w-full px-3 py-2 rounded-lg border border-gray-300 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Favicon URL</label>
              <input
                type="url"
                value={formSettings.faviconUrl || ''}
                onChange={(e) => setFormSettings({ ...formSettings, faviconUrl: e.target.value })}
                placeholder="/logo.png"
                className="w-full px-3 py-2 rounded-lg border border-gray-300 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">WhatsApp / Hotline Phone</label>
              <input
                type="text"
                value={formSettings.whatsappNumber}
                onChange={(e) => setFormSettings({ ...formSettings, whatsappNumber: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-gray-300 text-xs font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Store Support Email</label>
              <input
                type="email"
                value={formSettings.storeEmail || ''}
                onChange={(e) => setFormSettings({ ...formSettings, storeEmail: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-gray-300 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Store Address (EN)</label>
              <input
                type="text"
                value={formSettings.storeAddressEn || ''}
                onChange={(e) => setFormSettings({ ...formSettings, storeAddressEn: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-gray-300 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">দোকানের ঠিকানা (বাংলা)</label>
              <input
                type="text"
                value={formSettings.storeAddressBn || ''}
                onChange={(e) => setFormSettings({ ...formSettings, storeAddressBn: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-gray-300 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Header Announcement (EN)</label>
              <input
                type="text"
                value={formSettings.announcementEn}
                onChange={(e) => setFormSettings({ ...formSettings, announcementEn: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-gray-300 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">হেডার এনাউন্সমেন্ট (বাংলা)</label>
              <input
                type="text"
                value={formSettings.announcementBn}
                onChange={(e) => setFormSettings({ ...formSettings, announcementBn: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-gray-300 text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-gray-700 mb-1">Currency</label>
              <input
                type="text"
                value={formSettings.currencySymbol || '৳'}
                onChange={(e) => setFormSettings({ ...formSettings, currencySymbol: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-gray-300 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-gray-700 mb-1">Brahmanbaria Fee</label>
              <input
                type="number"
                value={formSettings.brahmanbariaDeliveryFee}
                onChange={(e) =>
                  setFormSettings({
                    ...formSettings,
                    brahmanbariaDeliveryFee: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="w-full px-3 py-2 rounded-lg border border-gray-300 text-xs tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-gray-700 mb-1">Outside Fee</label>
              <input
                type="number"
                value={formSettings.outsideDeliveryFee}
                onChange={(e) =>
                  setFormSettings({
                    ...formSettings,
                    outsideDeliveryFee: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="w-full px-3 py-2 rounded-lg border border-gray-300 text-xs tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-gray-700 mb-1">Tax Rate (%)</label>
              <input
                type="number"
                min={0}
                max={30}
                step="0.5"
                value={formSettings.taxRatePercent ?? 0}
                onChange={(e) =>
                  setFormSettings({
                    ...formSettings,
                    taxRatePercent: Math.max(0, Math.min(30, Number(e.target.value) || 0)),
                  })
                }
                className="w-full px-3 py-2 rounded-lg border border-gray-300 text-xs tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-gray-700 mb-1">Low Stock Alert</label>
              <input
                type="number"
                min={1}
                value={formSettings.lowStockThreshold}
                onChange={(e) =>
                  setFormSettings({
                    ...formSettings,
                    lowStockThreshold: Math.max(1, Number(e.target.value) || 10),
                  })
                }
                className="w-full px-3 py-2 rounded-lg border border-gray-300 text-xs tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <input
              type="url"
              value={formSettings.facebookUrl || ''}
              onChange={(e) => setFormSettings({ ...formSettings, facebookUrl: e.target.value })}
              placeholder="Facebook Page URL"
              className="px-3 py-2 rounded-lg border border-gray-300 text-xs"
            />
            <input
              type="url"
              value={formSettings.messengerUrl || ''}
              onChange={(e) => setFormSettings({ ...formSettings, messengerUrl: e.target.value })}
              placeholder="Messenger URL"
              className="px-3 py-2 rounded-lg border border-gray-300 text-xs"
            />
            <input
              type="url"
              value={formSettings.instagramUrl || ''}
              onChange={(e) => setFormSettings({ ...formSettings, instagramUrl: e.target.value })}
              placeholder="Instagram URL"
              className="px-3 py-2 rounded-lg border border-gray-300 text-xs"
            />
            <input
              type="url"
              value={formSettings.tiktokUrl || ''}
              onChange={(e) => setFormSettings({ ...formSettings, tiktokUrl: e.target.value })}
              placeholder="TikTok URL"
              className="px-3 py-2 rounded-lg border border-gray-300 text-xs"
            />
          </div>

          <button
            type="submit"
            disabled={savingSettings}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-extrabold cursor-pointer disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            {savingSettings
              ? lang === 'bn'
                ? 'সেভ হচ্ছে...'
                : 'Saving...'
              : lang === 'bn'
                ? 'সব সেটিংস সেভ করুন'
                : 'Save All Settings'}
          </button>
        </form>
      )}
    </div>
  );
}
