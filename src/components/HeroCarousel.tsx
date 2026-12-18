import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  MessageCircle,
  ShieldCheck,
} from 'lucide-react';
import type { CategoryId, HeroBannerSlide, Language } from '../types/store';
import type { StoreTranslations } from '../data/translations';
import { DEFAULT_HERO_BANNERS } from '../data/products';
import { buildWhatsAppDirectUrl } from '../utils/commerce';

interface HeroCarouselProps {
  lang: Language;
  t: StoreTranslations;
  banners?: HeroBannerSlide[];
  onShopNow: () => void;
  onSelectCategory: (categoryId: CategoryId) => void;
}

export function HeroCarousel({
  lang,
  t,
  banners,
  onShopNow,
  onSelectCategory,
}: HeroCarouselProps) {
  const slides = useMemo(() => {
    const active = (banners || [])
      .filter((b) => b.active)
      .sort((a, b) => a.order - b.order);
    return active.length > 0 ? active : DEFAULT_HERO_BANNERS;
  }, [banners]);

  const [activeSlide, setActiveSlide] = useState(0);
  const touchStartX = useRef<number | null>(null);
  const totalSlides = slides.length;
  const safeIndex = activeSlide >= totalSlides ? 0 : activeSlide;
  const slide = slides[safeIndex];

  useEffect(() => {
    if (totalSlides <= 1) return;
    const timer = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % totalSlides);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [totalSlides]);

  const goPrev = () =>
    setActiveSlide((prev) => (prev - 1 + totalSlides) % totalSlides);
  const goNext = () => setActiveSlide((prev) => (prev + 1) % totalSlides);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null || totalSlides <= 1) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const delta = touchStartX.current - endX;
    if (Math.abs(delta) > 40) {
      if (delta > 0) goNext();
      else goPrev();
    }
    touchStartX.current = null;
  };

  if (!slide) return null;

  const badgeText = slide.badge[lang] || slide.badge.en;
  const titleText = slide.title[lang] || slide.title.en;
  const subtitleText = slide.subtitle[lang] || slide.subtitle.en;
  const ctaText = slide.ctaLabel[lang] || slide.ctaLabel.en || t.heroSlide1Cta;
  const secondaryText = slide.secondaryCtaLabel?.[lang] || slide.secondaryCtaLabel?.en || '';

  const whatsappUrl = buildWhatsAppDirectUrl(
    lang === 'bn'
      ? `আসসালামু আলাইকুম আসল প্রোডাক্ট শপ! "${titleText}" অফারটি সম্পর্কে জানতে চাই।`
      : `Assalamu Alaikum Ashol Product Shop! I would like to order from "${titleText}".`
  );

  const isDark = slide.theme === 'dark';
  const isOrange = slide.theme === 'orange';

  const containerClasses = isDark
    ? 'bg-gradient-to-br from-[#111827] via-[#1B2232] to-[#7C2D12] text-white'
    : isOrange
      ? 'bg-gradient-to-br from-[#F97316] via-[#EA580C] to-[#9A3412] text-white'
      : 'bg-gradient-to-br from-white via-[#FFF7ED] to-[#FFEDD5] text-[#111827] border border-orange-200/80';

  const badgeClasses = isDark
    ? 'text-orange-300'
    : isOrange
      ? 'text-orange-100'
      : 'text-[#EA580C]';

  const subtitleClasses = isDark
    ? 'text-slate-200'
    : isOrange
      ? 'text-orange-50'
      : 'text-slate-700';

  const primaryBtnClasses = isDark
    ? 'bg-[#F97316] hover:bg-[#EA580C] text-white shadow-md shadow-orange-950/30'
    : isOrange
      ? 'bg-[#111827] hover:bg-slate-800 text-white shadow-md shadow-orange-950/20'
      : 'bg-[#111827] hover:bg-slate-800 text-white';

  const secondaryBtnClasses = isDark || isOrange
    ? 'border border-white/40 bg-white/10 hover:bg-white/20 text-white'
    : 'border border-[#F97316] bg-white text-[#EA580C] hover:bg-orange-50';

  const handlePrimaryClick = () => {
    if (slide.actionType === 'category' && slide.targetCategory) {
      onSelectCategory(slide.targetCategory);
      return;
    }
    onShopNow();
  };

  const handleSecondaryClick = () => {
    if (slide.targetCategory) {
      onSelectCategory(slide.targetCategory);
      return;
    }
    onShopNow();
  };

  return (
    <section
      aria-label="Featured promotions"
      data-testid="hero-carousel"
      className="relative pt-3 sm:pt-5"
    >
      {/* Active Slide Rendered Cleanly (Eliminates sub-pixel left-edge slide bleed and theme desync) */}
      <div
        key={slide.id}
        className={`relative overflow-hidden rounded-2xl sm:rounded-3xl ${containerClasses}`}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <div
          className="relative grid grid-cols-1 sm:grid-cols-12 items-center gap-5 px-5 py-6 sm:px-16 lg:px-20 sm:py-9 md:py-11"
        >
          <div className={slide.imageUrl ? 'sm:col-span-7 space-y-3 sm:space-y-4' : 'sm:col-span-10 space-y-3 sm:space-y-4'}>
            {badgeText && (
              <div className={`inline-flex items-center gap-1.5 text-xs font-bold ${badgeClasses}`}>
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>{badgeText}</span>
              </div>
            )}

            <h1
              data-testid="hero-slide-title"
              className="text-2xl sm:text-4xl lg:text-[42px] font-extrabold tracking-tight leading-[1.12] [text-wrap:balance]"
            >
              {titleText}
            </h1>

            {subtitleText && (
              <p className={`text-sm sm:text-base max-w-lg leading-relaxed ${subtitleClasses}`}>
                {subtitleText}
              </p>
            )}

            <div className="pt-1 flex flex-wrap items-center gap-2.5 sm:gap-3">
              {slide.actionType === 'whatsapp' ? (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`inline-flex items-center justify-center gap-2 px-5 sm:px-6 py-2.5 sm:py-3 rounded-xl active:scale-[0.98] text-sm font-bold transition-all whitespace-nowrap ${primaryBtnClasses}`}
                >
                  <MessageCircle className="w-4 h-4 text-[#25D366]" />
                  <span>{ctaText}</span>
                </a>
              ) : (
                <button
                  type="button"
                  onClick={handlePrimaryClick}
                  className={`inline-flex items-center justify-center gap-2 px-5 sm:px-6 py-2.5 sm:py-3 rounded-xl active:scale-[0.98] text-sm font-bold transition-all whitespace-nowrap cursor-pointer ${primaryBtnClasses}`}
                >
                  <span>{ctaText}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}

              {secondaryText && (
                <button
                  type="button"
                  onClick={handleSecondaryClick}
                  className={`inline-flex items-center justify-center gap-1.5 px-4 sm:px-5 py-2.5 sm:py-3 rounded-xl text-sm font-bold transition-colors whitespace-nowrap cursor-pointer ${secondaryBtnClasses}`}
                >
                  <span>{secondaryText}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {slide.imageUrl && (
            <div className="hidden sm:flex sm:col-span-5 justify-end">
              <div
                className={`w-full max-w-[300px] lg:max-w-[340px] aspect-[4/3] rounded-2xl overflow-hidden shadow-xl bg-white ${
                  isDark || isOrange ? 'border border-white/20' : 'border border-orange-200'
                }`}
              >
                <img
                  src={slide.imageUrl}
                  alt={titleText}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          )}
        </div>

        {/* Left / Right Navigation Arrows (only when >1 active slide) */}
        {totalSlides > 1 && (
          <>
            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous slide"
              className="hidden sm:flex absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 items-center justify-center rounded-full bg-white/90 hover:bg-white text-[#111827] shadow-md border border-slate-200/80 transition-all cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Next slide"
              className="hidden sm:flex absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 items-center justify-center rounded-full bg-white/90 hover:bg-white text-[#111827] shadow-md border border-slate-200/80 transition-all cursor-pointer"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </>
        )}
      </div>

      {/* Pagination Controls (Dots + Mobile Arrows) */}
      {totalSlides > 1 && (
        <div className="mt-2.5 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={goPrev}
            aria-label="Previous banner"
            className="sm:hidden w-7 h-7 flex items-center justify-center rounded-full border border-slate-200 text-slate-600 hover:border-[#F97316] hover:text-[#F97316] cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-2" role="tablist" aria-label="Banner slides">
            {slides.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={safeIndex === idx}
                aria-label={`Show slide ${idx + 1}`}
                onClick={() => setActiveSlide(idx)}
                className={`h-2 rounded-full transition-all cursor-pointer ${
                  safeIndex === idx
                    ? 'w-7 bg-[#F97316]'
                    : 'w-2 bg-slate-300 hover:bg-orange-300'
                }`}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={goNext}
            aria-label="Next banner"
            className="sm:hidden w-7 h-7 flex items-center justify-center rounded-full border border-slate-200 text-slate-600 hover:border-[#F97316] hover:text-[#F97316] cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </section>
  );
}
