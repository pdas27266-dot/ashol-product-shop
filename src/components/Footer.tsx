import { Mail, MapPin, MessageCircle, ShieldCheck, Truck } from 'lucide-react';
import type {
  CategoryId,
  CmsPageRecord,
  Language,
  PublicStoreSettings,
  StoreCategory,
} from '../types/store';
import type { StoreTranslations } from '../data/translations';
import {
  BRAND_LOGO_URL,
  WHATSAPP_DISPLAY_NUMBER,
  buildWhatsAppDirectUrl,
} from '../utils/commerce';

interface FooterProps {
  lang: Language;
  t: StoreTranslations;
  categories: StoreCategory[];
  cmsPages?: CmsPageRecord[];
  storeSettings?: PublicStoreSettings;
  onSelectCategory: (cat: CategoryId) => void;
  onOpenTracking: () => void;
  onOpenCmsPage?: (page: CmsPageRecord) => void;
}

export function Footer({
  lang,
  t,
  categories,
  cmsPages = [],
  storeSettings,
  onSelectCategory,
  onOpenTracking,
  onOpenCmsPage,
}: FooterProps) {
  const publishedPages = cmsPages.filter((p) => p.published);
  const storeAddress =
    lang === 'bn'
      ? storeSettings?.storeAddressBn || t.footerLocation
      : storeSettings?.storeAddressEn || t.footerLocation;
  const whatsappDisplay = storeSettings?.whatsappNumber || WHATSAPP_DISPLAY_NUMBER;

  return (
    <footer className="mt-10 sm:mt-14 bg-[#F8FAFC] border-t border-slate-200 pb-24 md:pb-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
          {/* Brand Column with Attached Circular Logo */}
          <div className="md:col-span-4 space-y-3">
            <div className="flex items-center gap-3">
              <img
                src={storeSettings?.logoUrl || BRAND_LOGO_URL}
                alt="Ashol Product Shop official circular logo"
                referrerPolicy="no-referrer"
                className="w-14 h-14 rounded-full object-contain bg-white border border-slate-200 shadow-xs shrink-0"
              />
              <div>
                <p className="text-lg font-extrabold tracking-tight leading-tight">
                  <span className="text-[#111827]">{t.brandFirst}</span>{' '}
                  <span className="text-[#F97316]">{t.brandSecond}</span>
                </p>
                <p className="text-xs font-semibold text-emerald-700 flex items-center gap-1 mt-0.5">
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                  <span>{t.footerCodBadge}</span>
                </p>
              </div>
            </div>

            <div className="space-y-1.5 text-sm text-slate-600 pt-1">
              <p className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#F97316] shrink-0" />
                <span className="font-medium text-[#111827]">{storeAddress}</span>
              </p>
              {storeSettings?.storeEmail && (
                <p className="flex items-center gap-2 text-xs">
                  <Mail className="w-4 h-4 text-[#F97316] shrink-0" />
                  <span>{storeSettings.storeEmail}</span>
                </p>
              )}
              <p className="flex items-center gap-2">
                <Truck className="w-4 h-4 text-[#F97316] shrink-0" />
                <span className="text-xs sm:text-sm">{t.menuDeliveryRates}</span>
              </p>
            </div>
          </div>

          {/* Quick Shop Links */}
          <div className="md:col-span-3 space-y-2.5">
            <h2 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              {t.menuShopByCategory}
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-1 gap-y-2 gap-x-4 text-sm font-medium text-slate-700">
              {categories.slice(0, 6).map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => onSelectCategory(cat.id)}
                  className="text-left hover:text-[#F97316] transition-colors cursor-pointer truncate"
                >
                  {cat.name[lang] || cat.name.en}
                </button>
              ))}
            </div>
          </div>

          {/* Store Policies & CMS Pages */}
          <div className="md:col-span-2 space-y-2.5">
            <h2 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              {lang === 'bn' ? 'তথ্য ও পলিসি' : 'Policies & Info'}
            </h2>
            <div className="flex flex-col gap-2 text-sm font-medium text-slate-700">
              {publishedPages.map((page) => (
                <button
                  key={page.id}
                  type="button"
                  onClick={() => onOpenCmsPage?.(page)}
                  className="text-left hover:text-[#F97316] transition-colors cursor-pointer truncate"
                >
                  {lang === 'bn' ? page.titleBn : page.titleEn}
                </button>
              ))}
            </div>
          </div>

          {/* Clickable WhatsApp & Social Support */}
          <div className="md:col-span-3 space-y-3">
            <h2 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              {t.footerSupportLabel}
            </h2>
            <a
              href={buildWhatsAppDirectUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-[#111827] hover:bg-slate-800 text-white text-sm font-bold transition-colors w-full sm:w-auto justify-center md:justify-start"
            >
              <MessageCircle className="w-5 h-5 text-[#25D366] shrink-0" />
              <span className="font-mono-tabular">{whatsappDisplay}</span>
            </a>

            <div className="flex flex-wrap gap-3 text-xs font-semibold text-slate-600 pt-1">
              {storeSettings?.facebookUrl && (
                <a
                  href={storeSettings.facebookUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#F97316] transition-colors"
                >
                  Facebook
                </a>
              )}
              {storeSettings?.messengerUrl && (
                <a
                  href={storeSettings.messengerUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#F97316] transition-colors"
                >
                  Messenger
                </a>
              )}
              {storeSettings?.instagramUrl && (
                <a
                  href={storeSettings.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#F97316] transition-colors"
                >
                  Instagram
                </a>
              )}
              {storeSettings?.tiktokUrl && (
                <a
                  href={storeSettings.tiktokUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#F97316] transition-colors"
                >
                  TikTok
                </a>
              )}
            </div>

            <div>
              <button
                type="button"
                onClick={onOpenTracking}
                className="text-xs font-bold text-[#F97316] hover:text-[#EA580C] hover:underline cursor-pointer"
              >
                {t.trackOrder} →
              </button>
            </div>
          </div>
        </div>

        <div className="mt-8 pt-5 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <p>
            © {new Date().getFullYear()} {t.brandFull}. {t.footerRights}
          </p>
          <p>{storeAddress}</p>
        </div>
      </div>
    </footer>
  );
}
