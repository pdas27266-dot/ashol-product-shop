import { useState } from 'react';
import { Check, Copy, MapPin, MessageCircle, Phone, Printer, User, X } from 'lucide-react';
import type { Language, OrderRecord } from '../types/store';
import type { StoreTranslations } from '../data/translations';
import {
  BRAND_LOGO_URL,
  WHATSAPP_DISPLAY_NUMBER,
  formatBdt,
} from '../utils/commerce';
import {
  buildAdminOrderCopyText,
  buildAdminWhatsAppOrderUrl,
} from '../utils/admin';

interface AdminParcelSlipModalProps {
  order: OrderRecord | null;
  lang: Language;
  t: StoreTranslations;
  onClose: () => void;
}

export function AdminParcelSlipModal({
  order,
  lang,
  t,
  onClose,
}: AdminParcelSlipModalProps) {
  const [copied, setCopied] = useState(false);

  if (!order) return null;

  const zoneLabel =
    order.deliveryZone === 'brahmanbaria'
      ? t.zoneBrahmanbariaTitle
      : t.zoneOutsideTitle;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(buildAdminOrderCopyText(order, lang));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#111827]/70 p-3 sm:p-4 parcel-slip-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="parcel-slip-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg max-h-[94vh] bg-white rounded-3xl shadow-2xl flex flex-col overflow-hidden parcel-slip-card">
        {/* Top Control Bar (hidden in print) */}
        <div className="flex items-center justify-between px-5 py-3.5 bg-[#111827] text-white shrink-0 print:hidden">
          <h2 id="parcel-slip-title" className="text-sm sm:text-base font-extrabold">
            {lang === 'bn' ? 'কুরিয়ার পার্সেল স্লিপ' : 'Courier Parcel Slip'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close parcel slip"
            className="w-8 h-8 rounded-full flex items-center justify-center text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Printable Slip Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4">
          <div className="border-2 border-[#111827] rounded-2xl p-4 sm:p-5 space-y-4 bg-white">
            {/* Merchant Brand Header */}
            <div className="flex items-center justify-between gap-3 pb-3.5 border-b border-dashed border-slate-300">
              <div className="flex items-center gap-2.5">
                <img
                  src={BRAND_LOGO_URL}
                  alt="Ashol Product Shop official circular logo"
                  referrerPolicy="no-referrer"
                  className="w-12 h-12 rounded-full border border-slate-200 object-contain bg-white"
                />
                <div>
                  <p className="text-sm font-extrabold text-[#111827]">
                    Ashol Product <span className="text-[#F97316]">Shop</span>
                  </p>
                  <p className="text-[11px] text-slate-500">
                    WhatsApp / Helpline: {WHATSAPP_DISPLAY_NUMBER}
                  </p>
                </div>
              </div>
              <div className="text-right">
                <span className="inline-block px-2.5 py-1 rounded-lg bg-[#111827] text-white text-[10px] font-extrabold uppercase tracking-wider">
                  CASH ON DELIVERY
                </span>
                <p className="font-mono-tabular text-xs font-extrabold text-[#111827] mt-1">
                  {order.orderId}
                </p>
              </div>
            </div>

            {/* Prominent COD Collection Amount */}
            <div className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-orange-50 border border-orange-200">
              <div>
                <p className="text-[11px] font-bold text-slate-600 uppercase">
                  {lang === 'bn' ? 'ক্যাশ অন ডেলিভারি সংগ্রহযোগ্য' : 'COD Amount to Collect'}
                </p>
                <p className="text-xs font-semibold text-[#111827] mt-0.5">{zoneLabel}</p>
              </div>
              <p className="text-2xl font-extrabold text-[#F97316] tabular-nums">
                {formatBdt(order.total, lang)}
              </p>
            </div>

            {/* Recipient Block */}
            <div className="space-y-2 text-xs text-[#111827] bg-[#F8FAFC] p-3.5 rounded-xl border border-slate-200">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                {lang === 'bn' ? 'প্রাপকের ঠিকানা' : 'Deliver To'}
              </p>
              <div className="flex items-center gap-2 font-bold text-sm">
                <User className="w-4 h-4 text-[#F97316] shrink-0" />
                <span>{order.customerName}</span>
              </div>
              <div className="flex items-center gap-2 font-bold tabular-nums">
                <Phone className="w-4 h-4 text-[#F97316] shrink-0" />
                <span>{order.phone}</span>
              </div>
              <div className="flex items-start gap-2 text-slate-700 leading-relaxed">
                <MapPin className="w-4 h-4 text-[#F97316] shrink-0 mt-0.5" />
                <span>{order.address}</span>
              </div>
            </div>

            {/* Itemized Breakdown */}
            <div className="space-y-1.5 text-xs">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                {lang === 'bn' ? 'অর্ডারকৃত প্রোডাক্ট' : 'Package Contents'}
              </p>
              <ul className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                {order.itemLines.map((line, i) => (
                  <li key={i} className="px-3 py-2 text-[#111827] font-medium bg-white">
                    {line}
                  </li>
                ))}
              </ul>
            </div>

            {/* Totals Footer */}
            <div className="pt-2.5 border-t border-dashed border-slate-300 space-y-1 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>{t.subtotalLabel}</span>
                <span className="font-bold text-[#111827] tabular-nums">
                  {formatBdt(order.subtotal, lang)}
                </span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>{t.deliveryChargeLabel}</span>
                <span className="font-bold text-[#111827] tabular-nums">
                  {formatBdt(order.deliveryCharge, lang)}
                </span>
              </div>
              <div className="flex justify-between text-sm font-extrabold text-[#111827] pt-1">
                <span>{t.totalPayableLabel}</span>
                <span className="text-[#F97316] tabular-nums">{formatBdt(order.total, lang)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Action Buttons (hidden in print) */}
        <div className="px-5 py-4 bg-[#F8FAFC] border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 shrink-0 print:hidden">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-[#111827] cursor-pointer"
            >
              {copied ? (
                <Check className="w-3.5 h-3.5 text-emerald-600" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>
                {copied
                  ? lang === 'bn'
                    ? 'কপি হয়েছে'
                    : 'Copied'
                  : lang === 'bn'
                    ? 'সারাংশ কপি'
                    : 'Copy Summary'}
              </span>
            </button>
            <a
              href={buildAdminWhatsAppOrderUrl(order, lang)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-bold"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>WhatsApp</span>
            </a>
          </div>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-xs sm:text-sm font-extrabold shadow-sm cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>{lang === 'bn' ? 'পার্সেল স্লিপ প্রিন্ট' : 'Print Parcel Slip'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
