import React, { useRef, useState } from 'react';
import { FolderPlus, ImagePlus, Save, Upload, X, Zap } from 'lucide-react';
import type {
  AdminProductFormInput,
  Language,
  Product,
  StoreCategory,
} from '../types/store';
import type { StoreTranslations } from '../data/translations';
import { formatBdt, getDiscountPercent } from '../utils/commerce';
import { computeOldPriceFromDiscount, sanitizeProductImageUrl } from '../utils/admin';

interface AdminProductModalProps {
  open: boolean;
  editingProduct: Product | null;
  categories: StoreCategory[];
  lang: Language;
  t: StoreTranslations;
  saving: boolean;
  onClose: () => void;
  onSave: (input: AdminProductFormInput) => Promise<void>;
  onQuickCreateCategory?: (payload: { nameEn: string; nameBn: string }) => Promise<StoreCategory>;
}

export function AdminProductModal(props: AdminProductModalProps) {
  if (!props.open) return null;
  return (
    <AdminProductModalInner
      key={props.editingProduct?.id || 'new-product'}
      {...props}
    />
  );
}

function AdminProductModalInner({
  editingProduct,
  categories,
  lang,
  saving,
  onClose,
  onSave,
  onQuickCreateCategory,
}: AdminProductModalProps) {
  const defaultCatId = editingProduct?.category || categories[0]?.id || 'masks';
  const [nameEn, setNameEn] = useState(editingProduct?.name.en || '');
  const [nameBn, setNameBn] = useState(editingProduct?.name.bn || '');
  const [category, setCategory] = useState<string>(defaultCatId);
  const [showQuickCat, setShowQuickCat] = useState(false);
  const [quickCatEn, setQuickCatEn] = useState('');
  const [quickCatBn, setQuickCatBn] = useState('');
  const [quickCatSaving, setQuickCatSaving] = useState(false);
  const [packEn, setPackEn] = useState(editingProduct?.packInfo.en || '');
  const [packBn, setPackBn] = useState(editingProduct?.packInfo.bn || '');
  const [buyPrice, setBuyPrice] = useState(
    editingProduct?.buyPrice !== undefined ? String(editingProduct.buyPrice) : '150'
  );
  const [sellPrice, setSellPrice] = useState(
    editingProduct ? String(editingProduct.price) : '240'
  );
  const [oldPrice, setOldPrice] = useState(
    editingProduct ? String(editingProduct.originalPrice) : '300'
  );
  const [stock, setStock] = useState(editingProduct ? String(editingProduct.stock) : '20');
  const [reorderLevel, setReorderLevel] = useState(
    editingProduct?.reorderLevel !== undefined ? String(editingProduct.reorderLevel) : '10'
  );
  const [sku, setSku] = useState(editingProduct?.sku || '');
  const [slug, setSlug] = useState(editingProduct?.slug || '');
  const [isFlashSale, setIsFlashSale] = useState(editingProduct?.isFlashSale ?? true);
  const [published, setPublished] = useState(editingProduct?.published !== false);
  const [featured, setFeatured] = useState(Boolean(editingProduct?.featured));
  const [bestSeller, setBestSeller] = useState(Boolean(editingProduct?.bestSeller));
  const [imageUrl, setImageUrl] = useState(editingProduct?.imageUrl || '');
  const [galleryText, setGalleryText] = useState((editingProduct?.galleryImages || []).join(', '));
  const [sizesText, setSizesText] = useState((editingProduct?.variants?.sizes || []).join(', '));
  const [colorsText, setColorsText] = useState((editingProduct?.variants?.colors || []).join(', '));
  const [seoTitle, setSeoTitle] = useState(editingProduct?.seoTitle || '');
  const [seoDescription, setSeoDescription] = useState(editingProduct?.seoDescription || '');
  const [skinTypeEn, setSkinTypeEn] = useState(editingProduct?.skinType.en || '');
  const [usageGuideEn, setUsageGuideEn] = useState(editingProduct?.usageGuide.en || '');
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const numericBuy = Math.max(0, Math.round(Number(buyPrice) || 0));
  const numericSell = Math.max(0, Math.round(Number(sellPrice) || 0));
  const numericOld = Math.max(numericSell, Math.round(Number(oldPrice) || 0));
  const currentDiscount = getDiscountPercent(numericSell, numericOld);
  const unitMargin = numericSell - numericBuy;

  const handleQuickAddCategory = async () => {
    if (!onQuickCreateCategory) return;
    if (quickCatEn.trim().length < 2) {
      setError(
        lang === 'bn'
          ? 'নতুন ক্যাটাগরির ইংরেজি নাম কমপক্ষে ২ অক্ষরের হতে হবে।'
          : 'New category name (EN) must be at least 2 characters.'
      );
      return;
    }
    setQuickCatSaving(true);
    setError(null);
    try {
      const created = await onQuickCreateCategory({
        nameEn: quickCatEn.trim(),
        nameBn: quickCatBn.trim() || quickCatEn.trim(),
      });
      setCategory(created.id);
      setQuickCatEn('');
      setQuickCatBn('');
      setShowQuickCat(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add category.');
    } finally {
      setQuickCatSaving(false);
    }
  };

  const handleDiscountInput = (rawDiscount: string) => {
    const pct = Math.max(0, Math.min(90, Math.round(Number(rawDiscount) || 0)));
    if (numericSell > 0) {
      setOldPrice(String(computeOldPriceFromDiscount(numericSell, pct)));
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setError(
        lang === 'bn'
          ? 'শুধুমাত্র PNG, JPG বা WebP ছবি আপলোড করা যাবে।'
          : 'Only PNG, JPG, or WebP images are allowed.'
      );
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError(
        lang === 'bn'
          ? 'ছবির সাইজ ৫ এমবি-এর কম হতে হবে।'
          : 'Image file must be smaller than 5MB.'
      );
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) return;
      const img = new Image();
      img.onload = () => {
        const maxDim = 720;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          setImageUrl(dataUrl);
          return;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const compressed = canvas.toDataURL('image/jpeg', 0.84);
        setImageUrl(compressed);
        setError(null);
      };
      img.onerror = () => {
        setError('Could not process the selected image.');
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (nameEn.trim().length < 2) {
      setError(
        lang === 'bn'
          ? 'প্রোডাক্টের ইংরেজি নাম কমপক্ষে ২ অক্ষরের হতে হবে।'
          : 'Product name (English) must be at least 2 characters.'
      );
      return;
    }
    if (packEn.trim().length < 1) {
      setError(
        lang === 'bn' ? 'প্যাক বা সাইজ উল্লেখ করুন।' : 'Pack / size info is required.'
      );
      return;
    }
    if (numericSell < 1) {
      setError(lang === 'bn' ? 'বিক্রয় মূল্য সঠিক নয়।' : 'Sell price must be at least ৳1.');
      return;
    }
    const safeUrl = sanitizeProductImageUrl(imageUrl);
    if (safeUrl === null) {
      setError(
        lang === 'bn'
          ? 'সঠিক https:// ইমেজ লিংক দিন অথবা PNG/JPG ছবি আপলোড করুন।'
          : 'Enter a valid https:// image URL or upload a PNG/JPG/WebP image.'
      );
      return;
    }

    const galleryImages = galleryText
      .split(',')
      .map((s) => sanitizeProductImageUrl(s.trim()))
      .filter((s): s is string => Boolean(s));
    const sizes = sizesText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const colors = colorsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    try {
      await onSave({
        id: editingProduct?.id,
        sku: sku.trim() || undefined,
        slug: slug.trim() || undefined,
        nameEn: nameEn.trim(),
        nameBn: nameBn.trim() || nameEn.trim(),
        category,
        packEn: packEn.trim(),
        packBn: packBn.trim() || packEn.trim(),
        buyPrice: numericBuy,
        price: numericSell,
        originalPrice: Math.max(numericSell, numericOld),
        stock: Math.max(0, Math.round(Number(stock) || 0)),
        reorderLevel: Math.max(1, Math.round(Number(reorderLevel) || 10)),
        isFlashSale,
        published,
        featured,
        bestSeller,
        imageUrl: safeUrl,
        galleryImages,
        sizes,
        colors,
        seoTitle: seoTitle.trim() || undefined,
        seoDescription: seoDescription.trim() || undefined,
        skinTypeEn: skinTypeEn.trim() || undefined,
        usageGuideEn: usageGuideEn.trim() || undefined,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save product.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#111827]/70 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-product-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-2xl max-h-[94vh] bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 bg-[#111827] text-white shrink-0">
          <div>
            <h2 id="admin-product-modal-title" className="text-base sm:text-lg font-extrabold">
              {editingProduct
                ? lang === 'bn'
                  ? 'প্রোডাক্ট এডিট করুন'
                  : 'Edit Product'
                : lang === 'bn'
                  ? 'নতুন প্রোডাক্ট যোগ করুন'
                  : 'Add New Product'}
            </h2>
            <p className="text-xs text-slate-300 mt-0.5">
              {lang === 'bn'
                ? 'পরিবর্তন সাথে সাথেই স্টোরফ্রন্টে দেখাবে'
                : 'Changes immediately reflect on the Ashol Product Shop storefront'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close product form"
            className="w-9 h-9 rounded-full flex items-center justify-center text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4">
          {error && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700"
            >
              {error}
            </div>
          )}

          {/* Names EN / BN */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label htmlFor="adm-name-en" className="block text-xs font-bold text-[#111827] mb-1">
                {lang === 'bn' ? 'প্রোডাক্টের নাম (English) *' : 'Product Name (EN) *'}
              </label>
              <input
                id="adm-name-en"
                type="text"
                required
                maxLength={120}
                value={nameEn}
                onChange={(e) => setNameEn(e.target.value)}
                placeholder="e.g. Sakura Sleeping Mask"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:border-[#F97316] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="adm-name-bn" className="block text-xs font-bold text-[#111827] mb-1">
                {lang === 'bn' ? 'প্রোডাক্টের নাম (বাংলা)' : 'Product Name (BN)'}
              </label>
              <input
                id="adm-name-bn"
                type="text"
                maxLength={120}
                value={nameBn}
                onChange={(e) => setNameBn(e.target.value)}
                placeholder="যেমন: সাকুরা স্লিপিং মাস্ক"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:border-[#F97316] focus:outline-none"
              />
            </div>
          </div>

          {/* Category & Pack Size */}
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label htmlFor="adm-category" className="block text-xs font-bold text-[#111827]">
                    {lang === 'bn' ? 'ক্যাটাগরি *' : 'Category *'}
                  </label>
                  {onQuickCreateCategory && (
                    <button
                      type="button"
                      onClick={() => setShowQuickCat((prev) => !prev)}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-[#F97316] hover:text-[#EA580C] cursor-pointer"
                    >
                      <FolderPlus className="w-3 h-3" />
                      <span>{lang === 'bn' ? '+ নতুন' : '+ New'}</span>
                    </button>
                  )}
                </div>
                <select
                  id="adm-category"
                  data-testid="product-category-select"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:border-[#F97316] focus:outline-none"
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name[lang] || cat.name.en}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="adm-pack-en" className="block text-xs font-bold text-[#111827] mb-1">
                  {lang === 'bn' ? 'প্যাক / সাইজ (EN) *' : 'Pack / Size (EN) *'}
                </label>
                <input
                  id="adm-pack-en"
                  type="text"
                  required
                  maxLength={80}
                  value={packEn}
                  onChange={(e) => setPackEn(e.target.value)}
                  placeholder="e.g. 12-pc Pack (3g × 12)"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:border-[#F97316] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="adm-pack-bn" className="block text-xs font-bold text-[#111827] mb-1">
                  {lang === 'bn' ? 'প্যাক / সাইজ (বাংলা)' : 'Pack / Size (BN)'}
                </label>
                <input
                  id="adm-pack-bn"
                  type="text"
                  maxLength={80}
                  value={packBn}
                  onChange={(e) => setPackBn(e.target.value)}
                  placeholder="যেমন: ১২ পিস প্যাক"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:border-[#F97316] focus:outline-none"
                />
              </div>
            </div>

            {showQuickCat && onQuickCreateCategory && (
              <div className="p-3 rounded-xl bg-orange-50/60 border border-orange-200 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <input
                  type="text"
                  value={quickCatEn}
                  onChange={(e) => setQuickCatEn(e.target.value)}
                  maxLength={50}
                  placeholder={lang === 'bn' ? 'নতুন ক্যাটাগরি (EN)' : 'New category (EN)'}
                  className="flex-1 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs focus:border-[#F97316] focus:outline-none"
                />
                <input
                  type="text"
                  value={quickCatBn}
                  onChange={(e) => setQuickCatBn(e.target.value)}
                  maxLength={50}
                  placeholder={lang === 'bn' ? 'বাংলা নাম (ঐচ্ছিক)' : 'Bangla name (optional)'}
                  className="flex-1 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs focus:border-[#F97316] focus:outline-none"
                />
                <button
                  type="button"
                  disabled={quickCatSaving}
                  onClick={() => void handleQuickAddCategory()}
                  className="px-3.5 py-1.5 rounded-lg bg-[#111827] hover:bg-slate-800 text-white text-xs font-bold disabled:opacity-50 cursor-pointer shrink-0"
                >
                  {quickCatSaving
                    ? '...'
                    : lang === 'bn'
                      ? 'যোগ ও সিলেক্ট'
                      : 'Add & Select'}
                </button>
              </div>
            )}
          </div>

          {/* Pricing, Discount & Stock */}
          <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-slate-200 space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              <div>
                <label htmlFor="adm-buy-price" className="block text-[11px] font-bold text-slate-700 mb-1">
                  {lang === 'bn' ? 'কেনা দাম (৳)' : 'Buy Price (৳)'}
                </label>
                <input
                  id="adm-buy-price"
                  type="number"
                  min={0}
                  max={200000}
                  value={buyPrice}
                  onChange={(e) => setBuyPrice(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white tabular-nums focus:border-[#F97316] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="adm-sell-price" className="block text-[11px] font-bold text-[#111827] mb-1">
                  {lang === 'bn' ? 'বিক্রয় দাম (৳) *' : 'Sell Price (৳) *'}
                </label>
                <input
                  id="adm-sell-price"
                  type="number"
                  min={1}
                  max={200000}
                  required
                  value={sellPrice}
                  onChange={(e) => setSellPrice(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-bold text-[#F97316] bg-white tabular-nums focus:border-[#F97316] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="adm-old-price" className="block text-[11px] font-bold text-slate-700 mb-1">
                  {lang === 'bn' ? 'পূর্বের দাম (৳)' : 'Old Price (৳)'}
                </label>
                <input
                  id="adm-old-price"
                  type="number"
                  min={1}
                  max={300000}
                  value={oldPrice}
                  onChange={(e) => setOldPrice(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white tabular-nums focus:border-[#F97316] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="adm-discount" className="block text-[11px] font-bold text-slate-700 mb-1">
                  {lang === 'bn' ? 'ডিসকাউন্ট %' : 'Discount %'}
                </label>
                <input
                  id="adm-discount"
                  type="number"
                  min={0}
                  max={90}
                  value={currentDiscount}
                  onChange={(e) => handleDiscountInput(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white tabular-nums focus:border-[#F97316] focus:outline-none"
                />
              </div>
              <div className="col-span-2 sm:col-span-1">
                <label htmlFor="adm-stock" className="block text-[11px] font-bold text-slate-700 mb-1">
                  {lang === 'bn' ? 'স্টক সংখ্যা' : 'Stock Qty'}
                </label>
                <input
                  id="adm-stock"
                  type="number"
                  min={0}
                  max={10000}
                  value={stock}
                  onChange={(e) => setStock(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white tabular-nums focus:border-[#F97316] focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/80 text-xs">
              <span className="font-semibold text-slate-600 tabular-nums">
                {lang === 'bn' ? 'প্রতি ইউনিট লাভ:' : 'Unit Margin:'}{' '}
                <strong className={unitMargin >= 0 ? 'text-emerald-700' : 'text-red-600'}>
                  {formatBdt(unitMargin, lang)}
                </strong>{' '}
                · {lang === 'bn' ? 'ছাড়:' : 'Discount:'}{' '}
                <strong className="text-[#F97316]">-{currentDiscount}%</strong>
              </span>

              <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={isFlashSale}
                  onChange={(e) => setIsFlashSale(e.target.checked)}
                  className="w-4 h-4 accent-[#F97316] rounded"
                />
                <span className="inline-flex items-center gap-1 font-bold text-[#111827]">
                  <Zap className="w-3.5 h-3.5 text-[#F97316]" />
                  {lang === 'bn' ? 'ফ্ল্যাশ সেলে দেখান' : 'Feature in Flash Sale'}
                </span>
              </label>
            </div>
          </div>

          {/* Image URL or Upload */}
          <div className="space-y-2">
            <label htmlFor="adm-image-url" className="block text-xs font-bold text-[#111827]">
              {lang === 'bn' ? 'প্রোডাক্টের ছবি (লিংক বা আপলোড)' : 'Product Image (URL or Upload)'}
            </label>
            <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center">
              <input
                id="adm-image-url"
                type="text"
                value={imageUrl.startsWith('data:') ? '[Uploaded Image Ready]' : imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="https://... or upload image file"
                className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:border-[#F97316] focus:outline-none"
              />
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleFileUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 bg-[#F8FAFC] hover:bg-slate-100 text-xs font-bold text-[#111827] cursor-pointer shrink-0"
              >
                <Upload className="w-4 h-4 text-[#F97316]" />
                <span>{lang === 'bn' ? 'ছবি আপলোড' : 'Upload Image'}</span>
              </button>
              {imageUrl && (
                <button
                  type="button"
                  onClick={() => setImageUrl('')}
                  className="px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-500 hover:text-red-600 cursor-pointer shrink-0"
                >
                  {lang === 'bn' ? 'মুছুন' : 'Clear'}
                </button>
              )}
            </div>
            {imageUrl && sanitizeProductImageUrl(imageUrl) && (
              <div className="flex items-center gap-3 p-2.5 rounded-xl bg-[#F8FAFC] border border-slate-200">
                <img
                  src={imageUrl}
                  alt="Product preview"
                  referrerPolicy="no-referrer"
                  className="w-16 h-14 rounded-lg object-cover bg-white border border-slate-200"
                />
                <span className="text-xs text-slate-600 flex items-center gap-1.5">
                  <ImagePlus className="w-4 h-4 text-emerald-600" />
                  {lang === 'bn' ? 'ছবির প্রিভিউ প্রস্তুত' : 'Image preview ready'}
                </span>
              </div>
            )}
          </div>

          {/* Optional Skin Type & Usage Guide */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label htmlFor="adm-skin-type" className="block text-xs font-bold text-slate-700 mb-1">
                {lang === 'bn' ? 'ত্বকের ধরন (ঐচ্ছিক)' : 'Skin Type (Optional)'}
              </label>
              <input
                id="adm-skin-type"
                type="text"
                maxLength={160}
                value={skinTypeEn}
                onChange={(e) => setSkinTypeEn(e.target.value)}
                placeholder="e.g. All skin types, oily & acne-prone"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:border-[#F97316] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="adm-usage" className="block text-xs font-bold text-slate-700 mb-1">
                {lang === 'bn' ? 'ব্যবহারবিধি (ঐচ্ছিক)' : 'Usage Guide (Optional)'}
              </label>
              <input
                id="adm-usage"
                type="text"
                maxLength={400}
                value={usageGuideEn}
                onChange={(e) => setUsageGuideEn(e.target.value)}
                placeholder="e.g. Apply gently morning & night"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:border-[#F97316] focus:outline-none"
              />
            </div>
          </div>

          {/* ERP Catalog Details: SKU, Slug, Reorder Level & Visibility */}
          <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5 space-y-3">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-600">
              {lang === 'bn' ? 'SKU, ভ্যারিয়েন্ট, গ্যালারি ও SEO' : 'SKU, Variants, Gallery & SEO'}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div>
                <label htmlFor="adm-sku" className="block text-[11px] font-bold text-slate-700 mb-1">
                  {lang === 'bn' ? 'প্রোডাক্ট SKU' : 'Product SKU'}
                </label>
                <input
                  id="adm-sku"
                  type="text"
                  maxLength={40}
                  value={sku}
                  onChange={(e) => setSku(e.target.value)}
                  placeholder="APS-SKU-001"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white font-mono focus:border-[#F97316] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="adm-slug" className="block text-[11px] font-bold text-slate-700 mb-1">
                  {lang === 'bn' ? 'URL স্লাগ' : 'URL Slug'}
                </label>
                <input
                  id="adm-slug"
                  type="text"
                  maxLength={80}
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="sakura-sleeping-mask"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white font-mono focus:border-[#F97316] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="adm-reorder" className="block text-[11px] font-bold text-slate-700 mb-1">
                  {lang === 'bn' ? 'রি-অর্ডার লেভেল' : 'Reorder Level'}
                </label>
                <input
                  id="adm-reorder"
                  type="number"
                  min={0}
                  max={500}
                  value={reorderLevel}
                  onChange={(e) => setReorderLevel(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white tabular-nums focus:border-[#F97316] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label htmlFor="adm-sizes" className="block text-[11px] font-bold text-slate-700 mb-1">
                  {lang === 'bn' ? 'সাইজ ভ্যারিয়েন্ট (কমা দিয়ে)' : 'Size Variants (comma separated)'}
                </label>
                <input
                  id="adm-sizes"
                  type="text"
                  value={sizesText}
                  onChange={(e) => setSizesText(e.target.value)}
                  placeholder="50ml, 100ml, Family Pack"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white focus:border-[#F97316] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="adm-colors" className="block text-[11px] font-bold text-slate-700 mb-1">
                  {lang === 'bn' ? 'রঙ / শেড ভ্যারিয়েন্ট (কমা দিয়ে)' : 'Color / Shade Variants (comma separated)'}
                </label>
                <input
                  id="adm-colors"
                  type="text"
                  value={colorsText}
                  onChange={(e) => setColorsText(e.target.value)}
                  placeholder="Natural, Sakura Pink, Rose"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white focus:border-[#F97316] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="adm-gallery" className="block text-[11px] font-bold text-slate-700 mb-1">
                {lang === 'bn' ? 'অতিরিক্ত গ্যালারি ছবির লিংক (প্রতি লাইনে একটি)' : 'Extra Gallery Image URLs (one per line)'}
              </label>
              <textarea
                id="adm-gallery"
                rows={2}
                value={galleryText}
                onChange={(e) => setGalleryText(e.target.value)}
                placeholder="https://example.com/image-2.jpg"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white focus:border-[#F97316] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label htmlFor="adm-seo-title" className="block text-[11px] font-bold text-slate-700 mb-1">
                  {lang === 'bn' ? 'SEO টাইটেল (ঐচ্ছিক)' : 'Product SEO Title (Optional)'}
                </label>
                <input
                  id="adm-seo-title"
                  type="text"
                  maxLength={120}
                  value={seoTitle}
                  onChange={(e) => setSeoTitle(e.target.value)}
                  placeholder="Buy Original Sakura Mask in Bangladesh"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white focus:border-[#F97316] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="adm-seo-desc" className="block text-[11px] font-bold text-slate-700 mb-1">
                  {lang === 'bn' ? 'SEO ডিসক্রিপশন (ঐচ্ছিক)' : 'Product SEO Description (Optional)'}
                </label>
                <input
                  id="adm-seo-desc"
                  type="text"
                  maxLength={200}
                  value={seoDescription}
                  onChange={(e) => setSeoDescription(e.target.value)}
                  placeholder="100% authentic sealed skincare with COD delivery."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white focus:border-[#F97316] focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-1 text-xs">
              <label className="inline-flex items-center gap-1.5 cursor-pointer select-none font-bold text-[#111827]">
                <input
                  type="checkbox"
                  checked={published}
                  onChange={(e) => setPublished(e.target.checked)}
                  className="w-4 h-4 accent-[#F97316] rounded"
                />
                {lang === 'bn' ? 'পাবলিশড (স্টোরে দেখাবে)' : 'Published (Visible)'}
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer select-none font-bold text-[#111827]">
                <input
                  type="checkbox"
                  checked={featured}
                  onChange={(e) => setFeatured(e.target.checked)}
                  className="w-4 h-4 accent-[#F97316] rounded"
                />
                {lang === 'bn' ? 'ফিচার্ড প্রোডাক্ট' : 'Featured Product'}
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer select-none font-bold text-[#111827]">
                <input
                  type="checkbox"
                  checked={bestSeller}
                  onChange={(e) => setBestSeller(e.target.checked)}
                  className="w-4 h-4 accent-[#F97316] rounded"
                />
                {lang === 'bn' ? 'বেস্ট সেলিং' : 'Best Seller'}
              </label>
            </div>
          </div>

          {/* Actions */}
          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs sm:text-sm font-bold text-slate-700 cursor-pointer"
            >
              {lang === 'bn' ? 'বাতিল' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#F97316] hover:bg-[#EA580C] disabled:opacity-60 text-white text-xs sm:text-sm font-extrabold shadow-sm cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>
                {saving
                  ? lang === 'bn'
                    ? 'সেভ হচ্ছে...'
                    : 'Saving...'
                  : editingProduct
                    ? lang === 'bn'
                      ? 'আপডেট করুন'
                      : 'Save Changes'
                    : lang === 'bn'
                      ? 'প্রোডাক্ট যোগ করুন'
                      : 'Add Product'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
