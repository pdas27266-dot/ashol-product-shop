import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Bell,
  Calendar,
  Clock,
  Package,
  PackagePlus,
  ShoppingBag,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import type {
  AdminNotificationItem,
  AdminSectionId,
  Language,
  ModeratorPermissions,
  OrderRecord,
  Product,
  StoreSettings,
} from '../../types/store';
import {
  buildRevenueSeries,
  calculateInventoryValuation,
  formatSignedBdt,
  type AdminMetricsSummary,
} from '../../utils/admin';
import { buildPeriodSalesSummary, CORE_ORDER_STATUS_DEFS } from '../../utils/erpEngine';
import { formatBdt, toLocalizedDigits } from '../../utils/commerce';

interface AdminOverviewSectionProps {
  lang: Language;
  orders: OrderRecord[];
  products: Product[];
  metrics: AdminMetricsSummary;
  settings: StoreSettings;
  permissions: ModeratorPermissions;
  notifications?: AdminNotificationItem[];
  pendingReviewsCount?: number;
  incompleteOrdersCount?: number;
  onMarkAllNotificationsRead?: () => void;
  onNavigateSection: (section: AdminSectionId) => void;
  onQuickRestock: (product: Product, addQty: number) => Promise<void>;
  onOpenManualOrder: () => void;
}

const COLOR_TO_DOT: Record<string, string> = {
  amber: 'bg-amber-500',
  blue: 'bg-blue-600',
  orange: 'bg-orange-500',
  purple: 'bg-indigo-600',
  emerald: 'bg-emerald-600',
  red: 'bg-red-500',
  slate: 'bg-slate-500',
};

export function AdminOverviewSection({
  lang,
  orders,
  products,
  metrics,
  settings,
  permissions,
  notifications = [],
  pendingReviewsCount = 0,
  incompleteOrdersCount = 0,
  onMarkAllNotificationsRead,
  onNavigateSection,
  onQuickRestock,
  onOpenManualOrder,
}: AdminOverviewSectionProps) {
  const [selectedDayIdx, setSelectedDayIdx] = useState<number>(6);
  const [restockingId, setRestockingId] = useState<string | null>(null);

  const canOrders = permissions.manageOrders;
  const canProducts = permissions.manageProducts;
  const canFinance = permissions.viewFinance;
  const canSeeOrderMetrics = canOrders || canFinance;

  const activeOrders = useMemo(() => orders.filter((o) => !o.deletedAtIso), [orders]);
  const revenueSeries = useMemo(
    () => buildRevenueSeries(activeOrders, products, 7),
    [activeOrders, products]
  );
  const periodSummary = useMemo(
    () => buildPeriodSalesSummary(activeOrders, products),
    [activeOrders, products]
  );
  const inventoryVal = useMemo(
    () => calculateInventoryValuation(products, settings.lowStockThreshold),
    [products, settings.lowStockThreshold]
  );

  const maxChartVal = useMemo(() => {
    return Math.max(
      ...revenueSeries.map((pt) =>
        canFinance ? Math.max(pt.revenue, Math.abs(pt.profit)) : pt.revenue
      ),
      100
    );
  }, [revenueSeries, canFinance]);

  const activeDay = revenueSeries[Math.min(selectedDayIdx, revenueSeries.length - 1)];
  const recentOrders = useMemo(() => activeOrders.slice(0, 6), [activeOrders]);
  const unreadNotifs = useMemo(() => notifications.filter((n) => !n.read), [notifications]);

  const statusMeta = (status: string) => {
    const all = [...CORE_ORDER_STATUS_DEFS, ...(settings.customOrderStatuses || [])];
    const found = all.find((s) => s.id === status);
    return {
      label: found ? (lang === 'bn' ? found.labelBn : found.labelEn) : status,
      dot: COLOR_TO_DOT[found?.color || 'slate'] || 'bg-slate-500',
    };
  };

  const handleQuickRestock = async (product: Product) => {
    setRestockingId(product.id);
    try {
      await onQuickRestock(product, 10);
    } finally {
      setRestockingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Row 1: Executive KPI Strip (Total, Today, Monthly, Profit) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {canSeeOrderMetrics && (
          <div className="bg-white rounded-xl border border-gray-200 p-4">
            <div className="flex items-center justify-between text-xs font-semibold text-gray-500 uppercase tracking-wide">
              <span>{lang === 'bn' ? 'আজকের অর্ডার ও বিক্রি' : "Today's Orders & Sales"}</span>
              <Calendar className="w-4 h-4 text-[#F97316]" />
            </div>
            <p className="mt-2 text-2xl font-extrabold text-[#111827] tabular-nums">
              {formatBdt(periodSummary.todaySales, lang)}
            </p>
            <p className="mt-1 text-xs text-gray-500 tabular-nums">
              {lang === 'bn'
                ? `${toLocalizedDigits(periodSummary.todayOrders, lang)} অর্ডার আজ · মোট ${toLocalizedDigits(metrics.totalOrders, lang)}`
                : `${periodSummary.todayOrders} orders today · ${metrics.totalOrders} total`}
            </p>
          </div>
        )}

        {canSeeOrderMetrics && (
          <div className="bg-white rounded-xl border border-gray-200 p-4">
            <div className="flex items-center justify-between text-xs font-semibold text-gray-500 uppercase tracking-wide">
              <span>{lang === 'bn' ? 'মাসিক বিক্রি (এই মাস)' : 'Monthly Sales'}</span>
              <TrendingUp className="w-4 h-4 text-emerald-600" />
            </div>
            <p className="mt-2 text-2xl font-extrabold text-[#111827] tabular-nums">
              {formatBdt(periodSummary.monthSales, lang)}
            </p>
            <p className="mt-1 text-xs text-gray-500 tabular-nums">
              {lang === 'bn'
                ? `${toLocalizedDigits(periodSummary.monthOrders, lang)} অর্ডার · মোট রেভিনিউ ${formatBdt(metrics.grossProductSales, lang)}`
                : `${periodSummary.monthOrders} orders · Total rev ${formatBdt(metrics.grossProductSales, lang)}`}
            </p>
          </div>
        )}

        {canSeeOrderMetrics && (
          <div className="bg-white rounded-xl border border-gray-200 p-4">
            <div className="flex items-center justify-between text-xs font-semibold text-gray-500 uppercase tracking-wide">
              <span>{lang === 'bn' ? 'পেন্ডিং / ডেলিভার্ড / বাতিল' : 'Order Pipeline'}</span>
              <Clock className="w-4 h-4 text-[#F97316]" />
            </div>
            <p className="mt-2 text-2xl font-extrabold text-[#EA580C] tabular-nums">
              {toLocalizedDigits(metrics.pendingOrdersCount, lang)}{' '}
              <span className="text-xs font-bold text-gray-500">
                {lang === 'bn' ? 'পেন্ডিং' : 'pending'}
              </span>
            </p>
            <p className="mt-1 text-xs text-gray-500 tabular-nums">
              {lang === 'bn'
                ? `ডেলিভার্ড: ${toLocalizedDigits(metrics.deliveredOrdersCount, lang)} · বাতিল: ${toLocalizedDigits(metrics.cancelledOrdersCount, lang)}`
                : `Delivered: ${metrics.deliveredOrdersCount} · Cancelled: ${metrics.cancelledOrdersCount}`}
            </p>
          </div>
        )}

        {canFinance ? (
          <div className="bg-[#111827] text-white rounded-xl border border-[#111827] p-4">
            <div className="flex items-center justify-between text-xs font-semibold text-gray-300 uppercase tracking-wide">
              <span>{lang === 'bn' ? 'মোট নেট লাভ' : 'Total Net Profit'}</span>
              <Wallet className="w-4 h-4 text-[#F97316]" />
            </div>
            <p
              className={`mt-2 text-2xl font-extrabold tabular-nums ${
                metrics.netProfit >= 0 ? 'text-white' : 'text-red-400'
              }`}
            >
              {formatSignedBdt(metrics.netProfit, lang)}
            </p>
            <p className="mt-1 text-xs text-orange-300 font-semibold tabular-nums">
              {lang === 'bn'
                ? `মার্জিন: ${toLocalizedDigits(metrics.profitMarginPercent, lang)}% · খরচ: ${formatBdt(metrics.extraExpenses, lang)}`
                : `Margin: ${metrics.profitMarginPercent}% · Expenses: ${formatBdt(metrics.extraExpenses, lang)}`}
            </p>
          </div>
        ) : (
          <div className="bg-white rounded-xl border border-gray-200 p-4">
            <div className="flex items-center justify-between text-xs font-semibold text-gray-500 uppercase tracking-wide">
              <span>{lang === 'bn' ? 'মোট প্রোডাক্ট' : 'Catalog Products'}</span>
              <Package className="w-4 h-4 text-[#F97316]" />
            </div>
            <p className="mt-2 text-2xl font-extrabold text-[#111827] tabular-nums">
              {toLocalizedDigits(products.length, lang)}
            </p>
            <p className="mt-1 text-xs text-gray-500 tabular-nums">
              {lang === 'bn'
                ? `লো-স্টক: ${toLocalizedDigits(inventoryVal.lowStockProducts.length, lang)} টি`
                : `Low stock: ${inventoryVal.lowStockProducts.length} items`}
            </p>
          </div>
        )}
      </div>

      {/* Actionable Operational Alerts Bar */}
      {(pendingReviewsCount > 0 || incompleteOrdersCount > 0 || unreadNotifs.length > 0) && (
        <div className="bg-white rounded-xl border border-gray-200 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-4 text-xs">
            <span className="inline-flex items-center gap-1.5 font-extrabold text-[#111827]">
              <Bell className="w-4 h-4 text-[#F97316]" />
              {lang === 'bn' ? 'নোটিফিকেশন সেন্টার' : 'Notifications'}
            </span>
            {incompleteOrdersCount > 0 && canOrders && (
              <button
                type="button"
                onClick={() => onNavigateSection('incomplete')}
                className="font-bold text-[#EA580C] hover:underline cursor-pointer"
              >
                {lang === 'bn'
                  ? `${toLocalizedDigits(incompleteOrdersCount, lang)}টি অসম্পূর্ণ অর্ডার ফলো-আপ করুন →`
                  : `${incompleteOrdersCount} incomplete orders to follow up →`}
              </button>
            )}
            {pendingReviewsCount > 0 && canProducts && (
              <button
                type="button"
                onClick={() => onNavigateSection('reviews')}
                className="font-bold text-blue-700 hover:underline cursor-pointer"
              >
                {lang === 'bn'
                  ? `${toLocalizedDigits(pendingReviewsCount, lang)}টি নতুন রিভিউ অপেক্ষমাণ →`
                  : `${pendingReviewsCount} new review(s) pending approval →`}
              </button>
            )}
            {unreadNotifs.slice(0, 2).map((n) => (
              <span key={n.id} className="text-gray-600">
                • <strong className="text-[#111827]">{n.title}:</strong> {n.detail}
              </span>
            ))}
          </div>
          {unreadNotifs.length > 0 && onMarkAllNotificationsRead && (
            <button
              type="button"
              onClick={onMarkAllNotificationsRead}
              className="text-xs font-bold text-gray-500 hover:text-[#111827] cursor-pointer"
            >
              {lang === 'bn' ? 'সব পড়া হয়েছে' : 'Mark all read'}
            </button>
          )}
        </div>
      )}

      {/* Row 2: 7-Day Revenue Chart + Monthly Sales Summary */}
      {canSeeOrderMetrics && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-8 bg-white rounded-xl border border-gray-200 p-5">
            <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-gray-100">
              <div>
                <h2 className="text-sm font-extrabold text-[#111827] flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-[#F97316]" />
                  {canFinance
                    ? lang === 'bn'
                      ? 'গত ৭ দিনের বিক্রি ও আনুমানিক লাভ'
                      : 'Last 7 Days Sales & Est. Profit'
                    : lang === 'bn'
                      ? 'গত ৭ দিনের বিক্রি'
                      : 'Last 7 Days Sales'}
                </h2>
              </div>
              <div className="flex items-center gap-4 text-xs text-gray-600">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-[#F97316]" />
                  {lang === 'bn' ? 'বিক্রি' : 'Sales'}
                </span>
                {canFinance && (
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm bg-[#111827]" />
                    {lang === 'bn' ? 'লাভ' : 'Profit'}
                  </span>
                )}
              </div>
            </div>

            {activeDay && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs bg-[#F8FAFC] border border-gray-100 rounded-lg px-3 py-2">
                <span className="font-bold text-[#111827]">{activeDay.label}</span>
                <div className="flex flex-wrap items-center gap-4 tabular-nums">
                  <span className="text-gray-600">
                    {lang === 'bn' ? 'অর্ডার:' : 'Orders:'}{' '}
                    <strong className="text-[#111827]">
                      {toLocalizedDigits(activeDay.ordersCount, lang)}
                    </strong>
                  </span>
                  <span className="text-gray-600">
                    {lang === 'bn' ? 'বিক্রি:' : 'Sales:'}{' '}
                    <strong className="text-[#EA580C]">{formatBdt(activeDay.revenue, lang)}</strong>
                  </span>
                  {canFinance && (
                    <span className="text-gray-600">
                      {lang === 'bn' ? 'লাভ:' : 'Profit:'}{' '}
                      <strong className="text-[#111827]">
                        {formatSignedBdt(activeDay.profit, lang)}
                      </strong>
                    </span>
                  )}
                </div>
              </div>
            )}

            <div className="mt-5 h-44 flex items-end justify-between gap-2 sm:gap-3 border-b border-gray-200 pb-2 px-1">
              {revenueSeries.map((point, idx) => {
                const revPct = Math.max(
                  point.revenue > 0 ? 6 : 2,
                  Math.round((point.revenue / maxChartVal) * 100)
                );
                const profPct = Math.max(
                  point.profit > 0 ? 6 : 2,
                  Math.round((Math.max(0, point.profit) / maxChartVal) * 100)
                );
                const isSelected = idx === selectedDayIdx;

                return (
                  <button
                    key={point.dateKey}
                    type="button"
                    onClick={() => setSelectedDayIdx(idx)}
                    onMouseEnter={() => setSelectedDayIdx(idx)}
                    className={`flex-1 h-full flex flex-col items-center justify-end gap-1.5 rounded-t-lg px-1 pt-2 transition-colors cursor-pointer ${
                      isSelected ? 'bg-orange-50/70' : 'hover:bg-gray-50'
                    }`}
                    aria-label={`${point.label}: Revenue ${point.revenue}`}
                  >
                    <div className="w-full flex-1 flex items-end justify-center gap-1 sm:gap-2">
                      <div
                        className="w-4 sm:w-5 rounded-t bg-[#F97316] transition-all duration-300"
                        style={{ height: `${revPct}%` }}
                      />
                      {canFinance && (
                        <div
                          className="w-4 sm:w-5 rounded-t bg-[#111827] transition-all duration-300"
                          style={{ height: `${profPct}%` }}
                        />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
            <div className="mt-2 flex items-center justify-between gap-2 sm:gap-3 px-1">
              {revenueSeries.map((point, idx) => (
                <div
                  key={`lbl-${point.dateKey}`}
                  className={`flex-1 text-center text-[11px] truncate ${
                    idx === selectedDayIdx ? 'font-bold text-[#EA580C]' : 'text-gray-500'
                  }`}
                >
                  {point.label}
                </div>
              ))}
            </div>
          </div>

          {/* 6-Month Sales Report */}
          <div className="lg:col-span-4 bg-white rounded-xl border border-gray-200 p-5">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <h2 className="text-sm font-extrabold text-[#111827] flex items-center gap-1.5">
                <ShoppingBag className="w-4 h-4 text-[#F97316]" />
                {lang === 'bn' ? 'মাসিক বিক্রয় রিপোর্ট' : 'Monthly Sales Report'}
              </h2>
            </div>
            <div className="divide-y divide-gray-100 mt-2 text-xs">
              {periodSummary.monthlySeries.map((m) => (
                <div key={m.monthKey} className="py-2.5 flex items-center justify-between gap-2 tabular-nums">
                  <div>
                    <p className="font-bold text-[#111827]">{m.label}</p>
                    <p className="text-[11px] text-gray-500">
                      {toLocalizedDigits(m.orders, lang)} {lang === 'bn' ? 'অর্ডার' : 'orders'}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-extrabold text-[#111827]">{formatBdt(m.sales, lang)}</p>
                    {canFinance && (
                      <p className="text-[11px] font-semibold text-emerald-700">
                        {formatSignedBdt(m.profit, lang)}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Row 3: Low-Stock Alerts + Recent Orders Table */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {canProducts && (
          <div
            className={`${
              canOrders ? 'lg:col-span-5' : 'lg:col-span-12'
            } bg-white rounded-xl border border-gray-200 p-5`}
          >
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div>
                <h2 className="text-sm font-extrabold text-[#111827] flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-[#F97316]" />
                  {lang === 'bn' ? 'লো-স্টক সতর্কতা' : 'Low-Stock Alerts'}
                </h2>
                <p className="text-xs text-gray-500 mt-0.5 tabular-nums">
                  {lang === 'bn'
                    ? `থ্রেশহোল্ড: ≤ ${toLocalizedDigits(settings.lowStockThreshold, lang)} পিস`
                    : `Threshold: ≤ ${settings.lowStockThreshold} units`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigateSection('products')}
                className="text-xs font-bold text-[#EA580C] hover:underline shrink-0 cursor-pointer"
              >
                {lang === 'bn' ? 'সব পণ্য' : 'Inventory'}
              </button>
            </div>

            {inventoryVal.lowStockProducts.length === 0 ? (
              <div className="py-8 text-center text-xs text-emerald-700 font-semibold">
                {lang === 'bn'
                  ? 'সব প্রোডাক্টের স্টক পর্যাপ্ত রয়েছে।'
                  : 'All products are comfortably above the low-stock threshold.'}
              </div>
            ) : (
              <div className="divide-y divide-gray-100 mt-1">
                {inventoryVal.lowStockProducts.slice(0, 6).map((product) => (
                  <div
                    key={product.id}
                    className="py-2.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#111827] truncate">
                        {product.name[lang]}
                      </p>
                      <p className="text-[11px] text-gray-500 tabular-nums">
                        {product.packInfo[lang]} ·{' '}
                        <span
                          className={
                            product.stock === 0
                              ? 'font-bold text-red-600'
                              : 'font-bold text-amber-700'
                          }
                        >
                          {product.stock === 0
                            ? lang === 'bn'
                              ? 'স্টক শেষ'
                              : 'Out of stock'
                            : lang === 'bn'
                              ? `বাকি ${toLocalizedDigits(product.stock, lang)} পিস`
                              : `${product.stock} left`}
                        </span>
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={restockingId === product.id}
                      onClick={() => void handleQuickRestock(product)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-gray-200 hover:border-[#F97316] hover:text-[#EA580C] text-[11px] font-bold text-[#111827] bg-white transition-colors shrink-0 disabled:opacity-50 cursor-pointer"
                    >
                      <PackagePlus className="w-3.5 h-3.5" />
                      {restockingId === product.id
                        ? '...'
                        : lang === 'bn'
                          ? '+১০ স্টক'
                          : '+10 Stock'}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {canOrders && (
          <div
            className={`${
              canProducts ? 'lg:col-span-7' : 'lg:col-span-12'
            } bg-white rounded-xl border border-gray-200 p-5`}
          >
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div>
                <h2 className="text-sm font-extrabold text-[#111827]">
                  {lang === 'bn' ? 'সাম্প্রতিক অর্ডারসমূহ' : 'Recent Orders'}
                </h2>
                <p className="text-xs text-gray-500 mt-0.5">
                  {lang === 'bn' ? 'সর্বশেষ COD অর্ডারের অবস্থা' : 'Latest incoming COD orders'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigateSection('orders')}
                className="inline-flex items-center gap-1 text-xs font-bold text-[#EA580C] hover:underline cursor-pointer"
              >
                {lang === 'bn' ? 'সব অর্ডার দেখুন' : 'View All Orders'}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {recentOrders.length === 0 ? (
              <div className="py-10 text-center">
                <p className="text-xs text-gray-500">
                  {lang === 'bn' ? 'এখনও কোনো অর্ডার নেই।' : 'No orders recorded yet.'}
                </p>
                <button
                  type="button"
                  onClick={onOpenManualOrder}
                  className="mt-3 px-3.5 py-2 rounded-lg bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-bold transition-colors cursor-pointer"
                >
                  {lang === 'bn' ? '+ ম্যানুয়াল অর্ডার তৈরি করুন' : '+ Create Manual COD Order'}
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto mt-2">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-gray-200 text-[11px] font-semibold uppercase tracking-wide text-gray-500">
                      <th className="py-2 pr-3">{lang === 'bn' ? 'অর্ডার' : 'Order'}</th>
                      <th className="py-2 pr-3">{lang === 'bn' ? 'কাস্টমার' : 'Customer'}</th>
                      <th className="py-2 pr-3">{lang === 'bn' ? 'স্ট্যাটাস' : 'Status'}</th>
                      <th className="py-2 text-right">{lang === 'bn' ? 'মোট COD' : 'Total'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 text-xs">
                    {recentOrders.map((order) => {
                      const meta = statusMeta(order.status);
                      return (
                        <tr key={order.orderId} className="hover:bg-[#F8FAFC]">
                          <td className="py-2.5 pr-3 font-mono font-bold text-[#111827] whitespace-nowrap">
                            {order.orderId}
                          </td>
                          <td className="py-2.5 pr-3">
                            <div className="font-semibold text-[#111827] truncate max-w-[160px]">
                              {order.customerName}
                            </div>
                            <div className="text-[11px] text-gray-500 tabular-nums">
                              {order.phone}
                            </div>
                          </td>
                          <td className="py-2.5 pr-3 whitespace-nowrap">
                            <span className="inline-flex items-center gap-1.5 font-semibold text-gray-700">
                              <span className={`w-2 h-2 rounded-full ${meta.dot}`} />
                              {meta.label}
                            </span>
                          </td>
                          <td className="py-2.5 text-right font-extrabold text-[#111827] tabular-nums whitespace-nowrap">
                            {formatBdt(order.total, lang)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
