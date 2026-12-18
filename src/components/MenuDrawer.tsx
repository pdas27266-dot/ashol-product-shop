import { ChevronRight, Globe, MessageCircle, ShieldCheck, Truck, UserCog, X } from 'lucide-react';
import type { CategoryId, Language, PanelRole, StoreCategory } from '../types/store';
import type { StoreTranslations } from '../data/translations';
import {
  BRAND_LOGO_URL,
  WHATSAPP_DISPLAY_NUMBER,
  buildWhatsAppDirectUrl,
} from '../utils/commerce';

interface MenuDrawerProps {
  open: boolean;
  lang: Language;
  t: StoreTranslations;
  categories: StoreCategory[];
  selectedCategory: CategoryId;
  panelRole: PanelRole | null;
  onClose: () => void;
  onSelectCategory: (category: CategoryId) => void;
  onToggleLanguage: (next: Language) => void;
  onOpenTracking: () => void;
  onOpenAdmin: () => void;
}

export function MenuDrawer({
  open,
  lang,
  t,
  categories,
  selectedCategory,
  panelRole,
  onClose,
  onSelectCategory,
  onToggleLanguage,
  onOpenTracking,
  onOpenAdmin,
}: MenuDrawerProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#111827]/60"
      role="dialog"
      aria-modal="true"
      aria-labelledby="menu-drawer-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-xs sm:max-w-sm bg-white h-full flex flex-col shadow-2xl">
        {/* Drawer Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <div className="flex items-center gap-2.5">
            <img
              src={BRAND_LOGO_URL}
              alt="Ashol Product Shop logo"
              referrerPolicy="no-referrer"
              className="w-9 h-9 rounded-full object-contain border border-slate-200 bg-white"
            />
            <span id="menu-drawer-title" className="text-base font-extrabold text-[#111827]">
              {t.menuTitle}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="w-9 h-9 rounded-full flex items-center justify-center text-slate-500 hover:bg-slate-100 hover:text-[#111827] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {/* Language Switch */}
          <div className="p-3.5 rounded-2xl bg-[#F8FAFC] border border-slate-200/80 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold text-[#111827]">
              <Globe className="w-4 h-4 text-[#F97316]" />
              <span>{t.menuLanguageLabel}</span>
            </div>
            <div className="inline-flex items-center rounded-full bg-white border border-slate-200 p-0.5">
              <button
                type="button"
                onClick={() => onToggleLanguage('en')}
                className={`px-2.5 py-1 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                  lang === 'en' ? 'bg-[#F97316] text-white' : 'text-slate-600'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => onToggleLanguage('bn')}
                className={`px-2.5 py-1 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                  lang === 'bn' ? 'bg-[#F97316] text-white' : 'text-slate-600'
                }`}
              >
                বাংলা
              </button>
            </div>
          </div>

          {/* Categories */}
          <div>
            <h3 className="text-xs font-bold text-slate-500 mb-2.5 px-1">
              {t.menuShopByCategory}
            </h3>
            <div className="space-y-1">
              <button
                type="button"
                onClick={() => {
                  onSelectCategory('all');
                  onClose();
                }}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                  selectedCategory === 'all'
                    ? 'bg-orange-50 text-[#EA580C]'
                    : 'text-[#111827] hover:bg-slate-50'
                }`}
              >
                <span>{t.categories.all}</span>
                <ChevronRight className="w-4 h-4 opacity-60" />
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    onSelectCategory(cat.id);
                    onClose();
                  }}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                    selectedCategory === cat.id
                      ? 'bg-orange-50 text-[#EA580C]'
                      : 'text-[#111827] hover:bg-slate-50'
                  }`}
                >
                  <span>{cat.name[lang] || cat.name.en}</span>
                  <ChevronRight className="w-4 h-4 opacity-60" />
                </button>
              ))}
            </div>
          </div>

          {/* Order Tracking, WhatsApp & Role-Protected Panel Access */}
          <div className="pt-4 border-t border-slate-200 space-y-2.5">
            {panelRole && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAdmin();
                }}
                data-testid="menu-admin-btn"
                className="w-full flex items-center justify-between px-4 py-3 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-sm font-extrabold transition-colors cursor-pointer"
              >
                <span className="inline-flex items-center gap-2">
                  {panelRole === 'moderator' ? (
                    <UserCog className="w-4 h-4" />
                  ) : (
                    <ShieldCheck className="w-4 h-4" />
                  )}
                  {panelRole === 'moderator'
                    ? lang === 'bn'
                      ? 'মডারেটর প্যানেল'
                      : 'Moderator Panel'
                    : t.adminDashboardBtn}
                </span>
                <ChevronRight className="w-4 h-4" />
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenTracking();
              }}
              className="w-full flex items-center justify-between px-4 py-3 rounded-xl bg-[#111827] hover:bg-slate-800 text-white text-sm font-bold transition-colors cursor-pointer"
            >
              <span className="inline-flex items-center gap-2">
                <Truck className="w-4 h-4 text-[#F97316]" />
                {t.trackOrder}
              </span>
              <ChevronRight className="w-4 h-4" />
            </button>

            <a
              href={buildWhatsAppDirectUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full flex items-center justify-between px-4 py-3 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-sm font-bold transition-colors"
            >
              <span className="inline-flex items-center gap-2">
                <MessageCircle className="w-4 h-4" />
                <span>WhatsApp: {WHATSAPP_DISPLAY_NUMBER}</span>
              </span>
              <ChevronRight className="w-4 h-4" />
            </a>
          </div>
        </div>

        <div className="px-5 py-3.5 bg-[#F8FAFC] border-t border-slate-200 text-xs text-slate-600">
          {t.menuDeliveryRates}
        </div>
      </div>
    </div>
  );
}
