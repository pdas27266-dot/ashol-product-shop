import { useState } from 'react';
import { Check, CheckCircle2, Copy, MapPin, MessageCircle, Phone, User, X } from 'lucide-react';
import type { Language, OrderRecord } from '../types/store';
import type { StoreTranslations } from '../data/translations';
import {
  BRAND_LOGO_URL,
  buildOrderWhatsAppUrl,
  formatBdt,
  toLocalizedDigits,
} from '../utils/commerce';

interface OrderReceiptModalProps {
  order: OrderRecord | null;
  lang: Language;
  t: StoreTranslations;
  onClose: () => void;
  onTrackOrder: (orderId: string) => void;
}

export function OrderReceiptModal({
  order,
  lang,
  t,
  onClose,
  onTrackOrder,
}: OrderReceiptModalProps) {
  const [copied, setCopied] = useState(false);

  if (!order) return null;

  const whatsappSummaryUrl = buildOrderWhatsAppUrl(order, lang);
  const zoneLabel =
    order.deliveryZone === 'brahmanbaria'
      ? t.zoneBrahmanbariaTitle
      : t.zoneOutsideTitle;

  const handleCopyId = async () => {
    try {
      await navigator.clipboard.writeText(order.orderId);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#111827]/70 p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="receipt-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md max-h-[92vh] bg-white rounded-3xl shadow-2xl flex flex-col overflow-hidden">
        {/* Receipt Top Brand Header */}
        <div className="relative bg-[#111827] text-white px-5 pt-5 pb-6 text-center shrink-0">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close receipt"
            className="absolute top-3.5 right-3.5 w-9 h-9 rounded-full flex items-center justify-center text-slate-300 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          <img
            src={BRAND_LOGO_URL}
            alt="Ashol Product Shop official logo"
            referrerPolicy="no-referrer"
            className="w-16 h-16 mx-auto rounded-full bg-white p-0.5 object-contain shadow-lg border-2 border-[#F97316]"
          />

          <div className="mt-3 inline-flex items-center gap-1.5 text-emerald-400 text-xs font-bold">
            <CheckCircle2 className="w-4 h-4" />
            <span>{t.statuses[order.status]}</span>
          </div>

          <h2 id="receipt-modal-title" className="text-lg sm:text-xl font-extrabold mt-1">
            {t.receiptTitle}
          </h2>
          <p className="text-xs text-slate-300 mt-0.5">{t.receiptSubtitle}</p>
        </div>

        {/* Receipt Body */}
        <div className="overflow-y-auto px-5 py-4 space-y-4">
          {/* Order ID Banner */}
          <div className="flex items-center justify-between gap-2 bg-[#F8FAFC] border border-slate-200 rounded-2xl px-4 py-3">
            <div>
              <span className="block text-[11px] font-semibold text-slate-500">
                {t.orderIdLabel}
              </span>
              <span
                className="text-base font-extrabold text-[#111827] font-mono-tabular"
                data-testid="receipt-order-id"
              >
                {order.orderId}
              </span>
            </div>
            <button
              type="button"
              onClick={handleCopyId}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:border-[#F97316] text-xs font-bold text-[#111827] transition-colors cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span className="text-emerald-700">{t.copied}</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-slate-500" />
                  <span>{t.copyOrderId}</span>
                </>
              )}
            </button>
          </div>

          {/* Customer Info */}
          <div className="space-y-1.5 text-xs sm:text-sm bg-[#F8FAFC] rounded-2xl p-4 border border-slate-200/70">
            <h3 className="text-xs font-bold text-slate-500 mb-2">
              {t.customerDetailsLabel}
            </h3>
            <div className="flex items-center gap-2 text-[#111827] font-semibold">
              <User className="w-4 h-4 text-[#F97316] shrink-0" />
              <span>{order.customerName}</span>
            </div>
            <div className="flex items-center gap-2 text-slate-700 tabular-nums">
              <Phone className="w-4 h-4 text-[#F97316] shrink-0" />
              <span>{order.phone}</span>
            </div>
            <div className="flex items-start gap-2 text-slate-700">
              <MapPin className="w-4 h-4 text-[#F97316] shrink-0 mt-0.5" />
              <span>
                {order.address} · <strong className="text-[#111827]">{zoneLabel}</strong>
              </span>
            </div>
          </div>

          {/* Itemized List */}
          <div className="space-y-2">
            <h3 className="text-xs font-bold text-slate-500">{t.itemsOrderedLabel}</h3>
            <div className="divide-y divide-slate-100 border border-slate-200/80 rounded-2xl bg-white">
              {order.items.map((item, idx) => (
                <div
                  key={`${item.productId}-${idx}`}
                  className="px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs sm:text-sm"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-[#111827] truncate">
                      {lang === 'bn' ? item.nameBn : item.nameEn}
                    </p>
                    {item.packEn && (
                      <p className="text-[11px] text-slate-500">
                        {lang === 'bn' ? item.packBn : item.packEn} ×{' '}
                        {toLocalizedDigits(item.quantity, lang)}
                      </p>
                    )}
                  </div>
                  {item.lineTotal > 0 && (
                    <span className="font-bold text-[#111827] tabular-nums shrink-0">
                      {formatBdt(item.lineTotal, lang)}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Financial Breakdown */}
          <div className="border-t border-dashed border-slate-300 pt-3 space-y-1.5 text-sm">
            <div className="flex items-center justify-between text-slate-600">
              <span>{t.subtotalLabel}</span>
              <span className="font-semibold text-[#111827] tabular-nums">
                {formatBdt(order.subtotal, lang)}
              </span>
            </div>
            <div className="flex items-center justify-between text-slate-600">
              <span>{t.deliveryChargeLabel}</span>
              <span className="font-semibold text-[#111827] tabular-nums">
                {formatBdt(order.deliveryCharge, lang)}
              </span>
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-slate-200 text-base font-extrabold text-[#111827]">
              <span>{t.totalPayableLabel}</span>
              <span className="text-[#F97316] text-lg tabular-nums">
                {formatBdt(order.total, lang)}
              </span>
            </div>
          </div>
        </div>

        {/* Receipt Footer CTAs */}
        <div className="px-5 py-4 bg-[#F8FAFC] border-t border-slate-200 space-y-2 shrink-0">
          <a
            href={whatsappSummaryUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-sm font-extrabold shadow-sm transition-colors"
          >
            <MessageCircle className="w-4 h-4" />
            <span>{t.sendOrderWhatsApp}</span>
          </a>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onTrackOrder(order.orderId)}
              className="min-h-[40px] py-2 px-3 rounded-xl border border-[#111827] bg-white hover:bg-slate-50 text-xs font-bold text-[#111827] transition-colors cursor-pointer"
            >
              {t.trackOrder}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] py-2 px-3 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-xs font-bold text-white transition-colors cursor-pointer"
            >
              {t.continueShopping}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
