import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Check,
  Download,
  Edit3,
  FolderPlus,
  History,
  Minus,
  Package,
  Plus,
  Search,
  Tag,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import { TRANSLATIONS } from '../../data/translations';
import type {
  CategoryId,
  Language,
  OrderRecord,
  Product,
  StockMovementEntry,
  StoreCategory,
  StoreSettings,
} from '../../types/store';
import { buildProductsCsv, calculateInventoryValuation } from '../../utils/admin';
import { buildProductProfitAndStockReport } from '../../utils/erpEngine';
import {
  formatBdt,
  getCategoryDisplayName,
  getDiscountPercent,
  toLocalizedDigits,
} from '../../utils/commerce';
import { ProductArtwork } from '../ProductArtwork';

interface AdminInventorySectionProps {
  lang: Language;
  products: Product[];
  categories: StoreCategory[];
  orders?: OrderRecord[];
  stockHistory?: StockMovementEntry[];
  settings: StoreSettings;
  onAddProduct: () => void;
  onEditProduct: (product: Product) => void;
  onDeleteProduct: (productId: string) => Promise<void>;
  onQuickStockDelta: (product: Product, delta: number, reason?: StockMovementEntry['reason']) => Promise<void>;
  onToggleFlashSale: (product: Product) => Promise<void>;
  onCreateCategory: (payload: {
    nameEn: string;
    nameBn: string;
    imageUrl?: string;
    descriptionEn?: string;
    descriptionBn?: string;
  }) => Promise<StoreCategory>;
  onUpdateCategory: (
    categoryId: string,
    payload: {
      nameEn: string;
      nameBn: string;
      imageUrl?: string;
      descriptionEn?: string;
      descriptionBn?: string;
    }
  ) => Promise<StoreCategory>;
  onDeleteCategory: (categoryId: string) => Promise<void>;
  onNotify: (message: string) => void;
}

type StockFilterMode = 'all' | 'low' | 'out' | 'flash' | 'unpublished';
type InventorySubTab = 'catalog' | 'history' | 'analytics';

function downloadCsv(csv: string, filename: string): void {
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function AdminInventorySection({
  lang,
  products,
  categories,
  orders = [],
  stockHistory = [],
  settings,
  onAddProduct,
  onEditProduct,
  onDeleteProduct,
  onQuickStockDelta,
  onToggleFlashSale,
  onCreateCategory,
  onUpdateCategory,
  onDeleteCategory,
  onNotify,
}: AdminInventorySectionProps) {
  const [subTab, setSubTab] = useState<InventorySubTab>('catalog');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<CategoryId>('all');
  const [stockFilter, setStockFilter] = useState<StockFilterMode>('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Category Manager state
  const [newCatEn, setNewCatEn] = useState('');
  const [newCatBn, setNewCatBn] = useState('');
  const [newCatImage, setNewCatImage] = useState('');
  const [newCatDescEn, setNewCatDescEn] = useState('');
  const [catSaving, setCatSaving] = useState(false);
  const [catError, setCatError] = useState('');
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [editCatEn, setEditCatEn] = useState('');
  const [editCatBn, setEditCatBn] = useState('');
  const [editCatImage, setEditCatImage] = useState('');
  const [editCatDescEn, setEditCatDescEn] = useState('');
  const [confirmDeleteCatId, setConfirmDeleteCatId] = useState<string | null>(null);

  const valuation = useMemo(
    () => calculateInventoryValuation(products, settings.lowStockThreshold),
    [products, settings.lowStockThreshold]
  );

  const salesStockReport = useMemo(
    () => buildProductProfitAndStockReport(products, orders),
    [products, orders]
  );

  const deadStockItems = useMemo(
    () => salesStockReport.filter((item) => item.isDeadStock),
    [salesStockReport]
  );

  const reorderNeededItems = useMemo(
    () => salesStockReport.filter((item) => item.stock <= item.reorderLevel),
    [salesStockReport]
  );

  const categoryCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of products) {
      map.set(p.category, (map.get(p.category) || 0) + 1);
    }
    return map;
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
      const reorderLvl = p.reorderLevel ?? settings.lowStockThreshold;
      if (stockFilter === 'low' && (p.stock === 0 || p.stock > reorderLvl)) return false;
      if (stockFilter === 'out' && p.stock > 0) return false;
      if (stockFilter === 'flash' && !p.isFlashSale) return false;
      if (stockFilter === 'unpublished' && p.published !== false) return false;
      if (!q) return true;
      return (
        p.name.en.toLowerCase().includes(q) ||
        p.name.bn.toLowerCase().includes(q) ||
        (p.sku || '').toLowerCase().includes(q) ||
        p.packInfo.en.toLowerCase().includes(q)
      );
    });
  }, [products, search, categoryFilter, stockFilter, settings.lowStockThreshold]);

  const handleStockDelta = async (
    product: Product,
    delta: number,
    reason: StockMovementEntry['reason'] = 'manual_adjust'
  ) => {
    setBusyId(product.id);
    try {
      await onQuickStockDelta(product, delta, reason);
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleFlash = async (product: Product) => {
    setBusyId(product.id);
    try {
      await onToggleFlashSale(product);
    } finally {
      setBusyId(null);
    }
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setCatError('');
    if (newCatEn.trim().length < 2) {
      setCatError(
        lang === 'bn'
          ? 'ক্যাটাগরির ইংরেজি নাম কমপক্ষে ২ অক্ষরের হতে হবে।'
          : 'Category name (EN) must be at least 2 characters.'
      );
      return;
    }
    setCatSaving(true);
    try {
      await onCreateCategory({
        nameEn: newCatEn.trim(),
        nameBn: newCatBn.trim() || newCatEn.trim(),
        imageUrl: newCatImage.trim() || undefined,
        descriptionEn: newCatDescEn.trim() || undefined,
        descriptionBn: newCatDescEn.trim() || undefined,
      });
      setNewCatEn('');
      setNewCatBn('');
      setNewCatImage('');
      setNewCatDescEn('');
    } catch (err) {
      setCatError(err instanceof Error ? err.message : 'Failed to create category.');
    } finally {
      setCatSaving(false);
    }
  };

  const handleSaveCategoryEdit = async (categoryId: string) => {
    setCatError('');
    if (editCatEn.trim().length < 2) {
      setCatError(lang === 'bn' ? 'ক্যাটাগরির নাম দিন।' : 'Category name is required.');
      return;
    }
    setCatSaving(true);
    try {
      await onUpdateCategory(categoryId, {
        nameEn: editCatEn.trim(),
        nameBn: editCatBn.trim() || editCatEn.trim(),
        imageUrl: editCatImage.trim() || undefined,
        descriptionEn: editCatDescEn.trim() || undefined,
        descriptionBn: editCatDescEn.trim() || undefined,
      });
      setEditingCatId(null);
    } catch (err) {
      setCatError(err instanceof Error ? err.message : 'Failed to update category.');
    } finally {
      setCatSaving(false);
    }
  };

  const handleConfirmDeleteCategory = async (categoryId: string) => {
    setCatSaving(true);
    try {
      await onDeleteCategory(categoryId);
      if (categoryFilter === categoryId) setCategoryFilter('all');
      setConfirmDeleteCatId(null);
    } catch (err) {
      setCatError(err instanceof Error ? err.message : 'Could not delete category.');
    } finally {
      setCatSaving(false);
    }
  };

  const handleExportCsv = () => {
    const csv = buildProductsCsv(filteredProducts);
    downloadCsv(csv, `ashol-inventory-${new Date().toISOString().slice(0, 10)}.csv`);
    onNotify(
      lang === 'bn'
        ? `${toLocalizedDigits(filteredProducts.length, 'bn')} টি প্রোডাক্ট CSV এক্সপোর্ট হয়েছে`
        : `Exported ${filteredProducts.length} products to CSV`
    );
  };

  const reasonLabel = (reason: StockMovementEntry['reason']) => {
    switch (reason) {
      case 'order_deduct':
        return lang === 'bn' ? 'অর্ডার থেকে বাদ' : 'Order Deducted';
      case 'cancel_restore':
        return lang === 'bn' ? 'বাতিল/রিটার্ন রিস্টোর' : 'Cancel/Return Restored';
      case 'restock':
        return lang === 'bn' ? 'রিস্টক' : 'Restock';
      default:
        return lang === 'bn' ? 'ম্যানুয়াল এডজাস্ট' : 'Manual Adjust';
    }
  };

  return (
    <div className="space-y-5">
      {/* Sub-tab Switcher */}
      <div className="flex flex-wrap items-center gap-2 border-b border-gray-200 pb-3">
        <button
          type="button"
          onClick={() => setSubTab('catalog')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold cursor-pointer ${
            subTab === 'catalog'
              ? 'bg-[#111827] text-white'
              : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
          }`}
        >
          <Package className="w-3.5 h-3.5 text-[#F97316]" />
          {lang === 'bn' ? 'প্রোডাক্ট ও ক্যাটাগরি' : 'Products & Categories'}
        </button>
        <button
          type="button"
          onClick={() => setSubTab('history')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold cursor-pointer ${
            subTab === 'history'
              ? 'bg-[#111827] text-white'
              : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
          }`}
        >
          <History className="w-3.5 h-3.5 text-[#F97316]" />
          {lang === 'bn' ? 'স্টক হিস্ট্রি' : 'Stock History'} ({toLocalizedDigits(stockHistory.length, lang)})
        </button>
        <button
          type="button"
          onClick={() => setSubTab('analytics')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold cursor-pointer ${
            subTab === 'analytics'
              ? 'bg-[#111827] text-white'
              : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
          }`}
        >
          <Award className="w-3.5 h-3.5 text-[#F97316]" />
          {lang === 'bn' ? 'বেস্ট সেলার ও ডেড স্টক' : 'Best Sellers & Dead Stock'}
        </button>
      </div>

      {/* Inventory Valuation KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-500">
            {lang === 'bn' ? 'মোট প্রোডাক্ট (SKU)' : 'Total SKUs'}
          </p>
          <p className="mt-1.5 text-xl font-extrabold text-[#111827] tabular-nums">
            {toLocalizedDigits(valuation.totalSkus, lang)}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-500">
            {lang === 'bn' ? 'মোট স্টক ইউনিট' : 'Total Stock Units'}
          </p>
          <p className="mt-1.5 text-xl font-extrabold text-[#111827] tabular-nums">
            {toLocalizedDigits(valuation.totalUnits, lang)}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-500">
            {lang === 'bn' ? 'মোট ইনভেন্টরি ভ্যালু' : 'Total Inventory Value'}
          </p>
          <p className="mt-1.5 text-xl font-extrabold text-[#111827] tabular-nums">
            {formatBdt(valuation.wholesaleValue, lang)}
          </p>
          <p className="text-[11px] text-gray-500 mt-0.5 tabular-nums">
            {lang === 'bn'
              ? `খুচরা মূল্য: ${formatBdt(valuation.retailValue, lang)}`
              : `Retail value: ${formatBdt(valuation.retailValue, lang)}`}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-500">
            {lang === 'bn' ? 'রি-অর্ডার / ডেড স্টক' : 'Reorder / Dead Stock'}
          </p>
          <p className="mt-1.5 text-xl font-extrabold text-[#EA580C] tabular-nums">
            {toLocalizedDigits(reorderNeededItems.length, lang)} / {toLocalizedDigits(deadStockItems.length, lang)}
          </p>
          <p className="text-[11px] text-gray-500 mt-0.5 tabular-nums">
            {lang === 'bn'
              ? `স্টক শেষ: ${toLocalizedDigits(valuation.outOfStockCount, lang)}`
              : `Out of stock: ${valuation.outOfStockCount}`}
          </p>
        </div>
      </div>

      {subTab === 'history' && (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
            <h2 className="text-sm font-extrabold text-[#111827]">
              {lang === 'bn' ? 'স্টক পরিবর্তনের ইতিহাস' : 'Stock Movement History'}
            </h2>
            <span className="text-xs text-gray-500 tabular-nums">
              {toLocalizedDigits(stockHistory.length, lang)} {lang === 'bn' ? 'টি রেকর্ড' : 'entries'}
            </span>
          </div>
          {stockHistory.length === 0 ? (
            <p className="p-6 text-center text-xs text-gray-500">
              {lang === 'bn'
                ? 'এখনো কোনো স্টক মুভমেন্ট রেকর্ড হয়নি। অর্ডার বা স্টক এডজাস্টমেন্ট করলে এখানে দেখাবে।'
                : 'No stock movements logged yet. Orders, cancellations, and manual adjustments appear here automatically.'}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F8FAFC] border-b border-gray-200 text-[11px] font-semibold uppercase text-gray-500">
                    <th className="py-2.5 px-4">{lang === 'bn' ? 'তারিখ' : 'Date'}</th>
                    <th className="py-2.5 px-3">{lang === 'bn' ? 'প্রোডাক্ট' : 'Product'}</th>
                    <th className="py-2.5 px-3">{lang === 'bn' ? 'কারণ' : 'Reason'}</th>
                    <th className="py-2.5 px-3 text-right">{lang === 'bn' ? 'পরিবর্তন' : 'Delta'}</th>
                    <th className="py-2.5 px-3 text-right">{lang === 'bn' ? 'আগে → পরে' : 'Stock'}</th>
                    <th className="py-2.5 px-4">{lang === 'bn' ? 'নোট' : 'Note'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {stockHistory.slice(0, 80).map((entry) => (
                    <tr key={entry.id} className="hover:bg-[#F8FAFC]">
                      <td className="py-2.5 px-4 text-gray-500 whitespace-nowrap tabular-nums">
                        {new Date(entry.timestampIso).toLocaleString()}
                      </td>
                      <td className="py-2.5 px-3 font-bold text-[#111827]">{entry.productName}</td>
                      <td className="py-2.5 px-3 text-gray-600">{reasonLabel(entry.reason)}</td>
                      <td
                        className={`py-2.5 px-3 text-right font-extrabold tabular-nums ${
                          entry.delta >= 0 ? 'text-emerald-700' : 'text-red-600'
                        }`}
                      >
                        {entry.delta >= 0 ? `+${entry.delta}` : entry.delta}
                      </td>
                      <td className="py-2.5 px-3 text-right text-gray-700 tabular-nums">
                        {entry.previousStock} → <strong>{entry.newStock}</strong>
                      </td>
                      <td className="py-2.5 px-4 text-gray-500 max-w-[220px] truncate">{entry.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {subTab === 'analytics' && (
        <div className="space-y-5">
          {/* Best Selling Products Report */}
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
              <h2 className="text-sm font-extrabold text-[#111827] flex items-center gap-2">
                <Award className="w-4 h-4 text-[#F97316]" />
                {lang === 'bn' ? 'বেস্ট সেলিং ও রি-অর্ডার রিপোর্ট' : 'Best-Selling Products & Reorder Report'}
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F8FAFC] border-b border-gray-200 text-[11px] font-semibold uppercase text-gray-500">
                    <th className="py-2.5 px-4">{lang === 'bn' ? 'প্রোডাক্ট' : 'Product'}</th>
                    <th className="py-2.5 px-3 text-right">{lang === 'bn' ? 'বিক্রিত ইউনিট' : 'Sold Qty'}</th>
                    <th className="py-2.5 px-3 text-right">{lang === 'bn' ? 'বর্তমান স্টক' : 'Stock'}</th>
                    <th className="py-2.5 px-3 text-right">{lang === 'bn' ? 'রি-অর্ডার লেভেল' : 'Reorder Lvl'}</th>
                    <th className="py-2.5 px-3 text-right">{lang === 'bn' ? 'রেভিনিউ' : 'Revenue'}</th>
                    <th className="py-2.5 px-4 text-right">{lang === 'bn' ? 'লাভ' : 'Profit'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {salesStockReport.map((item) => (
                    <tr key={item.productId} className="hover:bg-[#F8FAFC]">
                      <td className="py-2.5 px-4 font-bold text-[#111827]">
                        {lang === 'bn' ? item.nameBn : item.nameEn}
                        {item.stock <= item.reorderLevel && (
                          <span className="ml-2 text-[10px] font-extrabold text-amber-700 uppercase">
                            [{lang === 'bn' ? 'রি-অর্ডার' : 'REORDER'}]
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-right font-extrabold tabular-nums">
                        {toLocalizedDigits(item.soldUnits, lang)}
                      </td>
                      <td
                        className={`py-2.5 px-3 text-right font-bold tabular-nums ${
                          item.stock === 0 ? 'text-red-600' : item.stock <= item.reorderLevel ? 'text-amber-700' : 'text-[#111827]'
                        }`}
                      >
                        {toLocalizedDigits(item.stock, lang)}
                      </td>
                      <td className="py-2.5 px-3 text-right text-gray-500 tabular-nums">
                        {toLocalizedDigits(item.reorderLevel, lang)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-semibold tabular-nums">
                        {formatBdt(item.revenue, lang)}
                      </td>
                      <td className="py-2.5 px-4 text-right font-extrabold text-emerald-700 tabular-nums">
                        {formatBdt(item.profit, lang)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Dead Stock Detection */}
          <div className="bg-white rounded-xl border border-gray-200 p-4 space-y-3">
            <h3 className="text-sm font-extrabold text-[#111827] flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              {lang === 'bn' ? 'ডেড স্টক ডিটেকশন (০ বিক্রি কিন্তু স্টক আছে)' : 'Dead Stock Detection (0 Sold with Active Stock)'}
            </h3>
            {deadStockItems.length === 0 ? (
              <p className="text-xs text-emerald-700 font-semibold">
                {lang === 'bn'
                  ? 'সব স্টকড প্রোডাক্টেই বিক্রি আছে — কোনো ডেড স্টক নেই!'
                  : 'All stocked products have active sales — zero dead stock!'}
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {deadStockItems.map((item) => (
                  <div
                    key={item.productId}
                    className="p-3 rounded-lg border border-amber-200 bg-amber-50/40 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#111827] truncate">
                        {lang === 'bn' ? item.nameBn : item.nameEn}
                      </p>
                      <p className="text-[11px] text-amber-800 tabular-nums">
                        {lang === 'bn' ? 'স্টক:' : 'Stock:'} {toLocalizedDigits(item.stock, lang)} ·{' '}
                        {lang === 'bn' ? 'বিক্রি: ০' : 'Sold: 0'}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {subTab === 'catalog' && (
        <>
          {/* Category Manager Card */}
          <div
            data-testid="admin-category-manager"
            className="bg-white rounded-xl border border-gray-200 p-4 sm:p-5 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-gray-100">
              <div>
                <h2 className="text-sm font-extrabold text-[#111827] flex items-center gap-2">
                  <Tag className="w-4 h-4 text-[#F97316]" />
                  {lang === 'bn' ? 'ক্যাটাগরি ম্যানেজার' : 'Store Categories'}
                </h2>
                <p className="text-xs text-gray-500 mt-0.5">
                  {lang === 'bn'
                    ? 'ক্যাটাগরি, ছবি ও বিবরণ যোগ বা আপডেট করুন'
                    : 'Create, edit, or remove categories with optional image URL and description'}
                </p>
              </div>
              <span className="text-xs font-bold text-gray-500 tabular-nums">
                {toLocalizedDigits(categories.length, lang)}{' '}
                {lang === 'bn' ? 'টি ক্যাটাগরি' : 'categories'}
              </span>
            </div>

            {/* Add Category Form */}
            <form onSubmit={handleAddCategory} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
              <input
                type="text"
                value={newCatEn}
                onChange={(e) => setNewCatEn(e.target.value)}
                maxLength={50}
                data-testid="new-category-en-input"
                placeholder={lang === 'bn' ? 'ক্যাটাগরি (English, যেমন: Lip Care)' : 'New category (EN, e.g., Lip Care)'}
                className="sm:col-span-3 px-3 py-2 rounded-lg border border-gray-300 text-xs focus:outline-none focus:border-[#F97316]"
              />
              <input
                type="text"
                value={newCatBn}
                onChange={(e) => setNewCatBn(e.target.value)}
                maxLength={50}
                data-testid="new-category-bn-input"
                placeholder={lang === 'bn' ? 'বাংলা নাম (ঐচ্ছিক)' : 'Bangla name (optional)'}
                className="sm:col-span-3 px-3 py-2 rounded-lg border border-gray-300 text-xs focus:outline-none focus:border-[#F97316]"
              />
              <input
                type="url"
                value={newCatImage}
                onChange={(e) => setNewCatImage(e.target.value)}
                placeholder={lang === 'bn' ? 'ছবির URL (ঐচ্ছিক)' : 'Image URL (optional)'}
                className="sm:col-span-2 px-3 py-2 rounded-lg border border-gray-300 text-xs focus:outline-none focus:border-[#F97316]"
              />
              <input
                type="text"
                value={newCatDescEn}
                onChange={(e) => setNewCatDescEn(e.target.value)}
                placeholder={lang === 'bn' ? 'সংক্ষিপ্ত বিবরণ' : 'Short description'}
                className="sm:col-span-2 px-3 py-2 rounded-lg border border-gray-300 text-xs focus:outline-none focus:border-[#F97316]"
              />
              <button
                type="submit"
                disabled={catSaving}
                data-testid="add-category-submit-btn"
                className="sm:col-span-2 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#111827] hover:bg-gray-800 text-white text-xs font-bold transition-colors disabled:opacity-50 cursor-pointer"
              >
                <FolderPlus className="w-3.5 h-3.5 text-[#F97316]" />
                <span>{lang === 'bn' ? '+ যোগ' : '+ Add'}</span>
              </button>
            </form>

            {catError && (
              <p className="text-xs font-semibold text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                {catError}
              </p>
            )}

            {/* Existing Categories Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {categories.map((cat) => {
                const count = categoryCounts.get(cat.id) || 0;
                const isEditing = editingCatId === cat.id;

                if (isEditing) {
                  return (
                    <div
                      key={cat.id}
                      className="p-2.5 rounded-lg border border-[#F97316] bg-orange-50/40 space-y-2"
                    >
                      <input
                        type="text"
                        value={editCatEn}
                        onChange={(e) => setEditCatEn(e.target.value)}
                        placeholder="English name"
                        className="w-full px-2.5 py-1.5 rounded border border-gray-300 bg-white text-xs focus:outline-none focus:border-[#F97316]"
                      />
                      <input
                        type="text"
                        value={editCatBn}
                        onChange={(e) => setEditCatBn(e.target.value)}
                        placeholder="বাংলা নাম"
                        className="w-full px-2.5 py-1.5 rounded border border-gray-300 bg-white text-xs focus:outline-none focus:border-[#F97316]"
                      />
                      <input
                        type="url"
                        value={editCatImage}
                        onChange={(e) => setEditCatImage(e.target.value)}
                        placeholder="Image URL (optional)"
                        className="w-full px-2.5 py-1.5 rounded border border-gray-300 bg-white text-xs focus:outline-none focus:border-[#F97316]"
                      />
                      <input
                        type="text"
                        value={editCatDescEn}
                        onChange={(e) => setEditCatDescEn(e.target.value)}
                        placeholder="Category description"
                        className="w-full px-2.5 py-1.5 rounded border border-gray-300 bg-white text-xs focus:outline-none focus:border-[#F97316]"
                      />
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          disabled={catSaving}
                          onClick={() => void handleSaveCategoryEdit(cat.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#F97316] text-white text-[11px] font-bold cursor-pointer"
                        >
                          <Check className="w-3 h-3" />
                          {lang === 'bn' ? 'সেভ' : 'Save'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingCatId(null)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded border border-gray-200 bg-white text-[11px] text-gray-600 cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                          {lang === 'bn' ? 'বাতিল' : 'Cancel'}
                        </button>
                      </div>
                    </div>
                  );
                }

                return (
                  <div
                    key={cat.id}
                    className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg border border-gray-200 bg-[#F8FAFC]"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {cat.imageUrl && (
                        <img
                          src={cat.imageUrl}
                          alt={cat.name.en}
                          referrerPolicy="no-referrer"
                          className="w-8 h-8 rounded object-cover border border-gray-200 shrink-0"
                        />
                      )}
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#111827] truncate">
                          {cat.name[lang] || cat.name.en}
                        </p>
                        <p className="text-[11px] text-gray-500 truncate tabular-nums">
                          {lang === 'bn' ? cat.name.en : cat.name.bn} ·{' '}
                          {toLocalizedDigits(count, lang)} {lang === 'bn' ? 'টি পণ্য' : 'items'}
                        </p>
                        {cat.description?.en && (
                          <p className="text-[10px] text-gray-400 truncate">
                            {cat.description[lang] || cat.description.en}
                          </p>
                        )}
                      </div>
                    </div>

                    {confirmDeleteCatId === cat.id ? (
                      <span className="inline-flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          disabled={catSaving}
                          onClick={() => void handleConfirmDeleteCategory(cat.id)}
                          className="px-2 py-1 rounded bg-red-600 text-white text-[10px] font-bold cursor-pointer"
                        >
                          {lang === 'bn' ? 'মুছুন' : 'Del'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteCatId(null)}
                          className="px-2 py-1 rounded border border-gray-200 bg-white text-[10px] text-gray-600 cursor-pointer"
                        >
                          {lang === 'bn' ? 'না' : 'No'}
                        </button>
                      </span>
                    ) : (
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCatId(cat.id);
                            setEditCatEn(cat.name.en);
                            setEditCatBn(cat.name.bn);
                            setEditCatImage(cat.imageUrl || '');
                            setEditCatDescEn(cat.description?.en || '');
                            setConfirmDeleteCatId(null);
                          }}
                          aria-label={`Edit category ${cat.name.en}`}
                          className="p-1.5 rounded text-gray-500 hover:text-[#111827] hover:bg-white cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={categories.length <= 1}
                          onClick={() => setConfirmDeleteCatId(cat.id)}
                          aria-label={`Delete category ${cat.name.en}`}
                          className="p-1.5 rounded text-gray-400 hover:text-red-600 hover:bg-red-50 disabled:opacity-30 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Filters & Controls */}
          <div className="bg-white rounded-xl border border-gray-200 p-4 flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex-1 min-w-[200px] relative">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={
                  lang === 'bn'
                    ? 'প্রোডাক্টের নাম, SKU বা সাইজ খুঁজুন...'
                    : 'Search products by name, SKU, or pack...'
                }
                className="w-full pl-9 pr-3 py-2 rounded-lg border border-gray-200 text-xs focus:outline-none focus:border-[#F97316]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                aria-label={lang === 'bn' ? 'ক্যাটাগরি' : 'Filter by category'}
                className="px-3 py-2 rounded-lg border border-gray-200 bg-white text-xs font-semibold text-gray-700 focus:outline-none focus:border-[#F97316]"
              >
                <option value="all">{TRANSLATIONS[lang].categories.all}</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name[lang] || cat.name.en}
                  </option>
                ))}
              </select>

              <select
                value={stockFilter}
                onChange={(e) => setStockFilter(e.target.value as StockFilterMode)}
                aria-label={lang === 'bn' ? 'স্টক ফিল্টার' : 'Filter by stock status'}
                className="px-3 py-2 rounded-lg border border-gray-200 bg-white text-xs font-semibold text-gray-700 focus:outline-none focus:border-[#F97316]"
              >
                <option value="all">{lang === 'bn' ? 'সব স্টক' : 'All Stock'}</option>
                <option value="low">{lang === 'bn' ? 'লো স্টক' : 'Low Stock'}</option>
                <option value="out">{lang === 'bn' ? 'স্টক শেষ' : 'Out of Stock'}</option>
                <option value="flash">{lang === 'bn' ? 'ফ্ল্যাশ সেল' : 'Flash Sale'}</option>
                <option value="unpublished">{lang === 'bn' ? 'আনপাবলিশড' : 'Unpublished'}</option>
              </select>

              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-gray-200 hover:bg-gray-50 text-xs font-bold text-[#111827] cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                {lang === 'bn' ? 'CSV' : 'Export CSV'}
              </button>

              <button
                type="button"
                onClick={onAddProduct}
                data-testid="open-add-product-btn"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-bold transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                {lang === 'bn' ? 'নতুন প্রোডাক্ট' : 'Add New Product'}
              </button>
            </div>
          </div>

          {/* Desktop High-Density Table */}
          <div className="hidden lg:block bg-white rounded-xl border border-gray-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F8FAFC] border-b border-gray-200 text-[11px] font-semibold uppercase tracking-wide text-gray-500">
                    <th className="py-3 px-4">{lang === 'bn' ? 'প্রোডাক্ট' : 'Product'}</th>
                    <th className="py-3 px-3 text-right">{lang === 'bn' ? 'ক্রয়' : 'Buy'}</th>
                    <th className="py-3 px-3 text-right">{lang === 'bn' ? 'বিক্রয়' : 'Sell'}</th>
                    <th className="py-3 px-3 text-right">{lang === 'bn' ? 'ইউনিট লাভ' : 'Profit'}</th>
                    <th className="py-3 px-3 text-center">{lang === 'bn' ? 'ফ্ল্যাশ সেল' : 'Flash'}</th>
                    <th className="py-3 px-3 text-center">{lang === 'bn' ? 'স্টক' : 'Stock'}</th>
                    <th className="py-3 px-4 text-right">{lang === 'bn' ? 'অ্যাকশন' : 'Actions'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredProducts.map((product) => {
                    const buy = product.buyPrice ?? Math.round(product.price * 0.62);
                    const unitProfit = product.price - buy;
                    const discountPct = getDiscountPercent(product.price, product.originalPrice);
                    const isBusy = busyId === product.id;
                    const catDisplay = getCategoryDisplayName(
                      product.category,
                      categories,
                      lang,
                      TRANSLATIONS[lang].categories
                    );

                    return (
                      <tr key={product.id} className="hover:bg-[#F8FAFC]">
                        <td className="py-2.5 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-lg border border-gray-200 bg-[#F8FAFC] overflow-hidden shrink-0">
                              <ProductArtwork
                                product={product}
                                lang={lang}
                                className="w-full h-full object-cover"
                              />
                            </div>
                            <div className="min-w-0">
                              <p className="font-bold text-[#111827] truncate max-w-[260px]">
                                {product.name[lang]}
                                {product.published === false && (
                                  <span className="ml-1.5 text-[10px] font-bold text-red-600 uppercase">
                                    [HIDDEN]
                                  </span>
                                )}
                                {product.featured && (
                                  <span className="ml-1.5 text-[10px] font-bold text-indigo-600 uppercase">
                                    [FEAT]
                                  </span>
                                )}
                              </p>
                              <p className="text-[11px] text-gray-500 truncate max-w-[270px]">
                                <span className="font-semibold text-[#EA580C]">{catDisplay}</span>
                                {product.sku ? ` · ${product.sku}` : ''}
                                {' · '}
                                {product.packInfo[lang]}
                                {discountPct > 0 ? ` · -${toLocalizedDigits(discountPct, lang)}%` : ''}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-right text-gray-600 tabular-nums whitespace-nowrap">
                          {formatBdt(buy, lang)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-extrabold text-[#111827] tabular-nums whitespace-nowrap">
                          {formatBdt(product.price, lang)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-bold text-emerald-700 tabular-nums whitespace-nowrap">
                          +{formatBdt(unitProfit, lang)}
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleToggleFlash(product)}
                            className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-bold transition-colors cursor-pointer ${
                              product.isFlashSale
                                ? 'bg-orange-100 text-[#EA580C]'
                                : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                            }`}
                            aria-label={`Toggle flash sale for ${product.name.en}`}
                          >
                            <Zap className="w-3 h-3" />
                            {product.isFlashSale ? (lang === 'bn' ? 'চালু' : 'ON') : lang === 'bn' ? 'বন্ধ' : 'OFF'}
                          </button>
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              type="button"
                              disabled={isBusy || product.stock <= 0}
                              onClick={() => void handleStockDelta(product, -1, 'manual_adjust')}
                              className="w-6 h-6 rounded border border-gray-200 flex items-center justify-center hover:bg-gray-100 disabled:opacity-40 cursor-pointer"
                              aria-label={`Decrease stock for ${product.name.en}`}
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span
                              className={`w-8 text-center font-extrabold tabular-nums ${
                                product.stock === 0
                                  ? 'text-red-600'
                                  : product.stock <= (product.reorderLevel ?? settings.lowStockThreshold)
                                    ? 'text-amber-700'
                                    : 'text-[#111827]'
                              }`}
                            >
                              {toLocalizedDigits(product.stock, lang)}
                            </span>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleStockDelta(product, 1, 'restock')}
                              className="w-6 h-6 rounded border border-gray-200 flex items-center justify-center hover:bg-gray-100 disabled:opacity-40 cursor-pointer"
                              aria-label={`Increase stock for ${product.name.en}`}
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                        </td>
                        <td className="py-2.5 px-4 text-right whitespace-nowrap">
                          {confirmDeleteId === product.id ? (
                            <span className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  void onDeleteProduct(product.id);
                                  setConfirmDeleteId(null);
                                }}
                                className="px-2 py-1 rounded bg-red-600 text-white text-[11px] font-bold cursor-pointer"
                              >
                                {lang === 'bn' ? 'মুছুন' : 'Delete'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-2 py-1 rounded border border-gray-200 text-gray-600 text-[11px] font-semibold cursor-pointer"
                              >
                                {lang === 'bn' ? 'না' : 'Cancel'}
                              </button>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => onEditProduct(product)}
                                className="p-1.5 rounded-lg text-gray-600 hover:text-[#111827] hover:bg-gray-100 cursor-pointer"
                                aria-label={`Edit ${product.name.en}`}
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(product.id)}
                                className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                                aria-label={`Delete ${product.name.en}`}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Cards */}
          <div className="lg:hidden space-y-3">
            {filteredProducts.map((product) => {
              const buy = product.buyPrice ?? Math.round(product.price * 0.62);
              const isBusy = busyId === product.id;
              const catDisplay = getCategoryDisplayName(
                product.category,
                categories,
                lang,
                TRANSLATIONS[lang].categories
              );

              return (
                <div
                  key={`mob-${product.id}`}
                  className="bg-white rounded-xl border border-gray-200 p-3.5 space-y-3"
                >
                  <div className="flex items-start gap-3">
                    <div className="w-12 h-12 rounded-lg border border-gray-200 bg-[#F8FAFC] overflow-hidden shrink-0">
                      <ProductArtwork
                        product={product}
                        lang={lang}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-extrabold text-[#111827] truncate">
                        {product.name[lang]}
                      </p>
                      <p className="text-[11px] text-gray-500">
                        <span className="font-semibold text-[#EA580C]">{catDisplay}</span>
                        {product.sku ? ` · ${product.sku}` : ''} · {product.packInfo[lang]}
                      </p>
                      <p className="text-xs mt-1 tabular-nums">
                        <span className="text-gray-500">
                          {lang === 'bn' ? 'ক্রয়' : 'Buy'} {formatBdt(buy, lang)}
                        </span>
                        {' · '}
                        <strong className="text-[#111827]">
                          {lang === 'bn' ? 'বিক্রয়' : 'Sell'} {formatBdt(product.price, lang)}
                        </strong>
                        {' · '}
                        <span className="font-bold text-emerald-700">
                          +{formatBdt(product.price - buy, lang)}
                        </span>
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-gray-100">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={isBusy || product.stock <= 0}
                        onClick={() => void handleStockDelta(product, -1, 'manual_adjust')}
                        className="w-7 h-7 rounded border border-gray-200 flex items-center justify-center"
                        aria-label="Decrease stock"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="text-xs font-extrabold px-1.5 tabular-nums">
                        {toLocalizedDigits(product.stock, lang)}
                      </span>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleStockDelta(product, 1, 'restock')}
                        className="w-7 h-7 rounded border border-gray-200 flex items-center justify-center"
                        aria-label="Increase stock"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => void handleToggleFlash(product)}
                        className={`px-2 py-1 rounded text-[11px] font-bold ${
                          product.isFlashSale
                            ? 'bg-orange-100 text-[#EA580C]'
                            : 'bg-gray-100 text-gray-500'
                        }`}
                      >
                        Flash
                      </button>
                      <button
                        type="button"
                        onClick={() => onEditProduct(product)}
                        className="px-2.5 py-1 rounded border border-gray-200 text-xs font-bold text-[#111827]"
                      >
                        {lang === 'bn' ? 'এডিট' : 'Edit'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(product.id)}
                        className="p-1.5 rounded text-red-600 hover:bg-red-50"
                        aria-label="Delete product"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  {confirmDeleteId === product.id && (
                    <div className="flex items-center justify-between gap-2 bg-red-50 border border-red-200 rounded-lg px-3 py-2 text-xs">
                      <span className="font-semibold text-red-700">
                        {lang === 'bn' ? 'নিশ্চিতভাবে মুছবেন?' : 'Confirm delete?'}
                      </span>
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            void onDeleteProduct(product.id);
                            setConfirmDeleteId(null);
                          }}
                          className="px-2.5 py-1 rounded bg-red-600 text-white font-bold"
                        >
                          {lang === 'bn' ? 'হ্যাঁ' : 'Yes'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2.5 py-1 rounded bg-white border border-gray-200 text-gray-700 font-semibold"
                        >
                          {lang === 'bn' ? 'না' : 'No'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
