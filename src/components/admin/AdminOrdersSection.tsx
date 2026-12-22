import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  CheckSquare,
  Clock,
  Copy,
  Download,
  Edit3,
  MessageCircle,
  Plus,
  Printer,
  Search,
  Square,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import type {
  CustomOrderStatusDef,
  DeliveryZone,
  Language,
  OrderRecord,
  OrderStatus,
} from '../../types/store';
import {
  buildAdminOrderCopyText,
  buildAdminWhatsAppOrderUrl,
  buildOrdersCsv,
} from '../../utils/admin';
import { CORE_ORDER_STATUS_DEFS } from '../../utils/erpEngine';
import { formatBdt, toLocalizedDigits } from '../../utils/commerce';

interface AdminOrdersSectionProps {
  lang: Language;
  orders: OrderRecord[];
  customStatuses?: CustomOrderStatusDef[];
  initialSearchQuery?: string;
  onClearInitialSearch?: () => void;
  onUpdateOrderStatus: (orderId: string, status: OrderStatus) => Promise<void>;
  onBulkUpdateStatus: (orderIds: string[], status: OrderStatus) => Promise<void>;
  onEditOrderMeta?: (
    orderId: string,
    patch: { customerName: string; phone: string; address: string; orderNote: string }
  ) => void;
  onSoftDeleteOrder?: (orderId: string) => void;
  onBookCourier?: (order: OrderRecord) => void;
  onOpenManualOrder: () => void;
  onOpenParcelSlip: (order: OrderRecord) => void;
  onNotify: (message: string) => void;
}

const COLOR_DOT: Record<string, string> = {
  amber: 'bg-amber-500',
  blue: 'bg-blue-600',
  orange: 'bg-orange-500',
  slate: 'bg-slate-500',
  purple: 'bg-indigo-600',
  emerald: 'bg-emerald-600',
  red: 'bg-red-500',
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
  customStatuses = [],
  initialSearchQuery = '',
  onClearInitialSearch,
  onUpdateOrderStatus,
  onBulkUpdateStatus,
  onEditOrderMeta,
  onSoftDeleteOrder,
  onBookCourier,
  onOpenManualOrder,
  onOpenParcelSlip,
  onNotify,
}: AdminOrdersSectionProps) {
  const [search, setSearch] = useState(initialSearchQuery);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [zoneFilter, setZoneFilter] = useState<DeliveryZone | 'all'>('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Edit Order & Timeline modal state
  const [editingOrder, setEditingOrder] = useState<OrderRecord | null>(null);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editAddress, setEditAddress] = useState('');
  const [editNote, setEditNote] = useState('');
  const [timelineOrder, setTimelineOrder] = useState<OrderRecord | null>(null);

  const allStatuses = useMemo(
    () => [...CORE_ORDER_STATUS_DEFS, ...customStatuses],
    [customStatuses]
  );

  const activeOrders = useMemo(() => orders.filter((o) => !o.deletedAtIso), [orders]);

  useEffect(() => {
    if (initialSearchQuery) {
      setSearch(initialSearchQuery);
      onClearInitialSearch?.();
    }
  }, [initialSearchQuery, onClearInitialSearch]);

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activeOrders.filter((o) => {
      if (statusFilter !== 'all' && o.status !== statusFilter) return false;
      if (zoneFilter !== 'all' && o.deliveryZone !== zoneFilter) return false;
      const d = (o.createdAtIso || '').slice(0, 10);
      if (dateFrom && d < dateFrom) return false;
      if (dateTo && d > dateTo) return false;
      if (!q) return true;
      return (
        o.orderId.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.phone.toLowerCase().includes(q) ||
        o.address.toLowerCase().includes(q)
      );
    });
  }, [activeOrders, search, statusFilter, zoneFilter, dateFrom, dateTo]);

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

  const openEditModal = (order: OrderRecord) => {
    setEditingOrder(order);
    setEditName(order.customerName);
    setEditPhone(order.phone);
    setEditAddress(order.address);
    setEditNote(order.orderNote || '');
  };

  const handleSaveEdit = () => {
    if (!editingOrder || !onEditOrderMeta) return;
    onEditOrderMeta(editingOrder.orderId, {
      customerName: editName.trim() || editingOrder.customerName,
      phone: editPhone.trim() || editingOrder.phone,
      address: editAddress.trim() || editingOrder.address,
      orderNote: editNote.trim(),
    });
    setEditingOrder(null);
    onNotify(lang === 'bn' ? 'অর্ডার তথ্য আপডেট হয়েছে' : 'Order details updated');
  };

  const statusMeta = (id: string) => {
    const found = allStatuses.find((s) => s.id === id);
    return {
      label: found ? (lang === 'bn' ? found.labelBn : found.labelEn) : id,
      dot: COLOR_DOT[found?.color || 'slate'] || 'bg-slate-500',
    };
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="bg-white rounded-xl border border-gray-200 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex-1 min-w-[200px] relative">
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
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              aria-label="Filter from date"
              className="px-2.5 py-2 rounded-lg border border-gray-200 bg-white text-xs text-gray-700"
            />
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              aria-label="Filter to date"
              className="px-2.5 py-2 rounded-lg border border-gray-200 bg-white text-xs text-gray-700"
            />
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
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-gray-200 hover:bg-gray-50 text-xs font-bold text-[#111827] cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              {lang === 'bn' ? 'CSV এক্সপোর্ট' : 'Export CSV'}
            </button>

            <button
              type="button"
              onClick={onOpenManualOrder}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-bold transition-colors cursor-pointer"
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
              className={`px-3 py-1 rounded-md text-xs font-bold transition-colors cursor-pointer ${
                statusFilter === 'all'
                  ? 'bg-[#111827] text-white'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              {lang === 'bn' ? 'সব' : 'All'} ({toLocalizedDigits(activeOrders.length, lang)})
            </button>
            {allStatuses.map((st) => {
              const count = activeOrders.filter((o) => o.status === st.id).length;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setStatusFilter(st.id)}
                  className={`px-3 py-1 rounded-md text-xs font-bold transition-colors cursor-pointer ${
                    statusFilter === st.id
                      ? 'bg-[#F97316] text-white'
                      : 'text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  {lang === 'bn' ? st.labelBn : st.labelEn} ({toLocalizedDigits(count, lang)})
                </button>
              );
            })}
          </div>

          {filteredOrders.length > 0 && (
            <button
              type="button"
              onClick={toggleSelectAll}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-600 hover:text-[#111827] cursor-pointer"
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
            {(['confirmed', 'ready_to_ship', 'shipped', 'delivered', 'cancelled'] as OrderStatus[]).map((st) => (
              <button
                key={st}
                type="button"
                disabled={bulkBusy}
                onClick={() => void handleBulkAction(st)}
                className="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-[#F97316] text-xs font-bold transition-colors disabled:opacity-50 cursor-pointer"
              >
                {statusMeta(st).label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="px-2.5 py-1.5 rounded-lg border border-white/20 text-xs font-semibold text-gray-300 hover:text-white cursor-pointer"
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
            const meta = statusMeta(order.status);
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
                      className="mt-0.5 text-gray-500 hover:text-[#111827] cursor-pointer"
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
                          <span className={`w-2 h-2 rounded-full ${meta.dot}`} />
                          {meta.label}
                        </span>
                        {order.courierBooking && (
                          <>
                            <span className="text-gray-300">·</span>
                            <span className="font-mono font-bold text-emerald-700">
                              {order.courierBooking.provider.toUpperCase()} #{order.courierBooking.trackingCode}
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
                      {allStatuses.map((st) => (
                        <option key={st.id} value={st.id}>
                          {lang === 'bn' ? st.labelBn : st.labelEn}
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
                    {order.orderNote && (
                      <p className="text-[11px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded px-2 py-1 inline-block">
                        Note: {order.orderNote}
                      </p>
                    )}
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
                    {order.discountAmount ? (
                      <p className="text-emerald-700">
                        {lang === 'bn' ? 'ছাড়:' : 'Discount:'} -{formatBdt(order.discountAmount, lang)}
                      </p>
                    ) : null}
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
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 text-xs font-bold text-[#111827] cursor-pointer"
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
                        ? 'কপি'
                        : 'Copy'}
                  </button>

                  <a
                    href={buildAdminWhatsAppOrderUrl(order, lang)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-xs font-bold text-emerald-800"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    WhatsApp
                  </a>

                  <button
                    type="button"
                    onClick={() => onOpenParcelSlip(order)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#111827] hover:bg-gray-800 text-white text-xs font-bold cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    {lang === 'bn' ? 'ইনভয়েস / লেবেল' : 'Invoice & Label'}
                  </button>

                  {onBookCourier && !order.courierBooking && (
                    <button
                      type="button"
                      onClick={() => onBookCourier(order)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-bold cursor-pointer"
                    >
                      <Truck className="w-3.5 h-3.5" />
                      {lang === 'bn' ? 'কুরিয়ার বুক করুন' : 'Book Courier'}
                    </button>
                  )}

                  {onEditOrderMeta && (
                    <button
                      type="button"
                      onClick={() => openEditModal(order)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 text-xs font-bold text-gray-700 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      {lang === 'bn' ? 'এডিট / নোট' : 'Edit / Note'}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setTimelineOrder(order)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 text-xs font-bold text-gray-700 cursor-pointer"
                  >
                    <Clock className="w-3.5 h-3.5" />
                    {lang === 'bn' ? 'টাইমলাইন' : 'Timeline'}
                  </button>

                  {onSoftDeleteOrder && (
                    <button
                      type="button"
                      onClick={() => onSoftDeleteOrder(order.orderId)}
                      className="ml-auto inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold text-red-600 hover:bg-red-50 cursor-pointer"
                      aria-label={`Move order ${order.orderId} to trash`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      {lang === 'bn' ? 'ট্র্যাশে পাঠান' : 'Trash'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Edit Order & Notes Modal */}
      {editingOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-2xl max-w-md w-full p-5 space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <h3 className="text-sm font-extrabold text-[#111827]">
                {lang === 'bn' ? 'অর্ডার এডিট করুন' : 'Edit Order'} ({editingOrder.orderId})
              </h3>
              <button
                type="button"
                onClick={() => setEditingOrder(null)}
                aria-label="Close edit order modal"
                className="p-1 text-gray-500 hover:text-[#111827] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-gray-700 mb-1">Customer Name</label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-gray-300"
                />
              </div>
              <div>
                <label className="block font-bold text-gray-700 mb-1">Phone</label>
                <input
                  type="text"
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-gray-300"
                />
              </div>
              <div>
                <label className="block font-bold text-gray-700 mb-1">Delivery Address</label>
                <textarea
                  rows={2}
                  value={editAddress}
                  onChange={(e) => setEditAddress(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-gray-300"
                />
              </div>
              <div>
                <label className="block font-bold text-gray-700 mb-1">Internal Order Note</label>
                <input
                  type="text"
                  value={editNote}
                  onChange={(e) => setEditNote(e.target.value)}
                  placeholder="Call before dispatch / gift wrap..."
                  className="w-full px-3 py-2 rounded-lg border border-gray-300"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
              <button
                type="button"
                onClick={() => setEditingOrder(null)}
                className="px-3.5 py-2 rounded-lg border border-gray-200 text-xs font-bold text-gray-600 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveEdit}
                className="px-4 py-2 rounded-lg bg-[#F97316] text-white text-xs font-bold cursor-pointer"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Order Timeline & History Modal */}
      {timelineOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-2xl max-w-md w-full p-5 space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <h3 className="text-sm font-extrabold text-[#111827]">
                {lang === 'bn' ? 'অর্ডার টাইমলাইন ও হিস্ট্রি' : 'Order Timeline & History'} —{' '}
                {timelineOrder.orderId}
              </h3>
              <button
                type="button"
                onClick={() => setTimelineOrder(null)}
                aria-label="Close timeline modal"
                className="p-1 text-gray-500 hover:text-[#111827] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3 text-xs max-h-80 overflow-y-auto">
              <div className="border-l-2 border-[#F97316] pl-3">
                <p className="font-bold text-[#111827]">Order Created ({timelineOrder.source || 'storefront'})</p>
                <p className="text-gray-500">{new Date(timelineOrder.createdAtIso).toLocaleString()}</p>
              </div>
              {(timelineOrder.timeline || []).map((ev) => (
                <div key={ev.id} className="border-l-2 border-gray-300 pl-3">
                  <p className="font-bold text-[#111827] capitalize">{ev.status.replace(/_/g, ' ')}</p>
                  <p className="text-gray-600">{ev.note}</p>
                  <p className="text-[11px] text-gray-400">
                    {ev.actor} · {new Date(ev.timestampIso).toLocaleString()}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
