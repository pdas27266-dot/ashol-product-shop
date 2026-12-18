import { Grid2x2, Home, ShoppingBag, User } from 'lucide-react';
import type { ActiveTab, Language } from '../types/store';
import type { StoreTranslations } from '../data/translations';
import { toLocalizedDigits } from '../utils/commerce';

interface BottomNavProps {
  activeTab: ActiveTab;
  cartCount: number;
  lang: Language;
  t: StoreTranslations;
  onSelectTab: (tab: ActiveTab) => void;
  onOpenCart: () => void;
}

export function BottomNav({
  activeTab,
  cartCount,
  lang,
  t,
  onSelectTab,
  onOpenCart,
}: BottomNavProps) {
  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="fixed bottom-0 inset-x-0 z-40 md:hidden bg-white/95 backdrop-blur-md border-t border-slate-200 shadow-[0_-4px_16px_rgba(17,24,39,0.06)] pb-safe"
    >
      <div className="grid grid-cols-4 h-14 items-center">
        <button
          type="button"
          onClick={() => onSelectTab('home')}
          aria-current={activeTab === 'home' ? 'page' : undefined}
          className={`flex flex-col items-center justify-center h-full gap-0.5 transition-colors cursor-pointer ${
            activeTab === 'home' ? 'text-[#F97316]' : 'text-slate-500 hover:text-[#111827]'
          }`}
        >
          <Home className="w-5 h-5" strokeWidth={activeTab === 'home' ? 2.4 : 1.9} />
          <span className="text-[10px] font-bold tracking-tight whitespace-nowrap">
            {t.navHome}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('categories')}
          aria-current={activeTab === 'categories' ? 'page' : undefined}
          className={`flex flex-col items-center justify-center h-full gap-0.5 transition-colors cursor-pointer ${
            activeTab === 'categories' ? 'text-[#F97316]' : 'text-slate-500 hover:text-[#111827]'
          }`}
        >
          <Grid2x2 className="w-5 h-5" strokeWidth={activeTab === 'categories' ? 2.4 : 1.9} />
          <span className="text-[10px] font-bold tracking-tight whitespace-nowrap">
            {t.navCategories}
          </span>
        </button>

        <button
          type="button"
          onClick={onOpenCart}
          aria-current={activeTab === 'cart' ? 'page' : undefined}
          className={`relative flex flex-col items-center justify-center h-full gap-0.5 transition-colors cursor-pointer ${
            activeTab === 'cart' ? 'text-[#F97316]' : 'text-slate-500 hover:text-[#111827]'
          }`}
        >
          <div className="relative">
            <ShoppingBag className="w-5 h-5" strokeWidth={activeTab === 'cart' ? 2.4 : 1.9} />
            {cartCount > 0 && (
              <span
                data-testid="mobile-cart-badge"
                className="absolute -top-1.5 -right-2.5 min-w-[17px] h-[17px] px-1 rounded-full bg-[#F97316] text-white text-[10px] font-extrabold flex items-center justify-center tabular-nums"
              >
                {toLocalizedDigits(cartCount, lang)}
              </span>
            )}
          </div>
          <span className="text-[10px] font-bold tracking-tight whitespace-nowrap">
            {t.navCart}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('account')}
          aria-current={activeTab === 'account' ? 'page' : undefined}
          className={`flex flex-col items-center justify-center h-full gap-0.5 transition-colors cursor-pointer ${
            activeTab === 'account' ? 'text-[#F97316]' : 'text-slate-500 hover:text-[#111827]'
          }`}
        >
          <User className="w-5 h-5" strokeWidth={activeTab === 'account' ? 2.4 : 1.9} />
          <span className="text-[10px] font-bold tracking-tight whitespace-nowrap">
            {t.navAccount}
          </span>
        </button>
      </div>
    </nav>
  );
}
