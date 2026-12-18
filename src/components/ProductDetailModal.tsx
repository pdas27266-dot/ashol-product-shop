import { useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Droplets,
  Heart,
  MessageCircle,
  Minus,
  Plus,
  Share2,
  ShieldCheck,
  Sparkles,
  Truck,
  X,
} from 'lucide-react';
import type { Language, Product } from '../types/store';
import type { StoreTranslations } from '../data/translations';
import {
  buildProductWhatsAppUrl,
  formatBdt,
  getDiscountPercent,
  toLocalizedDigits,
} from '../utils/commerce';
import { buildProductShareUrl } from '../utils/seo';
import { ProductArtwork } from './ProductArtwork';

interface ProductDetailModalProps {
  product: Product | null;
  lang: Language;
  t: StoreTranslations;
  isWishlisted: boolean;
  onClose: () => void;
  onToggleWishlist: (productId: string) => void;
  onAddToCart: (product: Product, quantity: number) => void;
  onOrderCod: (product: Product, quantity: number) => void;
}

export function ProductDetailModal({
  product,
  lang,
  t,
  isWishlisted,
  onClose,
  onToggleWishlist,
  onAddToCart,
  onOrderCod,
}: ProductDetailModalProps) {
  const [quantity, setQuantity] = useState(1);
  const [linkCopied, setLinkCopied] = useState(false);

  useEffect(() => {
    setQuantity(1);
    setLinkCopied(false);
  }, [product?.id]);

  useEffect(() => {
    if (!product) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [product, onClose]);

  if (!product) return null;

  const discount = getDiscountPercent(product.price, product.originalPrice);
  const lineTotal = product.price * quantity;
  const whatsappUrl = buildProductWhatsAppUrl(product, quantity, lang);
  const shareUrl =
    typeof window !== 'undefined'
      ? buildProductShareUrl(window.location.origin, product)
      : '';

  const handleShareProduct = async () => {
    if (!shareUrl) return;
    const shareTitle = `${product.name[lang]} (${formatBdt(product.price, lang)}) — Ashol Product Shop`;
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: shareTitle, url: shareUrl });
        return;
      } catch {
        // User cancelled or share unavailable — fall through to copy
      }
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      setLinkCopied(true);
      window.setTimeout(() => setLinkCopied(false), 2200);
    } catch {
      // Clipboard blocked in restricted iframe
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#111827]/60"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdp-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full sm:max-w-xl max-h-[92vh] bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden">
        {/* Mobile drag handle */}
        <div className="sm:hidden pt-2.5 pb-1 flex justify-center shrink-0">
          <div className="w-10 h-1.5 rounded-full bg-slate-300" />
        </div>

        {/* Sticky top modal bar */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-2.5 border-b border-slate-100 shrink-0">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{product.authenticLabel[lang]}</span>
            <span className="text-slate-300">·</span>
            <span className="text-slate-600 truncate max-w-[200px] sm:max-w-none">
              {product.packInfo[lang]}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => void handleShareProduct()}
              data-testid="pdp-share-btn"
              aria-label={lang === 'bn' ? 'প্রোডাক্ট লিংক শেয়ার করুন' : 'Share product link'}
              className={`h-9 px-2.5 rounded-full inline-flex items-center gap-1.5 text-xs font-bold transition-colors cursor-pointer ${
                linkCopied
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-[#111827]'
              }`}
            >
              {linkCopied ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>{lang === 'bn' ? 'কপি হয়েছে' : 'Copied'}</span>
                </>
              ) : (
                <>
                  <Share2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{lang === 'bn' ? 'শেয়ার' : 'Share'}</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => onToggleWishlist(product.id)}
              aria-label={isWishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
              aria-pressed={isWishlisted}
              className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                isWishlisted
                  ? 'bg-orange-50 text-[#F97316]'
                  : 'text-slate-500 hover:bg-slate-100 hover:text-[#F97316]'
              }`}
            >
              <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-current' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close product details"
              className="w-9 h-9 rounded-full flex items-center justify-center text-slate-500 hover:bg-slate-100 hover:text-[#111827] transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="overflow-y-auto px-4 sm:px-6 py-4 space-y-4">
          {/* Product Visual */}
          <div className="relative aspect-[16/10] sm:aspect-[16/9] rounded-2xl overflow-hidden bg-[#F8FAFC] border border-slate-100">
            <ProductArtwork product={product} lang={lang} />
            {discount > 0 && (
              <span className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-[#F97316] text-white text-xs font-bold tabular-nums shadow-xs">
                -{toLocalizedDigits(discount, lang)}%
              </span>
            )}
          </div>

          {/* Title & Price */}
          <div>
            <h2
              id="pdp-modal-title"
              className="text-xl sm:text-2xl font-extrabold text-[#111827] leading-tight"
            >
              {product.name[lang]}
            </h2>
            <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
              {product.description[lang]}
            </p>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-extrabold text-[#F97316] tabular-nums">
                  {formatBdt(product.price, lang)}
                </span>
                {product.originalPrice > product.price && (
                  <span className="text-sm text-slate-400 line-through tabular-nums">
                    {formatBdt(product.originalPrice, lang)}
                  </span>
                )}
              </div>

              <span className="text-xs font-semibold text-slate-700 tabular-nums">
                🔥 {toLocalizedDigits(product.stock, lang)} {t.inStockSuffix}
              </span>
            </div>
          </div>

          {/* Quantity Selector */}
          <div className="flex items-center justify-between bg-[#F8FAFC] border border-slate-200/80 rounded-xl px-4 py-3">
            <div>
              <span className="text-sm font-bold text-[#111827]">{t.quantity}</span>
              <p className="text-xs text-slate-500 tabular-nums">
                {t.subtotalLabel}: <strong className="text-[#111827]">{formatBdt(lineTotal, lang)}</strong>
              </p>
            </div>
            <div className="inline-flex items-center gap-2 bg-white border border-slate-200 rounded-xl p-1">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                disabled={quantity <= 1}
                aria-label="Decrease quantity"
                className="w-9 h-9 rounded-lg flex items-center justify-center text-[#111827] hover:bg-slate-100 disabled:opacity-35 transition-colors cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span
                className="w-8 text-center text-sm font-bold text-[#111827] tabular-nums"
                data-testid="pdp-quantity"
              >
                {toLocalizedDigits(quantity, lang)}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
                disabled={quantity >= product.stock}
                aria-label="Increase quantity"
                className="w-9 h-9 rounded-lg flex items-center justify-center text-[#111827] hover:bg-slate-100 disabled:opacity-35 transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Skin-Type, Usage Guide & Ingredients */}
          <div className="space-y-3 bg-[#F8FAFC] border border-slate-200/70 rounded-2xl p-4">
            <div className="flex items-start gap-2.5">
              <Sparkles className="w-4 h-4 text-[#F97316] shrink-0 mt-0.5" />
              <div>
                <h3 className="text-xs font-bold text-[#111827]">{t.skinTypeLabel}</h3>
                <p className="text-xs sm:text-sm text-slate-600 mt-0.5 leading-relaxed">
                  {product.skinType[lang]}
                </p>
              </div>
            </div>

            <div className="border-t border-slate-200/70 pt-3 flex items-start gap-2.5">
              <Droplets className="w-4 h-4 text-[#F97316] shrink-0 mt-0.5" />
              <div>
                <h3 className="text-xs font-bold text-[#111827]">{t.usageGuideLabel}</h3>
                <p className="text-xs sm:text-sm text-slate-600 mt-0.5 leading-relaxed">
                  {product.usageGuide[lang]}
                </p>
              </div>
            </div>

            <div className="border-t border-slate-200/70 pt-3 flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
              <div>
                <h3 className="text-xs font-bold text-[#111827]">{t.ingredientsLabel}</h3>
                <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                  {product.ingredients[lang]}
                </p>
                <p className="text-[11px] font-medium text-emerald-700 mt-1">
                  {product.origin[lang]}
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-600 px-1">
            <Truck className="w-4 h-4 text-[#F97316] shrink-0" />
            <span>{t.deliveryInfoNote}</span>
          </div>
        </div>

        {/* Fixed Action Footer */}
        <div className="border-t border-slate-200 bg-white px-4 sm:px-6 py-3.5 pb-safe shrink-0 space-y-2">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#111827] hover:bg-slate-800 text-white text-sm font-bold transition-colors whitespace-nowrap"
            >
              <MessageCircle className="w-4 h-4 text-[#25D366]" />
              <span>{t.orderOnWhatsApp}</span>
            </a>

            <button
              type="button"
              onClick={() => onOrderCod(product, quantity)}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#F97316] hover:bg-[#EA580C] active:scale-[0.98] text-white text-sm font-bold transition-all whitespace-nowrap cursor-pointer"
            >
              <Truck className="w-4 h-4" />
              <span>{t.cashOnDeliveryBtn}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              onAddToCart(product, quantity);
              onClose();
            }}
            className="w-full min-h-[40px] py-2 rounded-xl border border-slate-300 hover:border-[#111827] text-xs font-bold text-[#111827] transition-colors cursor-pointer"
          >
            {t.addToCart} ({formatBdt(lineTotal, lang)})
          </button>
        </div>
      </div>
    </div>
  );
}
