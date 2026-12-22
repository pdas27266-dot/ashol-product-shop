import { ArrowLeft, CheckCircle2, ShieldCheck, Truck } from 'lucide-react';
import type { LandingPageRecord, Language, Product } from '../types/store';
import { formatBdt, getDiscountPercent, toLocalizedDigits } from '../utils/commerce';
import { ProductArtwork } from './ProductArtwork';

interface LandingPageViewProps {
  page: LandingPageRecord;
  product: Product | undefined;
  lang: Language;
  onOrderNow: (product: Product) => void;
  onBackToStore: () => void;
}

export function LandingPageView({
  page,
  product,
  lang,
  onOrderNow,
  onBackToStore,
}: LandingPageViewProps) {
  const title = lang === 'bn' ? page.titleBn : page.titleEn;
  const subtitle = lang === 'bn' ? page.subtitleBn : page.subtitleEn;
  const discount = product ? getDiscountPercent(product.price, product.originalPrice) : 0;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-8">
      <button
        type="button"
        onClick={onBackToStore}
        className="inline-flex items-center gap-2 text-xs font-bold text-slate-600 hover:text-[#111827] cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>{lang === 'bn' ? 'মূল স্টোরে ফিরে যান' : 'Back to Ashol Product Shop'}</span>
      </button>

      <div className="rounded-3xl bg-white border border-slate-200 overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        {/* Visual Column */}
        <div className="lg:col-span-6 bg-[#F8FAFC] p-6 flex items-center justify-center relative">
          {page.heroImageUrl ? (
            <img
              src={page.heroImageUrl}
              alt={title}
              className="w-full max-h-[380px] object-contain rounded-2xl"
            />
          ) : product ? (
            <div className="w-full aspect-[4/3] rounded-2xl overflow-hidden bg-white border border-slate-200">
              <ProductArtwork product={product} lang={lang} />
            </div>
          ) : null}
          {discount > 0 && (
            <span className="absolute top-4 left-4 px-3 py-1 rounded-lg bg-[#F97316] text-white text-xs font-extrabold tabular-nums">
              -{toLocalizedDigits(discount, lang)}% OFF
            </span>
          )}
        </div>

        {/* Offer & CTA Column */}
        <div className="lg:col-span-6 p-6 sm:p-8 flex flex-col justify-between space-y-6">
          <div className="space-y-3">
            <p className="text-xs font-extrabold tracking-wider uppercase text-[#F97316]">
              {page.badgeText}
            </p>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111827] leading-tight">
              {title}
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">{subtitle}</p>

            {product && (
              <div className="pt-2 flex items-baseline gap-3">
                <span className="text-3xl font-extrabold text-[#F97316] tabular-nums">
                  {formatBdt(product.price, lang)}
                </span>
                {product.originalPrice > product.price && (
                  <span className="text-base text-slate-400 line-through tabular-nums">
                    {formatBdt(product.originalPrice, lang)}
                  </span>
                )}
              </div>
            )}

            <ul className="pt-3 space-y-2.5">
              {page.highlights.map((item) => (
                <li key={item} className="flex items-start gap-2.5 text-sm text-slate-700">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-3 pt-4 border-t border-slate-100">
            {product && (
              <button
                type="button"
                onClick={() => onOrderNow(product)}
                data-testid="landing-order-cta"
                className="w-full min-h-[50px] px-6 py-3.5 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-sm sm:text-base font-extrabold flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Truck className="w-5 h-5" />
                <span>{page.ctaText}</span>
              </button>
            )}
            <p className="text-xs text-emerald-700 font-semibold flex items-center justify-center gap-1.5">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>
                {lang === 'bn'
                  ? '১০০% আসল প্রোডাক্ট · অগ্রিম টাকা ছাড়াই ক্যাশ অন ডেলিভারি'
                  : '100% Authentic Product · Cash on Delivery Across All 64 Districts'}
              </span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
