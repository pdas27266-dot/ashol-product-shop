import { ArrowRight } from 'lucide-react';
import type { CategoryId, Language, Product, StoreCategory } from '../types/store';
import type { StoreTranslations } from '../data/translations';
import { formatBdt, getCategoryDisplayName, toLocalizedDigits } from '../utils/commerce';
import { ProductArtwork } from './ProductArtwork';
import { ProductCard } from './ProductCard';

interface CategoriesViewProps {
  lang: Language;
  t: StoreTranslations;
  products: Product[];
  categories: StoreCategory[];
  selectedCategory: CategoryId;
  wishlistIds: string[];
  onSelectCategory: (category: CategoryId) => void;
  onOpenDetail: (product: Product) => void;
  onToggleWishlist: (productId: string) => void;
  onAddToCart: (product: Product) => void;
  onOrderNow: (product: Product) => void;
}

export function CategoriesView({
  lang,
  t,
  products,
  categories,
  selectedCategory,
  wishlistIds,
  onSelectCategory,
  onOpenDetail,
  onToggleWishlist,
  onAddToCart,
  onOrderNow,
}: CategoriesViewProps) {
  const filteredProducts =
    selectedCategory === 'all'
      ? products
      : products.filter((p) => p.category === selectedCategory);

  return (
    <section className="py-5 sm:py-8 space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111827] tracking-tight">
          {t.categoriesHeading}
        </h1>
        <p className="text-sm text-slate-600 mt-1">{t.categoriesSubtitle}</p>
      </div>

      {/* Category Cards Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {categories.map((cat) => {
          const itemsInCat = products.filter((p) => p.category === cat.id);
          const preview = itemsInCat[0];
          const minPrice = itemsInCat.reduce(
            (min, item) => Math.min(min, item.price),
            Infinity
          );
          const isActive = selectedCategory === cat.id;

          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => onSelectCategory(isActive ? 'all' : cat.id)}
              aria-pressed={isActive}
              className={`group text-left rounded-2xl overflow-hidden border transition-all cursor-pointer flex flex-col ${
                isActive
                  ? 'border-[#F97316] ring-2 ring-orange-100 bg-orange-50/40'
                  : 'border-slate-200 bg-white hover:border-orange-200'
              }`}
            >
              <div className="aspect-[4/3] w-full bg-[#F8FAFC] overflow-hidden flex items-center justify-center">
                {preview ? (
                  <ProductArtwork
                    product={preview}
                    lang={lang}
                    className="group-hover:scale-105 transition-transform duration-300"
                  />
                ) : (
                  <span className="text-xs font-bold text-slate-400 px-3 text-center">
                    {cat.name[lang] || cat.name.en}
                  </span>
                )}
              </div>
              <div className="p-3 flex-1 flex flex-col justify-between">
                <div>
                  <h2 className="text-xs sm:text-sm font-extrabold text-[#111827] leading-snug">
                    {cat.name[lang] || cat.name.en}
                  </h2>
                  <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                    {toLocalizedDigits(itemsInCat.length, lang)} {t.itemsCountLabel}
                  </p>
                </div>
                {Number.isFinite(minPrice) && (
                  <div className="mt-2 flex items-center justify-between text-[11px] font-bold text-[#F97316] tabular-nums">
                    <span>{formatBdt(minPrice, lang)}+</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </div>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Active Category Products */}
      <div className="pt-2 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg sm:text-xl font-extrabold text-[#111827]">
            {getCategoryDisplayName(selectedCategory, categories, lang, t.categories)}
          </h2>
          {selectedCategory !== 'all' && (
            <button
              type="button"
              onClick={() => onSelectCategory('all')}
              className="text-xs sm:text-sm font-bold text-[#F97316] hover:text-[#EA580C] cursor-pointer"
            >
              {t.resetFilters}
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
          {filteredProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              lang={lang}
              t={t}
              isWishlisted={wishlistIds.includes(product.id)}
              onOpenDetail={onOpenDetail}
              onToggleWishlist={onToggleWishlist}
              onAddToCart={onAddToCart}
              onOrderNow={onOrderNow}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
