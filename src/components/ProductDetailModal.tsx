import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Droplets,
  Heart,
  MessageCircle,
  Minus,
  Plus,
  Send,
  Share2,
  ShieldCheck,
  Sparkles,
  Star,
  Truck,
  X,
} from 'lucide-react';
import type { CustomerReview, Language, Product } from '../types/store';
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
  reviews?: CustomerReview[];
  defaultReviewerName?: string;
  onClose: () => void;
  onToggleWishlist: (productId: string) => void;
  onAddToCart: (
    product: Product,
    quantity: number,
    variants?: { selectedSize?: string; selectedColor?: string }
  ) => void;
  onOrderCod: (
    product: Product,
    quantity: number,
    variants?: { selectedSize?: string; selectedColor?: string }
  ) => void;
  onSubmitReview?: (payload: {
    productId: string;
    productName: string;
    customerName: string;
    phone?: string;
    rating: number;
    comment: string;
  }) => void;
}

export function ProductDetailModal({
  product,
  lang,
  t,
  isWishlisted,
  reviews = [],
  defaultReviewerName = '',
  onClose,
  onToggleWishlist,
  onAddToCart,
  onOrderCod,
  onSubmitReview,
}: ProductDetailModalProps) {
  const [quantity, setQuantity] = useState(1);
  const [linkCopied, setLinkCopied] = useState(false);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [selectedColor, setSelectedColor] = useState<string>('');

  // Review form state
  const [reviewName, setReviewName] = useState(defaultReviewerName);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewSubmitted, setReviewSubmitted] = useState(false);

  const galleryUrls = useMemo(() => {
    if (!product) return [];
    const list: string[] = [];
    if (product.imageUrl) list.push(product.imageUrl);
    for (const url of product.galleryImages || []) {
      if (url && !list.includes(url)) list.push(url);
    }
    return list;
  }, [product]);

  const approvedReviews = useMemo(() => {
    if (!product) return [];
    return reviews.filter((r) => r.productId === product.id && r.status === 'approved');
  }, [product, reviews]);

  const averageRating = useMemo(() => {
    if (approvedReviews.length === 0) return 0;
    const sum = approvedReviews.reduce((acc, r) => acc + r.rating, 0);
    return Math.round((sum / approvedReviews.length) * 10) / 10;
  }, [approvedReviews]);

  useEffect(() => {
    setQuantity(1);
    setLinkCopied(false);
    setActiveImageIdx(0);
    setSelectedSize(product?.variants?.sizes?.[0] || '');
    setSelectedColor(product?.variants?.colors?.[0] || '');
    setReviewName(defaultReviewerName);
    setReviewRating(5);
    setReviewComment('');
    setReviewSubmitted(false);
  }, [product?.id, defaultReviewerName, product?.variants?.sizes, product?.variants?.colors]);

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
    typeof window !== 'undefined' ? buildProductShareUrl(window.location.origin, product) : '';

  const activeImageOverride = galleryUrls[activeImageIdx];
  const displayProduct: Product = activeImageOverride
    ? { ...product, imageUrl: activeImageOverride }
    : product;

  const chosenVariants =
    selectedSize || selectedColor
      ? { selectedSize: selectedSize || undefined, selectedColor: selectedColor || undefined }
      : undefined;

  const handleShareProduct = async () => {
    if (!shareUrl) return;
    const shareTitle = `${product.name[lang]} (${formatBdt(product.price, lang)}) — Ashol Product Shop`;
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: shareTitle, url: shareUrl });
        return;
      } catch {
        // Fall through to copy
      }
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      setLinkCopied(true);
      window.setTimeout(() => setLinkCopied(false), 2200);
    } catch {
      // Clipboard blocked in iframe
    }
  };

  const handleReviewFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onSubmitReview) return;
    if (reviewName.trim().length < 2 || reviewComment.trim().length < 5) return;
    onSubmitReview({
      productId: product.id,
      productName: product.name.en,
      customerName: reviewName.trim(),
      rating: reviewRating,
      comment: reviewComment.trim(),
    });
    setReviewComment('');
    setReviewSubmitted(true);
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
          <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700 min-w-0">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{product.authenticLabel[lang]}</span>
            <span className="text-slate-300">·</span>
            <span className="text-slate-600 truncate max-w-[180px] sm:max-w-none">
              {product.packInfo[lang]}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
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
          {/* Product Visual + Multiple Images Gallery */}
          <div className="space-y-2">
            <div className="relative aspect-[16/10] sm:aspect-[16/9] rounded-2xl overflow-hidden bg-[#F8FAFC] border border-slate-100">
              <ProductArtwork product={displayProduct} lang={lang} />
              {discount > 0 && (
                <span className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-[#F97316] text-white text-xs font-bold tabular-nums shadow-xs">
                  -{toLocalizedDigits(discount, lang)}%
                </span>
              )}
            </div>

            {galleryUrls.length > 1 && (
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                {galleryUrls.map((url, idx) => (
                  <button
                    key={url}
                    type="button"
                    onClick={() => setActiveImageIdx(idx)}
                    aria-label={`View image ${idx + 1}`}
                    className={`w-14 h-14 rounded-xl overflow-hidden border-2 shrink-0 cursor-pointer transition-colors ${
                      idx === activeImageIdx
                        ? 'border-[#F97316]'
                        : 'border-slate-200 hover:border-slate-400'
                    }`}
                  >
                    <img src={url} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Title, Rating & Price */}
          <div>
            <div className="flex items-center justify-between gap-2">
              <h2
                id="pdp-modal-title"
                className="text-xl sm:text-2xl font-extrabold text-[#111827] leading-tight"
              >
                {product.name[lang]}
              </h2>
              {product.sku && (
                <span className="text-[11px] font-mono text-slate-400 shrink-0">{product.sku}</span>
              )}
            </div>

            {approvedReviews.length > 0 && (
              <div className="mt-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                <div className="flex items-center text-amber-500">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      className={`w-3.5 h-3.5 ${
                        star <= Math.round(averageRating) ? 'fill-current' : 'text-slate-300'
                      }`}
                    />
                  ))}
                </div>
                <span className="font-bold text-[#111827] tabular-nums">{averageRating}</span>
                <span>
                  ({toLocalizedDigits(approvedReviews.length, lang)}{' '}
                  {lang === 'bn' ? 'রিভিউ' : 'reviews'})
                </span>
              </div>
            )}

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
                {toLocalizedDigits(product.stock, lang)} {t.inStockSuffix}
              </span>
            </div>
          </div>

          {/* Product Variants: Size & Color */}
          {((product.variants?.sizes && product.variants.sizes.length > 0) ||
            (product.variants?.colors && product.variants.colors.length > 0)) && (
            <div className="space-y-3 bg-[#F8FAFC] border border-slate-200/80 rounded-xl p-3.5">
              {product.variants?.sizes && product.variants.sizes.length > 0 && (
                <div>
                  <p className="text-xs font-bold text-[#111827] mb-1.5">
                    {lang === 'bn' ? 'সাইজ / প্যাক নির্বাচন করুন' : 'Select Size / Pack'}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {product.variants.sizes.map((size) => (
                      <button
                        key={size}
                        type="button"
                        onClick={() => setSelectedSize(size)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                          selectedSize === size
                            ? 'bg-[#111827] text-white border-[#111827]'
                            : 'bg-white text-slate-700 border-slate-200 hover:border-[#F97316]'
                        }`}
                      >
                        {size}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {product.variants?.colors && product.variants.colors.length > 0 && (
                <div>
                  <p className="text-xs font-bold text-[#111827] mb-1.5">
                    {lang === 'bn' ? 'কালার / শেড' : 'Select Shade / Color'}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {product.variants.colors.map((color) => (
                      <button
                        key={color}
                        type="button"
                        onClick={() => setSelectedColor(color)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                          selectedColor === color
                            ? 'bg-[#F97316] text-white border-[#F97316]'
                            : 'bg-white text-slate-700 border-slate-200 hover:border-[#F97316]'
                        }`}
                      >
                        {color}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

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

          {/* Customer Reviews & Ratings Section */}
          <div className="border border-slate-200/80 rounded-2xl p-4 space-y-3 bg-white">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-extrabold text-[#111827]">
                {lang === 'bn' ? 'কাস্টমার রিভিউ ও রেটিং' : 'Customer Reviews & Ratings'}
              </h3>
              <span className="text-xs font-semibold text-slate-500 tabular-nums">
                {toLocalizedDigits(approvedReviews.length, lang)}{' '}
                {lang === 'bn' ? 'টি রিভিউ' : 'Reviews'}
              </span>
            </div>

            {approvedReviews.length > 0 ? (
              <div className="space-y-2.5">
                {approvedReviews.slice(0, 5).map((rev) => (
                  <div
                    key={rev.id}
                    className="p-3 rounded-xl bg-[#F8FAFC] border border-slate-100 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-xs font-bold text-[#111827] truncate">
                          {rev.customerName}
                        </span>
                        {rev.verifiedPurchase && (
                          <span className="text-[10px] font-bold text-emerald-700">
                            ✓ {lang === 'bn' ? 'ভেরিফায়েড' : 'Verified'}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center text-amber-500 shrink-0">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star
                            key={s}
                            className={`w-3 h-3 ${s <= rev.rating ? 'fill-current' : 'text-slate-300'}`}
                          />
                        ))}
                      </div>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">{rev.comment}</p>
                    {rev.adminReply && (
                      <div className="mt-1.5 pl-2.5 border-l-2 border-[#F97316] text-[11px] text-slate-600">
                        <strong className="text-[#111827]">
                          {lang === 'bn' ? 'শপ রিপ্লাই:' : 'Store Reply:'}
                        </strong>{' '}
                        {rev.adminReply}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500">
                {lang === 'bn'
                  ? 'এখনো কোনো রিভিউ নেই — প্রথম রিভিউ দিন!'
                  : 'No reviews yet — be the first to share your experience.'}
              </p>
            )}

            {onSubmitReview && (
              <form
                onSubmit={handleReviewFormSubmit}
                className="pt-3 border-t border-slate-100 space-y-2.5"
              >
                <p className="text-xs font-bold text-[#111827]">
                  {lang === 'bn' ? 'আপনার রিভিউ লিখুন' : 'Write a Review'}
                </p>
                {reviewSubmitted && (
                  <p className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
                    {lang === 'bn'
                      ? 'ধন্যবাদ! আপনার রিভিউ জমা হয়েছে এবং অ্যাডমিন অনুমোদনের পর দেখা যাবে।'
                      : 'Thank you! Your review has been submitted for approval.'}
                  </p>
                )}
                <div className="flex items-center gap-1" role="radiogroup" aria-label="Star rating">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setReviewRating(star)}
                      aria-label={`Rate ${star} stars`}
                      className="p-1 cursor-pointer"
                    >
                      <Star
                        className={`w-5 h-5 ${
                          star <= reviewRating ? 'text-amber-500 fill-current' : 'text-slate-300'
                        }`}
                      />
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={60}
                  value={reviewName}
                  onChange={(e) => setReviewName(e.target.value)}
                  placeholder={lang === 'bn' ? 'আপনার নাম' : 'Your name'}
                  aria-label="Reviewer name"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:outline-none focus:border-[#F97316]"
                />
                <textarea
                  rows={2}
                  required
                  minLength={5}
                  maxLength={350}
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder={
                    lang === 'bn'
                      ? 'প্রোডাক্টটি কেমন লেগেছে লিখুন...'
                      : 'Share how the product worked for your skin...'
                  }
                  aria-label="Review comment"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:outline-none focus:border-[#F97316] resize-none"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#111827] hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{lang === 'bn' ? 'রিভিউ জমা দিন' : 'Submit Review'}</span>
                </button>
              </form>
            )}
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
              onClick={() => onOrderCod(product, quantity, chosenVariants)}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#F97316] hover:bg-[#EA580C] active:scale-[0.98] text-white text-sm font-bold transition-all whitespace-nowrap cursor-pointer"
            >
              <Truck className="w-4 h-4" />
              <span>{t.cashOnDeliveryBtn}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              onAddToCart(product, quantity, chosenVariants);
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
