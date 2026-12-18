import { Heart, ShoppingBag, Trash2, X } from 'lucide-react';
import type { Language, Product } from '../types/store';
import type { StoreTranslations } from '../data/translations';
import { formatBdt } from '../utils/commerce';
import { ProductArtwork } from './ProductArtwork';

interface WishlistDrawerProps {
  open: boolean;
  lang: Language;
  t: StoreTranslations;
  products: Product[];
  onClose: () => void;
  onRemove: (productId: string) => void;
  onAddToCart: (product: Product) => void;
  onSelectProduct: (product: Product) => void;
}

export function WishlistDrawer({
  open,
  lang,
  t,
  products,
  onClose,
  onRemove,
  onAddToCart,
  onSelectProduct,
}: WishlistDrawerProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#111827]/60"
      role="dialog"
      aria-modal="true"
      aria-labelledby="wishlist-drawer-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md bg-white h-full flex flex-col shadow-2xl">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-orange-50 text-[#F97316] flex items-center justify-center">
              <Heart className="w-5 h-5" />
            </div>
            <h2 id="wishlist-drawer-title" className="text-base sm:text-lg font-extrabold text-[#111827]">
              {t.wishlist}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close wishlist"
            className="w-9 h-9 rounded-full flex items-center justify-center text-slate-500 hover:bg-slate-100 hover:text-[#111827] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {products.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
            <div className="w-16 h-16 rounded-full bg-[#F8FAFC] border border-slate-200 flex items-center justify-center text-slate-400 mb-4">
              <Heart className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-bold text-[#111827]">{t.wishlistEmptyTitle}</h3>
            <p className="text-sm text-slate-500 mt-1.5 max-w-xs leading-relaxed">
              {t.wishlistEmptySubtitle}
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-6 px-6 py-2.5 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-sm font-bold cursor-pointer"
            >
              {t.continueShopping}
            </button>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {products.map((product) => (
              <div
                key={product.id}
                className="flex gap-3 p-3 rounded-2xl bg-[#F8FAFC] border border-slate-200/80"
              >
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onSelectProduct(product);
                  }}
                  className="w-20 h-16 rounded-xl overflow-hidden bg-white border border-slate-200/70 shrink-0 cursor-pointer"
                >
                  <ProductArtwork product={product} lang={lang} />
                </button>
                <div className="flex-1 min-w-0">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onSelectProduct(product);
                    }}
                    className="text-left block w-full cursor-pointer"
                  >
                    <h3 className="text-sm font-bold text-[#111827] truncate hover:text-[#EA580C]">
                      {product.name[lang]}
                    </h3>
                  </button>
                  <p className="text-[11px] text-slate-500 truncate">{product.packInfo[lang]}</p>
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <span className="text-sm font-extrabold text-[#F97316] tabular-nums">
                      {formatBdt(product.price, lang)}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onAddToCart(product)}
                        className="px-2.5 py-1.5 rounded-lg bg-[#F97316] hover:bg-[#EA580C] text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <ShoppingBag className="w-3.5 h-3.5" />
                        <span>{t.moveToCart}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemove(product.id)}
                        aria-label={`${t.remove} ${product.name[lang]}`}
                        className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
