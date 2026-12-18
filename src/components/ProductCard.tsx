import { CheckCircle2, Heart } from 'lucide-react';
import type { Language, Product } from '../types/store';
import type { StoreTranslations } from '../data/translations';
import { formatBdt, getDiscountPercent, toLocalizedDigits } from '../utils/commerce';
import { ProductArtwork } from './ProductArtwork';

interface ProductCardProps {
  product: Product;
  lang: Language;
  t: StoreTranslations;
  isWishlisted: boolean;
  onOpenDetail: (product: Product) => void;
  onToggleWishlist: (productId: string) => void;
  onAddToCart: (product: Product) => void;
  onOrderNow: (product: Product) => void;
}

export function ProductCard({
  product,
  lang,
  t,
  isWishlisted,
  onOpenDetail,
  onToggleWishlist,
  onAddToCart,
  onOrderNow,
}: ProductCardProps) {
  const discount = getDiscountPercent(product.price, product.originalPrice);
  const stockPercent = Math.min(100, Math.max(12, Math.round((product.stock / product.maxStock) * 100)));

  return (
    <article className="group bg-white border border-slate-200/90 rounded-2xl overflow-hidden flex flex-col transition-all duration-200 hover:border-orange-200 hover:shadow-[0_8px_24px_rgba(17,24,39,0.06)]">
      {/* Product Image Area */}
      <div className="relative aspect-[4/3] bg-[#F8FAFC] overflow-hidden">
        <button
          type="button"
          onClick={() => onOpenDetail(product)}
          aria-label={`View details for ${product.name[lang]}`}
          className="block w-full h-full cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#F97316]"
        >
          <ProductArtwork
            product={product}
            lang={lang}
            className="transition-transform duration-300 group-hover:scale-[1.03]"
          />
        </button>

        {/* Top-Left Orange Discount Badge */}
        {discount > 0 && (
          <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-[#F97316] text-white text-[11px] font-bold tracking-tight tabular-nums shadow-xs pointer-events-none">
            -{toLocalizedDigits(discount, lang)}%
          </span>
        )}

        {/* Top-Right Wishlist Button */}
        <button
          type="button"
          onClick={() => onToggleWishlist(product.id)}
          aria-label={
            isWishlisted
              ? `Remove ${product.name[lang]} from wishlist`
              : `Add ${product.name[lang]} to wishlist`
          }
          aria-pressed={isWishlisted}
          className={`absolute top-2 right-2 w-8 h-8 rounded-full flex items-center justify-center transition-colors shadow-xs cursor-pointer ${
            isWishlisted
              ? 'bg-[#F97316] text-white'
              : 'bg-white/90 text-slate-600 hover:text-[#F97316]'
          }`}
        >
          <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-current' : ''}`} />
        </button>
      </div>

      {/* Card Body */}
      <div className="p-2.5 sm:p-3.5 flex flex-col flex-1">
        {/* Authentic quiet inline tag (zero-pill discipline) */}
        <div className="flex items-center gap-1 text-[11px] font-semibold text-emerald-700 mb-1">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{product.authenticLabel[lang]}</span>
        </div>

        {/* Title */}
        <button
          type="button"
          onClick={() => onOpenDetail(product)}
          className="text-left cursor-pointer focus-visible:outline-none focus-visible:underline"
        >
          <h3 className="text-[13px] sm:text-[15px] font-bold text-[#111827] leading-snug line-clamp-2 min-h-[2.4em] group-hover:text-[#EA580C] transition-colors">
            {product.name[lang]}
          </h3>
        </button>

        {/* Pack / Size Info */}
        <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5 truncate">
          {product.packInfo[lang]}
        </p>

        {/* Price Row */}
        <div className="mt-2 flex items-baseline gap-1.5 flex-wrap">
          <span className="text-base sm:text-lg font-extrabold text-[#F97316] tabular-nums">
            {formatBdt(product.price, lang)}
          </span>
          {product.originalPrice > product.price && (
            <span className="text-[11px] sm:text-xs text-slate-400 line-through tabular-nums">
              {formatBdt(product.originalPrice, lang)}
            </span>
          )}
        </div>

        {/* Stock Indicator Bar */}
        <div className="mt-2">
          <div className="flex items-center justify-between text-[11px] font-medium text-slate-600 mb-1">
            <span className="tabular-nums">
              🔥 {toLocalizedDigits(product.stock, lang)} {t.inStockSuffix}
            </span>
          </div>
          <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#F97316] to-[#EA580C]"
              style={{ width: `${stockPercent}%` }}
            />
          </div>
        </div>

        {/* Side-by-Side Action Buttons */}
        <div className="mt-3 pt-1 grid grid-cols-2 gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => onAddToCart(product)}
            aria-label={`${t.addToCart}: ${product.name[lang]}`}
            className="min-h-[38px] px-1.5 sm:px-2.5 py-2 rounded-lg border border-[#111827] bg-white hover:bg-[#111827] text-[#111827] hover:text-white text-[11px] sm:text-xs font-bold transition-colors whitespace-nowrap truncate cursor-pointer"
          >
            {t.addToCart}
          </button>
          <button
            type="button"
            onClick={() => onOrderNow(product)}
            aria-label={`${t.orderNow}: ${product.name[lang]}`}
            className="min-h-[38px] px-1.5 sm:px-2.5 py-2 rounded-lg bg-[#F97316] hover:bg-[#EA580C] active:scale-[0.98] text-white text-[11px] sm:text-xs font-bold transition-all whitespace-nowrap truncate cursor-pointer"
          >
            {t.orderNow}
          </button>
        </div>
      </div>
    </article>
  );
}
