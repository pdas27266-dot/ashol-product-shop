import React, { useState } from 'react';
import { Heart, Menu, Search, ShieldCheck, ShoppingBag, Truck, User, UserCog, X } from 'lucide-react';
import type { ActiveTab, Language, PanelRole } from '../types/store';
import type { StoreTranslations } from '../data/translations';
import { BRAND_LOGO_URL, formatBdt, toLocalizedDigits } from '../utils/commerce';
import type { SearchSuggestionItem } from '../utils/erpEngine';

interface HeaderProps {
  lang: Language;
  t: StoreTranslations;
  activeTab: ActiveTab;
  searchQuery: string;
  searchSuggestions?: SearchSuggestionItem[];
  storeLogoUrl?: string;
  wishlistCount: number;
  cartCount: number;
  panelRole: PanelRole | null;
  onSearchChange: (value: string) => void;
  onSearchSubmit: (e: React.FormEvent) => void;
  onSelectSuggestion?: (item: SearchSuggestionItem) => void;
  onSelectTab: (tab: ActiveTab) => void;
  onOpenAdmin: () => void;
  onOpenTracking: () => void;
  onOpenWishlist: () => void;
  onOpenCart: () => void;
  onOpenMenu: () => void;
  onBrandClick: () => void;
}

export function Header({
  lang,
  t,
  activeTab,
  searchQuery,
  searchSuggestions = [],
  storeLogoUrl,
  wishlistCount,
  cartCount,
  panelRole,
  onSearchChange,
  onSearchSubmit,
  onSelectSuggestion,
  onSelectTab,
  onOpenAdmin,
  onOpenTracking,
  onOpenWishlist,
  onOpenCart,
  onOpenMenu,
  onBrandClick,
}: HeaderProps) {
  const [searchFocused, setSearchFocused] = useState(false);

  const panelBtnLabel =
    panelRole === 'moderator'
      ? lang === 'bn'
        ? 'মডারেটর প্যানেল'
        : 'Moderator Panel'
      : t.adminDashboardBtn;
  const PanelIcon = panelRole === 'moderator' ? UserCog : ShieldCheck;
  const showSuggestions = searchFocused && searchQuery.trim().length >= 2 && searchSuggestions.length > 0;

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-[0_1px_2px_rgba(17,24,39,0.04)] print:hidden">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 pt-2 pb-2.5 sm:py-3">
        {/* Top Brand + Controls Row */}
        <div className="flex items-center justify-between gap-3">
          {/* Left: Official Circular Brand Logo + Two-Tone Title */}
          <button
            type="button"
            onClick={onBrandClick}
            className="flex items-center gap-2.5 text-left group cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F97316] rounded-xl"
            aria-label={t.brandFull}
          >
            <img
              src={storeLogoUrl || BRAND_LOGO_URL}
              alt="Ashol Product Shop circular brand logo"
              referrerPolicy="no-referrer"
              className="w-10 h-10 sm:w-11 sm:h-11 rounded-full object-contain bg-white border border-slate-200/80 shadow-xs shrink-0"
            />
            <span className="text-[17px] sm:text-xl font-extrabold tracking-tight leading-none whitespace-nowrap">
              <span className="text-[#111827]">{t.brandFirst}</span>{' '}
              <span className="text-[#F97316]">{t.brandSecond}</span>
            </span>
          </button>

          {/* Desktop Center Nav Links */}
          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-7 text-sm font-semibold text-slate-600"
          >
            <button
              type="button"
              onClick={() => onSelectTab('home')}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                activeTab === 'home'
                  ? 'border-[#F97316] text-[#111827]'
                  : 'border-transparent hover:text-[#111827]'
              }`}
            >
              {t.navHome}
            </button>
            <button
              type="button"
              onClick={() => onSelectTab('categories')}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                activeTab === 'categories'
                  ? 'border-[#F97316] text-[#111827]'
                  : 'border-transparent hover:text-[#111827]'
              }`}
            >
              {t.navCategories}
            </button>
            <button
              type="button"
              onClick={onOpenTracking}
              className="whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent hover:text-[#111827] transition-colors cursor-pointer"
            >
              {t.trackOrder}
            </button>
            <button
              type="button"
              onClick={() => onSelectTab('account')}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                activeTab === 'account'
                  ? 'border-[#F97316] text-[#111827]'
                  : 'border-transparent hover:text-[#111827]'
              }`}
            >
              {t.navAccount}
            </button>
            {panelRole && (
              <button
                type="button"
                onClick={onOpenAdmin}
                data-testid="header-admin-nav-btn"
                className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 px-3 py-1 rounded-full text-xs font-extrabold transition-colors cursor-pointer ${
                  activeTab === 'admin'
                    ? 'bg-[#F97316] text-white'
                    : 'bg-[#111827] text-white hover:bg-[#F97316]'
                }`}
              >
                <PanelIcon className="w-3.5 h-3.5" />
                <span>{panelBtnLabel}</span>
              </button>
            )}
          </nav>

          {/* Right Action Icons */}
          <div className="flex items-center gap-0.5 sm:gap-1.5 shrink-0">
            {panelRole && (
              <button
                type="button"
                onClick={onOpenAdmin}
                aria-label={panelBtnLabel}
                title={panelBtnLabel}
                data-testid="header-admin-icon-btn"
                className={`lg:hidden w-10 h-10 flex items-center justify-center rounded-full transition-colors cursor-pointer ${
                  activeTab === 'admin'
                    ? 'bg-[#F97316] text-white'
                    : 'bg-[#111827] text-white hover:bg-[#F97316]'
                }`}
              >
                <PanelIcon className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onOpenTracking}
              aria-label={t.trackOrder}
              title={t.trackOrder}
              className="w-10 h-10 flex items-center justify-center rounded-full text-[#111827] hover:bg-slate-100 hover:text-[#F97316] transition-colors cursor-pointer"
            >
              <Truck className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={onOpenWishlist}
              aria-label={`${t.wishlist} (${wishlistCount})`}
              title={t.wishlist}
              className="relative w-10 h-10 flex items-center justify-center rounded-full text-[#111827] hover:bg-slate-100 hover:text-[#F97316] transition-colors cursor-pointer"
            >
              <Heart className="w-5 h-5" />
              {wishlistCount > 0 && (
                <span className="absolute top-1 right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#F97316] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {toLocalizedDigits(wishlistCount, lang)}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={onOpenCart}
              aria-label={`${t.navCart} (${cartCount})`}
              title={t.navCart}
              className="hidden md:flex relative w-10 h-10 items-center justify-center rounded-full text-[#111827] hover:bg-slate-100 hover:text-[#F97316] transition-colors cursor-pointer"
            >
              <ShoppingBag className="w-5 h-5" />
              {cartCount > 0 && (
                <span className="absolute top-1 right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#F97316] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {toLocalizedDigits(cartCount, lang)}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => onSelectTab('account')}
              aria-label={t.navAccount}
              title={t.navAccount}
              className="hidden md:flex lg:hidden w-10 h-10 items-center justify-center rounded-full text-[#111827] hover:bg-slate-100 hover:text-[#F97316] transition-colors cursor-pointer"
            >
              <User className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={onOpenMenu}
              aria-label={t.openMenu}
              title={t.openMenu}
              className="w-10 h-10 flex items-center justify-center rounded-full text-[#111827] hover:bg-slate-100 hover:text-[#F97316] transition-colors cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Full-Width Rounded Pill Smart Search Bar with Typo-Tolerant Suggestions */}
        <div className="relative mt-2 sm:mt-2.5">
          <form
            onSubmit={(e) => {
              setSearchFocused(false);
              onSearchSubmit(e);
            }}
            role="search"
            className="flex items-center w-full rounded-full border border-orange-300 bg-[#F8FAFC] focus-within:bg-white focus-within:border-[#F97316] focus-within:ring-2 focus-within:ring-orange-100 transition-all p-1 pl-3.5"
          >
            <Search className="w-4 h-4 text-slate-400 shrink-0 mr-2" aria-hidden="true" />
            <label htmlFor="store-search-input" className="sr-only">
              {t.searchPlaceholder}
            </label>
            <input
              id="store-search-input"
              type="search"
              autoComplete="off"
              value={searchQuery}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => window.setTimeout(() => setSearchFocused(false), 160)}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="w-full bg-transparent text-xs sm:text-sm text-[#111827] placeholder:text-slate-400 focus:outline-none min-w-0 py-1.5"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label={t.clearSearch}
                className="w-7 h-7 mr-1 flex items-center justify-center rounded-full text-slate-400 hover:text-[#111827] hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              type="submit"
              className="px-4 sm:px-5 py-1.5 sm:py-2 rounded-full bg-[#F97316] hover:bg-[#EA580C] active:scale-[0.98] text-white text-xs sm:text-sm font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.searchButton}
            </button>
          </form>

          {showSuggestions && (
            <div
              role="listbox"
              aria-label={lang === 'bn' ? 'সার্চ সাজেশন' : 'Search suggestions'}
              className="absolute left-0 right-0 top-full mt-1.5 bg-white border border-slate-200 rounded-2xl shadow-lg overflow-hidden z-40 divide-y divide-slate-100"
            >
              {searchSuggestions.map((item) => (
                <button
                  key={`${item.productId || item.query}`}
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    setSearchFocused(false);
                    if (onSelectSuggestion) {
                      onSelectSuggestion(item);
                    } else {
                      onSearchChange(item.query);
                    }
                  }}
                  className="w-full px-4 py-2.5 flex items-center justify-between gap-3 text-left hover:bg-orange-50/70 transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#111827] truncate">
                    <Search className="w-3.5 h-3.5 text-[#F97316] shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {typeof item.price === 'number' && (
                    <span className="text-xs font-extrabold text-[#F97316] tabular-nums shrink-0">
                      {formatBdt(item.price, lang)}
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
