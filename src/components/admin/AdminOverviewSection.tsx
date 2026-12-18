import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Clock,
  Package,
  PackagePlus,
  ShoppingBag,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import type {
  AdminSectionId,
  Language,
  ModeratorPermissions,
  OrderRecord,
  OrderStatus,
  Product,
  StoreSettings,
} from '../../types/store';
import {
  buildRevenueSeries,
  calculateInventoryValuation,
  formatSignedBdt,
  type AdminMetricsSummary,
} from '../../utils/admin';
import { formatBdt, toLocalizedDigits } from '../../utils/commerce';

interface AdminOverviewSectionProps {
  lang: Language;
  orders: OrderRecord[];
  products: Product[];
  metrics: AdminMetricsSummary;
  settings: StoreSettings;
  permissions: ModeratorPermissions;
  onNavigateSection: (section: AdminSectionId) => void;
  onQuickRestock: (product: Product, addQty: number) => Promise<void>;
  onOpenManualOrder: () => void;
}

const STATUS_DOT: Record<OrderStatus, string> = {
  pending: 'bg-amber-500',
  confirmed: 'bg-blue-600',
  shipped: 'bg-indigo-600',
  delivered: 'bg-emerald-600',
  cancelled: 'bg-red-500',
};

const STATUS_LABEL: Record<OrderStatus, { en: string; bn: string }> = {
  pending: { en: 'Pending', bn: 'পেন্ডিং' },
  confirmed: { en: 'Confirmed', bn: 'কনফার্মড' },
  shipped: { en: 'Shipped', bn: 'শিপড' },
  delivered: { en: 'Delivered', bn: 'ডেলিভার্ড' },
  cancelled: { en: 'Cancelled', bn: 'বাতিল' },
};

export function AdminOverviewSection({
  lang,
  orders,
  products,
  metrics,
  settings,
  permissions,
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

  const revenueSeries = useMemo(() => buildRevenueSeries(orders, products, 7), [orders, products]);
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
  const recentOrders = useMemo(() => orders.slice(0, 6), [orders]);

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
      {/* Row 1: Role-Aware Executive KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {canSeeOrderMetrics && (
          <div className="bg-white rounded-xl border border-gray-200 p-4">
            <div className="flex items-center justify-between text-xs font-semibold text-gray-500 uppercase tracking-wide">
              <span>{lang === 'bn' ? 'মোট অর্ডার' : 'Total Orders'}</span>
              <ShoppingBag className="w-4 h-4 text-gray-400" />
            </div>
            <p className="mt-2 text-2xl font-extrabold text-[#111827] tabular-nums">
              {toLocalizedDigits(metrics.totalOrders, lang)}
            </p>
            <p className="mt-1 text-xs text-gray-500 tabular-nums">
              {lang === 'bn'
                ? `${toLocalizedDigits(metrics.deliveredOrdersCount, lang)} ডেলিভার্ড · ${toLocalizedDigits(metrics.activeOrdersCount, lang)} সক্রিয়`
                : `${metrics.deliveredOrdersCount} delivered · ${metrics.activeOrdersCount} active`}
            </p>
          </div>
        )}

        {canSeeOrderMetrics && (
          <div className="bg-white rounded-xl border border-gray-200 p-4">
            <div className="flex items-center justify-between text-xs font-semibold text-gray-500 uppercase tracking-wide">
              <span>{lang === 'bn' ? 'পেন্ডিং COD অর্ডার' : 'Pending COD'}</span>
              <Clock className="w-4 h-4 text-[#F97316]" />
            </div>
            <p className="mt-2 text-2xl font-extrabold text-[#EA580C] tabular-nums">
              {toLocalizedDigits(metrics.pendingOrdersCount, lang)}
            </p>
            <p className="mt-1 text-xs text-gray-500 tabular-nums">
              {lang === 'bn'
                ? `আদায়যোগ্য: ${formatBdt(metrics.pendingCodTotal, lang)}`
                : `Collectible: ${formatBdt(metrics.pendingCodTotal, lang)}`}
            </p>
          </div>
        )}

        {canSeeOrderMetrics && (
          <div className="bg-white rounded-xl border border-gray-200 p-4">
            <div className="flex items-center justify-between text-xs font-semibold text-gray-500 uppercase tracking-wide">
              <span>{lang === 'bn' ? 'মোট পণ্য বিক্রি' : 'Gross Product Sales'}</span>
              <TrendingUp className="w-4 h-4 text-emerald-600" />
            </div>
            <p className="mt-2 text-2xl font-extrabold text-[#111827] tabular-nums">
              {formatBdt(metrics.grossProductSales, lang)}
            </p>
            <p className="mt-1 text-xs text-gray-500 tabular-nums">
              {lang === 'bn'
                ? `ডেলিভারি ফি: ${formatBdt(metrics.totalDeliveryFees, lang)}`
                : `Delivery fees: ${formatBdt(metrics.totalDeliveryFees, lang)}`}
            </p>
          </div>
        )}

        {canFinance ? (
          <div className="bg-[#111827] text-white rounded-xl border border-[#111827] p-4">
            <div className="flex items-center justify-between text-xs font-semibold text-gray-300 uppercase tracking-wide">
              <span>{lang === 'bn' ? 'মোট নেট লাভ' : 'Net Profit'}</span>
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

      {/* Row 2: 7-Day Revenue Chart (Only when Orders or Finance permitted) */}
      {canSeeOrderMetrics && (
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-gray-100">
            <div>
              <h2 className="text-sm font-extrabold text-[#111827] flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-[#F97316]" />
                {canFinance
                  ? lang === 'bn'
                    ? 'গত ৭ দিনের বিক্রি ও আনুমানিক লাভ'
                    : 'Last 7 Days Revenue & Est. Profit'
                  : lang === 'bn'
                    ? 'গত ৭ দিনের বিক্রি'
                    : 'Last 7 Days Sales'}
              </h2>
              <p className="text-xs text-gray-500 mt-0.5">
                {lang === 'bn'
                  ? 'যেকোনো দিনের বারে ক্লিক করে বিস্তারিত দেখুন'
                  : 'Click or hover any day column for daily breakdown'}
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-gray-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#F97316]" />
                {lang === 'bn' ? 'বিক্রি' : 'Revenue'}
              </span>
              {canFinance && (
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-[#111827]" />
                  {lang === 'bn' ? 'লাভ' : 'Est. Profit'}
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
                  {lang === 'bn' ? 'বিক্রি:' : 'Revenue:'}{' '}
                  <strong className="text-[#EA580C]">{formatBdt(activeDay.revenue, lang)}</strong>
                </span>
                {canFinance && (
                  <span className="text-gray-600">
                    {lang === 'bn' ? 'আনুমানিক লাভ:' : 'Est. Profit:'}{' '}
                    <strong className="text-[#111827]">
                      {formatSignedBdt(activeDay.profit, lang)}
                    </strong>
                  </span>
                )}
              </div>
            </div>
          )}

          <div className="mt-5 h-48 flex items-end justify-between gap-2 sm:gap-3 border-b border-gray-200 pb-2 px-1">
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
                  className={`flex-1 h-full flex flex-col items-center justify-end gap-1.5 rounded-t-lg px-1 pt-2 transition-colors ${
                    isSelected ? 'bg-orange-50/70' : 'hover:bg-gray-50'
                  }`}
                  aria-label={`${point.label}: Revenue ${point.revenue}`}
                >
                  <div className="w-full flex-1 flex items-end justify-center gap-1 sm:gap-2">
                    <div
                      className="w-4 sm:w-6 rounded-t bg-[#F97316] transition-all duration-300"
                      style={{ height: `${revPct}%` }}
                    />
                    {canFinance && (
                      <div
                        className="w-4 sm:w-6 rounded-t bg-[#111827] transition-all duration-300"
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
      )}

      {/* Row 3: Low-Stock Alerts + Recent Orders Table */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Low-Stock Alerts (Visible when Products permitted) */}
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
                  {canFinance &&
                    (lang === 'bn'
                      ? ` · স্টক মূল্য ${formatBdt(inventoryVal.wholesaleValue, lang)}`
                      : ` · Stock cost ${formatBdt(inventoryVal.wholesaleValue, lang)}`)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigateSection('products')}
                className="text-xs font-bold text-[#EA580C] hover:underline shrink-0"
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
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-gray-200 hover:border-[#F97316] hover:text-[#EA580C] text-[11px] font-bold text-[#111827] bg-white transition-colors shrink-0 disabled:opacity-50"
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

        {/* Recent Orders Table (Visible when Orders permitted) */}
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
                className="inline-flex items-center gap-1 text-xs font-bold text-[#EA580C] hover:underline"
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
                  className="mt-3 px-3.5 py-2 rounded-lg bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-bold transition-colors"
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
                    {recentOrders.map((order) => (
                      <tr key={order.orderId} className="hover:bg-[#F8FAFC]">
                        <td className="py-2.5 pr-3 font-mono font-bold text-[#111827] whitespace-nowrap">
                          {order.orderId}
                        </td>
                        <td className="py-2.5 pr-3">
                          <div className="font-semibold text-[#111827] truncate max-w-[160px]">
                            {order.customerName}
                          </div>
                          <div className="text-[11px] text-gray-500 tabular-nums">
                            {order.phone} ·{' '}
                            {order.deliveryZone === 'brahmanbaria'
                              ? lang === 'bn'
                                ? 'ব্রাহ্মণবাড়িয়া'
                                : 'Brahmanbaria'
                              : lang === 'bn'
                                ? 'বাইরে'
                                : 'Outside'}
                          </div>
                        </td>
                        <td className="py-2.5 pr-3 whitespace-nowrap">
                          <span className="inline-flex items-center gap-1.5 font-semibold text-gray-700">
                            <span className={`w-2 h-2 rounded-full ${STATUS_DOT[order.status]}`} />
                            {STATUS_LABEL[order.status][lang]}
                          </span>
                        </td>
                        <td className="py-2.5 text-right font-extrabold text-[#111827] tabular-nums whitespace-nowrap">
                          {formatBdt(order.total, lang)}
                        </td>
                      </tr>
                    ))}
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
