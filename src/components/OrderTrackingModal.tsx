import React, { useEffect, useState } from 'react';
import { CheckCircle2, Package, Search, Truck, X } from 'lucide-react';
import type { Language, OrderRecord } from '../types/store';
import type { StoreTranslations } from '../data/translations';
import { formatBdt } from '../utils/commerce';

interface OrderTrackingModalProps {
  open: boolean;
  initialOrderId?: string;
  lang: Language;
  t: StoreTranslations;
  orders: OrderRecord[];
  onLookupCloudOrder: (orderId: string) => Promise<OrderRecord | null>;
  onSelectReceipt: (order: OrderRecord) => void;
  onClose: () => void;
}

export function OrderTrackingModal({
  open,
  initialOrderId = '',
  lang,
  t,
  orders,
  onLookupCloudOrder,
  onSelectReceipt,
  onClose,
}: OrderTrackingModalProps) {
  const [queryId, setQueryId] = useState(initialOrderId);
  const [matchedOrder, setMatchedOrder] = useState<OrderRecord | null>(null);
  const [searched, setSearched] = useState(false);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (initialOrderId) {
      setQueryId(initialOrderId);
      const localFound = orders.find(
        (o) => o.orderId.toUpperCase() === initialOrderId.trim().toUpperCase()
      );
      setMatchedOrder(localFound || null);
      setSearched(Boolean(initialOrderId));
    } else {
      setMatchedOrder(null);
      setSearched(false);
    }
  }, [open, initialOrderId, orders]);

  if (!open) return null;

  const handleTrackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = queryId.trim().toUpperCase();
    if (!cleaned) return;
    setSearching(true);
    setSearched(true);
    const localFound = orders.find((o) => o.orderId.toUpperCase() === cleaned);
    if (localFound) {
      setMatchedOrder(localFound);
      setSearching(false);
      return;
    }
    const cloudFound = await onLookupCloudOrder(cleaned);
    setMatchedOrder(cloudFound);
    setSearching(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#111827]/60 p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="track-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md max-h-[88vh] bg-white rounded-3xl shadow-2xl flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-orange-50 text-[#F97316] flex items-center justify-center">
              <Truck className="w-5 h-5" />
            </div>
            <h2 id="track-modal-title" className="text-base sm:text-lg font-extrabold text-[#111827]">
              {t.trackModalTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close order tracking"
            className="w-9 h-9 rounded-full flex items-center justify-center text-slate-500 hover:bg-slate-100 hover:text-[#111827] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto p-5 space-y-5">
          <form onSubmit={handleTrackSubmit} className="flex gap-2">
            <label htmlFor="track-order-input" className="sr-only">
              {t.trackInputPlaceholder}
            </label>
            <input
              id="track-order-input"
              type="text"
              value={queryId}
              onChange={(e) => setQueryId(e.target.value)}
              placeholder={t.trackInputPlaceholder}
              className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-[#F97316] focus:ring-2 focus:ring-orange-100 focus:outline-none text-sm font-mono-tabular"
            />
            <button
              type="submit"
              disabled={searching}
              className="px-4 py-2.5 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-sm font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Search className="w-4 h-4" />
              <span>{t.trackSearchBtn}</span>
            </button>
          </form>

          {searched && matchedOrder && (
            <div className="p-4 rounded-2xl bg-orange-50/70 border border-orange-200 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono-tabular font-extrabold text-sm text-[#111827]">
                  {matchedOrder.orderId}
                </span>
                <span className="text-sm font-extrabold text-[#F97316] tabular-nums">
                  {formatBdt(matchedOrder.total, lang)}
                </span>
              </div>
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-700">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{t.statuses[matchedOrder.status]}</span>
              </div>
              {matchedOrder.customerName ? (
                <>
                  <p className="text-xs text-slate-600">
                    {matchedOrder.customerName} · {matchedOrder.phone}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onSelectReceipt(matchedOrder);
                    }}
                    className="w-full py-2 rounded-xl bg-[#111827] hover:bg-slate-800 text-white text-xs font-bold transition-colors cursor-pointer"
                  >
                    {t.viewReceipt}
                  </button>
                </>
              ) : (
                <p className="text-xs text-slate-600">
                  {matchedOrder.deliveryZone === 'brahmanbaria'
                    ? lang === 'bn'
                      ? 'ব্রাহ্মণবাড়িয়া ডেলিভারি'
                      : 'Brahmanbaria Delivery'
                    : lang === 'bn'
                      ? 'সারা বাংলাদেশ ডেলিভারি'
                      : 'Outside Brahmanbaria Delivery'}{' '}
                  · {matchedOrder.itemCount} {lang === 'bn' ? 'টি আইটেম' : 'item(s)'}
                </p>
              )}
            </div>
          )}

          {searched && !matchedOrder && !searching && (
            <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-slate-200 text-xs text-slate-600 leading-relaxed">
              {t.trackNotFound}
            </div>
          )}

          {/* Recent Orders List */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-bold text-slate-500">{t.trackRecentOrders}</h3>
            {orders.length === 0 ? (
              <div className="p-5 rounded-2xl bg-[#F8FAFC] border border-slate-200/80 text-center">
                <Package className="w-6 h-6 text-slate-400 mx-auto mb-1.5" />
                <p className="text-xs text-slate-500">{t.trackNoRecent}</p>
              </div>
            ) : (
              <div className="space-y-2">
                {orders.slice(0, 6).map((order) => (
                  <button
                    key={order.orderId}
                    type="button"
                    onClick={() => {
                      onClose();
                      onSelectReceipt(order);
                    }}
                    className="w-full text-left p-3.5 rounded-2xl bg-[#F8FAFC] hover:bg-orange-50/50 border border-slate-200/80 hover:border-orange-200 transition-all cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono-tabular text-xs font-bold text-[#111827]">
                        {order.orderId}
                      </span>
                      <span className="text-sm font-extrabold text-[#F97316] tabular-nums">
                        {formatBdt(order.total, lang)}
                      </span>
                    </div>
                    <p className="text-[11px] font-semibold text-emerald-700 mt-1">
                      {t.statuses[order.status]}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
