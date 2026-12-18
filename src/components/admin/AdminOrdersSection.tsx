import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  CheckSquare,
  Copy,
  Download,
  MessageCircle,
  Plus,
  Printer,
  Search,
  Square,
} from 'lucide-react';
import type { DeliveryZone, Language, OrderRecord, OrderStatus } from '../../types/store';
import {
  buildAdminOrderCopyText,
  buildAdminWhatsAppOrderUrl,
  buildOrdersCsv,
} from '../../utils/admin';
import { formatBdt, toLocalizedDigits } from '../../utils/commerce';

interface AdminOrdersSectionProps {
  lang: Language;
  orders: OrderRecord[];
  initialSearchQuery?: string;
  onClearInitialSearch?: () => void;
  onUpdateOrderStatus: (orderId: string, status: OrderStatus) => Promise<void>;
  onBulkUpdateStatus: (orderIds: string[], status: OrderStatus) => Promise<void>;
  onOpenManualOrder: () => void;
  onOpenParcelSlip: (order: OrderRecord) => void;
  onNotify: (message: string) => void;
}

const ORDER_STATUS_LIST: { id: OrderStatus; en: string; bn: string }[] = [
  { id: 'pending', en: 'Pending', bn: 'পেন্ডিং' },
  { id: 'confirmed', en: 'Confirmed', bn: 'কনফার্মড' },
  { id: 'shipped', en: 'Shipped', bn: 'শিপড' },
  { id: 'delivered', en: 'Delivered', bn: 'ডেলিভার্ড' },
  { id: 'cancelled', en: 'Cancelled', bn: 'বাতিল' },
];

const STATUS_DOT: Record<OrderStatus, string> = {
  pending: 'bg-amber-500',
  confirmed: 'bg-blue-600',
  shipped: 'bg-indigo-600',
  delivered: 'bg-emerald-600',
  cancelled: 'bg-red-500',
};

function triggerCsvDownload(csvContent: string, filename: string): void {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function AdminOrdersSection({
  lang,
  orders,
  initialSearchQuery = '',
  onClearInitialSearch,
  onUpdateOrderStatus,
  onBulkUpdateStatus,
  onOpenManualOrder,
  onOpenParcelSlip,
  onNotify,
}: AdminOrdersSectionProps) {
  const [search, setSearch] = useState(initialSearchQuery);
  const [statusFilter, setStatusFilter] = useState<OrderStatus | 'all'>('all');
  const [zoneFilter, setZoneFilter] = useState<DeliveryZone | 'all'>('all');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    if (initialSearchQuery) {
      setSearch(initialSearchQuery);
      onClearInitialSearch?.();
    }
  }, [initialSearchQuery, onClearInitialSearch]);

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (statusFilter !== 'all' && o.status !== statusFilter) return false;
      if (zoneFilter !== 'all' && o.deliveryZone !== zoneFilter) return false;
      if (!q) return true;
      return (
        o.orderId.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.phone.toLowerCase().includes(q) ||
        o.address.toLowerCase().includes(q)
      );
    });
  }, [orders, search, statusFilter, zoneFilter]);

  const allVisibleSelected =
    filteredOrders.length > 0 && filteredOrders.every((o) => selectedIds.includes(o.orderId));

  const toggleSelectAll = () => {
    if (allVisibleSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredOrders.map((o) => o.orderId));
    }
  };

  const toggleSelectOne = (orderId: string) => {
    setSelectedIds((prev) =>
      prev.includes(orderId) ? prev.filter((id) => id !== orderId) : [...prev, orderId]
    );
  };

  const handleStatusChange = async (orderId: string, nextStatus: OrderStatus) => {
    setUpdatingId(orderId);
    try {
      await onUpdateOrderStatus(orderId, nextStatus);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleBulkAction = async (status: OrderStatus) => {
    if (selectedIds.length === 0) return;
    setBulkBusy(true);
    try {
      await onBulkUpdateStatus(selectedIds, status);
      setSelectedIds([]);
    } finally {
      setBulkBusy(false);
    }
  };

  const handleCopySummary = async (order: OrderRecord) => {
    const text = buildAdminOrderCopyText(order, lang);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(order.orderId);
      onNotify(
        lang === 'bn'
          ? `অর্ডার ${order.orderId} কপি করা হয়েছে`
          : `Order ${order.orderId} summary copied`
      );
      window.setTimeout(() => setCopiedId((prev) => (prev === order.orderId ? null : prev)), 2000);
    } catch {
      onNotify(lang === 'bn' ? 'কপি করা যায়নি' : 'Could not copy to clipboard');
    }
  };

  const handleExportCsv = () => {
    const csv = buildOrdersCsv(filteredOrders);
    const stamp = new Date().toISOString().slice(0, 10);
    triggerCsvDownload(csv, `ashol-orders-${stamp}.csv`);
    onNotify(
      lang === 'bn'
        ? `${toLocalizedDigits(filteredOrders.length, 'bn')} টি অর্ডার CSV ডাউনলোড হয়েছে`
        : `Exported ${filteredOrders.length} orders to CSV`
    );
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="bg-white rounded-xl border border-gray-200 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex-1 min-w-[210px] relative">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                lang === 'bn'
                  ? 'অর্ডার আইডি, কাস্টমার নাম, ফোন বা ঠিকানা...'
                  : 'Search order ID, customer, phone, or address...'
              }
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-gray-200 text-xs focus:outline-none focus:border-[#F97316]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={zoneFilter}
              onChange={(e) => setZoneFilter(e.target.value as DeliveryZone | 'all')}
              aria-label={lang === 'bn' ? 'জোন ফিল্টার' : 'Filter by delivery zone'}
              className="px-3 py-2 rounded-lg border border-gray-200 bg-white text-xs font-semibold text-gray-700 focus:outline-none focus:border-[#F97316]"
            >
              <option value="all">{lang === 'bn' ? 'সব জোন' : 'All Zones'}</option>
              <option value="brahmanbaria">{lang === 'bn' ? 'ব্রাহ্মণবাড়িয়া' : 'Brahmanbaria'}</option>
              <option value="outside">{lang === 'bn' ? 'বাইরে' : 'Outside'}</option>
            </select>

            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-gray-200 hover:bg-gray-50 text-xs font-bold text-[#111827]"
            >
              <Download className="w-3.5 h-3.5" />
              {lang === 'bn' ? 'CSV এক্সপোর্ট' : 'Export CSV'}
            </button>

            <button
              type="button"
              onClick={onOpenManualOrder}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-bold transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              {lang === 'bn' ? 'ম্যানুয়াল অর্ডার' : 'Manual Order'}
            </button>
          </div>
        </div>

        {/* Status Tabs + Select All */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-gray-100">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setStatusFilter('all')}
              className={`px-3 py-1 rounded-md text-xs font-bold transition-colors ${
                statusFilter === 'all'
                  ? 'bg-[#111827] text-white'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              {lang === 'bn' ? 'সব' : 'All'} ({toLocalizedDigits(orders.length, lang)})
            </button>
            {ORDER_STATUS_LIST.map((st) => {
              const count = orders.filter((o) => o.status === st.id).length;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setStatusFilter(st.id)}
                  className={`px-3 py-1 rounded-md text-xs font-bold transition-colors ${
                    statusFilter === st.id
                      ? 'bg-[#F97316] text-white'
                      : 'text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  {st[lang]} ({toLocalizedDigits(count, lang)})
                </button>
              );
            })}
          </div>

          {filteredOrders.length > 0 && (
            <button
              type="button"
              onClick={toggleSelectAll}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-600 hover:text-[#111827]"
            >
              {allVisibleSelected ? (
                <CheckSquare className="w-4 h-4 text-[#F97316]" />
              ) : (
                <Square className="w-4 h-4 text-gray-400" />
              )}
              {lang === 'bn' ? 'সব সিলেক্ট করুন' : 'Select All'}
            </button>
          )}
        </div>
      </div>

      {/* Bulk Action Bar */}
      {selectedIds.length > 0 && (
        <div className="bg-[#111827] text-white rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs font-bold tabular-nums">
            {lang === 'bn'
              ? `${toLocalizedDigits(selectedIds.length, 'bn')} টি অর্ডার সিলেক্ট করা হয়েছে`
              : `${selectedIds.length} order(s) selected`}
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {(['confirmed', 'shipped', 'delivered', 'cancelled'] as OrderStatus[]).map((st) => (
              <button
                key={st}
                type="button"
                disabled={bulkBusy}
                onClick={() => void handleBulkAction(st)}
                className="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-[#F97316] text-xs font-bold transition-colors disabled:opacity-50"
              >
                {ORDER_STATUS_LIST.find((x) => x.id === st)?.[lang]}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="px-2.5 py-1.5 rounded-lg border border-white/20 text-xs font-semibold text-gray-300 hover:text-white"
            >
              {lang === 'bn' ? 'বাদ দিন' : 'Clear'}
            </button>
          </div>
        </div>
      )}

      {/* Orders List */}
      {filteredOrders.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 p-10 text-center text-xs text-gray-500">
          {lang === 'bn' ? 'কোনো অর্ডার পাওয়া যায়নি।' : 'No matching orders found.'}
        </div>
      ) : (
        <div className="space-y-3">
          {filteredOrders.map((order) => {
            const isSelected = selectedIds.includes(order.orderId);
            return (
              <div
                key={order.orderId}
                className={`bg-white rounded-xl border p-4 transition-colors ${
                  isSelected ? 'border-[#F97316] bg-orange-50/20' : 'border-gray-200'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-gray-100">
                  <div className="flex items-start gap-2.5">
                    <button
                      type="button"
                      onClick={() => toggleSelectOne(order.orderId)}
                      className="mt-0.5 text-gray-500 hover:text-[#111827]"
                      aria-label={`Select order ${order.orderId}`}
                    >
                      {isSelected ? (
                        <CheckSquare className="w-4 h-4 text-[#F97316]" />
                      ) : (
                        <Square className="w-4 h-4 text-gray-400" />
                      )}
                    </button>
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-mono font-extrabold text-[#111827]">
                          {order.orderId}
                        </span>
                        <span className="text-gray-300">·</span>
                        <span className="inline-flex items-center gap-1.5 font-bold text-gray-700">
                          <span className={`w-2 h-2 rounded-full ${STATUS_DOT[order.status]}`} />
                          {ORDER_STATUS_LIST.find((x) => x.id === order.status)?.[lang]}
                        </span>
                        {order.source === 'manual' && (
                          <>
                            <span className="text-gray-300">·</span>
                            <span className="font-bold text-[#EA580C]">
                              {lang === 'bn' ? 'ম্যানুয়াল অর্ডার' : 'Manual Entry'}
                            </span>
                          </>
                        )}
                      </div>
                      <p className="text-[11px] text-gray-500 mt-0.5 tabular-nums">
                        {new Date(order.createdAtIso).toLocaleString()}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      aria-label={`Order status for ${order.orderId}`}
                      value={order.status}
                      disabled={updatingId === order.orderId}
                      onChange={(e) =>
                        void handleStatusChange(order.orderId, e.target.value as OrderStatus)
                      }
                      className="px-2.5 py-1.5 rounded-lg border border-gray-300 bg-white text-xs font-bold text-[#111827] focus:outline-none focus:border-[#F97316]"
                    >
                      {ORDER_STATUS_LIST.map((st) => (
                        <option key={st.id} value={st.id}>
                          {st[lang]}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Details Grid */}
                <div className="mt-3 grid grid-cols-1 md:grid-cols-12 gap-4 text-xs">
                  <div className="md:col-span-5 space-y-1">
                    <p className="font-bold text-[#111827]">{order.customerName}</p>
                    <p className="text-gray-700 font-semibold tabular-nums">{order.phone}</p>
                    <p className="text-gray-500 leading-relaxed">{order.address}</p>
                    <p className="text-[11px] font-semibold text-gray-600">
                      {order.deliveryZone === 'brahmanbaria'
                        ? lang === 'bn'
                          ? `ব্রাহ্মণবাড়িয়া (${formatBdt(order.deliveryCharge, lang)})`
                          : `Brahmanbaria (${formatBdt(order.deliveryCharge, lang)})`
                        : lang === 'bn'
                          ? `ব্রাহ্মণবাড়িয়ার বাইরে (${formatBdt(order.deliveryCharge, lang)})`
                          : `Outside Brahmanbaria (${formatBdt(order.deliveryCharge, lang)})`}
                    </p>
                  </div>

                  <div className="md:col-span-4 space-y-1">
                    <p className="text-[11px] font-bold uppercase tracking-wide text-gray-500">
                      {lang === 'bn' ? 'অর্ডারকৃত পণ্য' : 'Ordered Items'}
                    </p>
                    <ul className="space-y-0.5 text-gray-700">
                      {order.itemLines.length > 0
                        ? order.itemLines.map((line, i) => (
                            <li key={`${order.orderId}-l-${i}`} className="truncate">
                              • {line}
                            </li>
                          ))
                        : order.items.map((item, i) => (
                            <li key={`${order.orderId}-i-${i}`} className="truncate">
                              • {lang === 'bn' ? item.nameBn || item.nameEn : item.nameEn} ×
                              {item.quantity} ({formatBdt(item.lineTotal, lang)})
                            </li>
                          ))}
                    </ul>
                  </div>

                  <div className="md:col-span-3 md:text-right space-y-1 tabular-nums">
                    <p className="text-gray-500">
                      {lang === 'bn' ? 'সাবটোটাল:' : 'Subtotal:'}{' '}
                      <span className="font-semibold text-[#111827]">
                        {formatBdt(order.subtotal, lang)}
                      </span>
                    </p>
                    <p className="text-gray-500">
                      {lang === 'bn' ? 'ডেলিভারি:' : 'Delivery:'}{' '}
                      <span className="font-semibold text-[#111827]">
                        {formatBdt(order.deliveryCharge, lang)}
                      </span>
                    </p>
                    <p className="text-sm font-extrabold text-[#111827] pt-1 border-t border-gray-100">
                      {lang === 'bn' ? 'মোট COD:' : 'COD Total:'}{' '}
                      <span className="text-[#EA580C]">{formatBdt(order.total, lang)}</span>
                    </p>
                  </div>
                </div>

                {/* Action Strip */}
                <div className="mt-3 pt-3 border-t border-gray-100 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleCopySummary(order)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 text-xs font-bold text-[#111827]"
                  >
                    {copiedId === order.orderId ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    {copiedId === order.orderId
                      ? lang === 'bn'
                        ? 'কপি হয়েছে'
                        : 'Copied'
                      : lang === 'bn'
                        ? 'সারাংশ কপি'
                        : 'Copy Summary'}
                  </button>

                  <a
                    href={buildAdminWhatsAppOrderUrl(order, lang)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-xs font-bold text-emerald-800"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    {lang === 'bn' ? 'হোয়াটসঅ্যাপে পাঠান' : 'WhatsApp'}
                  </a>

                  <button
                    type="button"
                    onClick={() => onOpenParcelSlip(order)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#111827] hover:bg-gray-800 text-white text-xs font-bold"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    {lang === 'bn' ? 'পার্সেল স্লিপ প্রিন্ট' : 'Parcel Slip'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
