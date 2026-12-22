import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  MapPin,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Tag,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import type {
  AdminCoupon,
  CartLineItem,
  CheckoutFormInput,
  CheckoutValidationErrors,
  DeliveryZone,
  Language,
} from '../types/store';
import type { StoreTranslations } from '../data/translations';
import {
  calculateOrderTotals,
  formatBdt,
  formatFullDeliveryAddress,
  isValidBangladeshPhone,
  toLocalizedDigits,
  validateCheckoutForm,
} from '../utils/commerce';
import { evaluateExtendedCoupon } from '../utils/erpEngine';
import { getDeliveryZoneForDistrict } from '../data/bangladeshLocations';
import { ProductArtwork } from './ProductArtwork';
import { BangladeshLocationPicker } from './BangladeshLocationPicker';

export interface CheckoutSubmissionPayload extends CheckoutFormInput {
  discountAmount?: number;
  taxAmount?: number;
}

interface CartCheckoutDrawerProps {
  open: boolean;
  lang: Language;
  t: StoreTranslations;
  lines: CartLineItem[];
  initialForm: CheckoutFormInput;
  deliveryFees?: { brahmanbaria: number; outside: number };
  coupons?: AdminCoupon[];
  taxRatePercent?: number;
  fraudError?: string | null;
  submitting: boolean;
  onClose: () => void;
  onUpdateQty: (productId: string, nextQty: number) => void;
  onRemoveItem: (productId: string) => void;
  onCaptureIncompleteOrder?: (draft: {
    customerName: string;
    phone: string;
    district?: string;
    thana?: string;
    address?: string;
    deliveryZone: DeliveryZone;
    subtotal: number;
    deliveryCharge: number;
    total: number;
    lines: CartLineItem[];
  }) => void;
  onSubmitOrder: (form: CheckoutSubmissionPayload) => Promise<void>;
}

export function CartCheckoutDrawer({
  open,
  lang,
  t,
  lines,
  initialForm,
  deliveryFees,
  coupons = [],
  taxRatePercent = 0,
  fraudError,
  submitting,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onCaptureIncompleteOrder,
  onSubmitOrder,
}: CartCheckoutDrawerProps) {
  const [customerName, setCustomerName] = useState(initialForm.customerName);
  const [phone, setPhone] = useState(initialForm.phone);
  const [district, setDistrict] = useState(initialForm.district || 'Brahmanbaria');
  const [thana, setThana] = useState(initialForm.thana || '');
  const [address, setAddress] = useState(initialForm.address);
  const [orderNote, setOrderNote] = useState('');
  const [deliveryZone, setDeliveryZone] = useState<DeliveryZone>(
    initialForm.district
      ? getDeliveryZoneForDistrict(initialForm.district)
      : initialForm.deliveryZone
  );
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discountAmount: number } | null>(
    null
  );
  const [couponError, setCouponError] = useState<string | null>(null);
  const [errors, setErrors] = useState<CheckoutValidationErrors>({});

  useEffect(() => {
    if (!open) return;
    const initDistrict =
      initialForm.district || (initialForm.deliveryZone === 'brahmanbaria' ? 'Brahmanbaria' : '');
    setCustomerName(initialForm.customerName);
    setPhone(initialForm.phone);
    setDistrict(initDistrict);
    setThana(initialForm.thana || '');
    setAddress(initialForm.address);
    setOrderNote('');
    setCouponInput('');
    setAppliedCoupon(null);
    setCouponError(null);
    setDeliveryZone(
      initDistrict ? getDeliveryZoneForDistrict(initDistrict) : initialForm.deliveryZone
    );
    setErrors({});
  }, [
    open,
    initialForm.customerName,
    initialForm.phone,
    initialForm.district,
    initialForm.thana,
    initialForm.address,
    initialForm.deliveryZone,
  ]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const baseTotals = calculateOrderTotals(lines, deliveryZone);
  const brahmanbariaFee = deliveryFees?.brahmanbaria ?? 70;
  const outsideFee = deliveryFees?.outside ?? 120;
  const effectiveDeliveryCharge =
    lines.length === 0 ? 0 : deliveryZone === 'outside' ? outsideFee : brahmanbariaFee;

  // Re-evaluate coupon if subtotal changes
  const activeDiscount = appliedCoupon
    ? Math.min(appliedCoupon.discountAmount, Math.max(0, baseTotals.subtotal - 1))
    : 0;
  const taxableSubtotal = Math.max(0, baseTotals.subtotal - activeDiscount);
  const taxAmount =
    taxRatePercent > 0 ? Math.round((taxableSubtotal * Math.min(30, taxRatePercent)) / 100) : 0;

  // Auto-capture incomplete order once valid BD phone & name are entered
  useEffect(() => {
    if (!open || !onCaptureIncompleteOrder || lines.length === 0) return;
    if (customerName.trim().length < 2 || !isValidBangladeshPhone(phone)) return;
    const timer = window.setTimeout(() => {
      onCaptureIncompleteOrder({
        customerName: customerName.trim(),
        phone: phone.trim(),
        district: district.trim() || undefined,
        thana: thana.trim() || undefined,
        address: address.trim() || undefined,
        deliveryZone,
        subtotal: baseTotals.subtotal,
        deliveryCharge: effectiveDeliveryCharge,
        total: taxableSubtotal + taxAmount + effectiveDeliveryCharge,
        lines,
      });
    }, 900);
    return () => window.clearTimeout(timer);
  }, [
    address,
    baseTotals.subtotal,
    customerName,
    deliveryZone,
    district,
    effectiveDeliveryCharge,
    lines,
    onCaptureIncompleteOrder,
    open,
    phone,
    taxAmount,
    taxableSubtotal,
    thana,
  ]);

  if (!open) return null;

  const totals = {
    itemCount: baseTotals.itemCount,
    subtotal: baseTotals.subtotal,
    discountAmount: activeDiscount,
    taxAmount,
    deliveryCharge: effectiveDeliveryCharge,
    total: taxableSubtotal + taxAmount + effectiveDeliveryCharge,
  };

  const stepNum = (n: number) => toLocalizedDigits(n, lang);

  const handleApplyCoupon = () => {
    setCouponError(null);
    const res = evaluateExtendedCoupon(coupons, couponInput, baseTotals.subtotal);
    if (!res.valid || !res.coupon) {
      setAppliedCoupon(null);
      setCouponError(lang === 'bn' ? res.reasonBn || res.reasonEn || 'Invalid coupon' : res.reasonEn || 'Invalid coupon');
      return;
    }
    setAppliedCoupon({ code: res.coupon.code, discountAmount: res.discountAmount });
    setCouponInput(res.coupon.code);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const rawForm: CheckoutFormInput = {
      customerName,
      phone,
      district,
      thana,
      address,
      deliveryZone,
    };
    const nextErrors = validateCheckoutForm(rawForm, lang, { requireLocationFields: true });
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const fullAddress = formatFullDeliveryAddress(address, thana, district);
    await onSubmitOrder({
      customerName: customerName.trim(),
      phone: phone.trim(),
      district: district.trim(),
      thana: thana.trim(),
      address: fullAddress,
      deliveryZone,
      couponCode: appliedCoupon?.code,
      discountAmount: activeDiscount || undefined,
      taxAmount: taxAmount || undefined,
      orderNote: orderNote.trim() || undefined,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#111827]/60"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cart-drawer-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg bg-white h-full flex flex-col shadow-2xl">
        {/* Drawer Header */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-4 border-b border-slate-200 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-orange-50 text-[#F97316] flex items-center justify-center">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div>
              <h2
                id="cart-drawer-title"
                className="text-base sm:text-lg font-extrabold text-[#111827]"
              >
                {t.cartTitle}
              </h2>
              {totals.itemCount > 0 && (
                <p className="text-xs text-slate-500 tabular-nums">
                  {toLocalizedDigits(totals.itemCount, lang)} {t.itemsCountLabel}
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close cart drawer"
            className="w-10 h-10 rounded-full flex items-center justify-center text-slate-500 hover:bg-slate-100 hover:text-[#111827] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Empty Cart State */}
        {lines.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
            <div className="w-16 h-16 rounded-full bg-[#F8FAFC] border border-slate-200 flex items-center justify-center text-slate-400 mb-4">
              <ShoppingBag className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-bold text-[#111827]">{t.emptyCartTitle}</h3>
            <p className="text-sm text-slate-500 mt-1.5 max-w-xs leading-relaxed">
              {t.emptyCartSubtitle}
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-6 px-6 py-3 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-sm font-bold transition-colors cursor-pointer"
            >
              {t.continueShopping}
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="flex-1 flex flex-col min-h-0">
            <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 space-y-5">
              {/* Fraud Protection Error Alert */}
              {fraudError && (
                <div
                  role="alert"
                  className="p-3 rounded-xl bg-red-50 border border-red-200 flex items-start gap-2 text-xs font-semibold text-red-700"
                >
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{fraudError}</span>
                </div>
              )}

              {/* Cart Items List */}
              <div className="space-y-2.5">
                {lines.map(({ product, quantity, lineTotal, selectedSize, selectedColor }) => (
                  <div
                    key={`${product.id}-${selectedSize || ''}-${selectedColor || ''}`}
                    className="flex gap-3 p-3 rounded-2xl bg-[#F8FAFC] border border-slate-200/80"
                  >
                    <div className="w-20 h-16 rounded-xl overflow-hidden bg-white border border-slate-200/60 shrink-0">
                      <ProductArtwork product={product} lang={lang} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="text-sm font-bold text-[#111827] truncate">
                            {product.name[lang]}
                          </h3>
                          <p className="text-[11px] text-slate-500 truncate">
                            {product.packInfo[lang]}
                            {selectedSize ? ` · ${selectedSize}` : ''}
                            {selectedColor ? ` · ${selectedColor}` : ''}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(product.id)}
                          aria-label={`Remove ${product.name[lang]}`}
                          className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="mt-2 flex items-center justify-between gap-2">
                        <div className="inline-flex items-center gap-1 bg-white border border-slate-200 rounded-lg p-0.5">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(product.id, quantity - 1)}
                            aria-label={`Decrease ${product.name[lang]} quantity`}
                            className="w-7 h-7 rounded-md flex items-center justify-center text-[#111827] hover:bg-slate-100 cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-6 text-center text-xs font-bold tabular-nums">
                            {toLocalizedDigits(quantity, lang)}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateQty(product.id, Math.min(product.stock, quantity + 1))
                            }
                            aria-label={`Increase ${product.name[lang]} quantity`}
                            className="w-7 h-7 rounded-md flex items-center justify-center text-[#111827] hover:bg-slate-100 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <span className="text-sm font-extrabold text-[#F97316] tabular-nums">
                          {formatBdt(lineTotal, lang)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Coupon & Promo Code Box */}
              {coupons.some((c) => c.active) && (
                <div className="p-3 rounded-xl bg-[#F8FAFC] border border-slate-200/80 space-y-2">
                  <label
                    htmlFor="checkout-coupon-input"
                    className="text-xs font-bold text-[#111827] flex items-center gap-1.5"
                  >
                    <Tag className="w-3.5 h-3.5 text-[#F97316]" />
                    <span>{lang === 'bn' ? 'ডিসকাউন্ট কুপন কোড (যদি থাকে)' : 'Discount Coupon Code (Optional)'}</span>
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="checkout-coupon-input"
                      type="text"
                      value={couponInput}
                      onChange={(e) => {
                        setCouponInput(e.target.value.toUpperCase());
                        setCouponError(null);
                      }}
                      placeholder="e.g. ASHOL10"
                      className="flex-1 min-w-0 px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-mono uppercase focus:outline-none focus:border-[#F97316]"
                    />
                    {appliedCoupon ? (
                      <button
                        type="button"
                        onClick={() => {
                          setAppliedCoupon(null);
                          setCouponInput('');
                        }}
                        className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                      >
                        {lang === 'bn' ? 'বাদ দিন' : 'Remove'}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handleApplyCoupon}
                        className="px-3.5 py-2 rounded-lg bg-[#111827] hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
                      >
                        {lang === 'bn' ? 'প্রয়োগ করুন' : 'Apply'}
                      </button>
                    )}
                  </div>
                  {appliedCoupon && (
                    <p className="text-[11px] font-semibold text-emerald-700">
                      ✓ {appliedCoupon.code}{' '}
                      {lang === 'bn'
                        ? `প্রয়োগ হয়েছে — ${formatBdt(activeDiscount, lang)} ছাড়!`
                        : `applied — you save ${formatBdt(activeDiscount, lang)}!`}
                    </p>
                  )}
                  {couponError && (
                    <p className="text-[11px] font-semibold text-red-600" role="alert">
                      {couponError}
                    </p>
                  )}
                </div>
              )}

              {/* Simple Numbered Cash-on-Delivery Form */}
              <div className="pt-3 border-t border-slate-200 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Truck className="w-4 h-4 text-[#F97316]" />
                    <h3 className="text-sm font-extrabold text-[#111827]">
                      {lang === 'bn'
                        ? 'সহজ অর্ডার ফর্ম (ক্যাশ অন ডেলিভারি)'
                        : 'Easy Cash on Delivery Form'}
                    </h3>
                  </div>
                  <span className="text-[11px] font-semibold text-slate-500">
                    {lang === 'bn' ? 'মাত্র ১ মিনিটে অর্ডার' : '1-minute checkout'}
                  </span>
                </div>

                {/* Step 1: Customer Name */}
                <div>
                  <label
                    htmlFor="cod-name"
                    className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-[#111827]"
                  >
                    <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#111827] text-[10px] font-black text-white">
                      {stepNum(1)}
                    </span>
                    <span>{t.customerNameLabel}</span>
                    <span className="text-[#EA580C]">*</span>
                  </label>
                  <input
                    id="cod-name"
                    type="text"
                    required
                    maxLength={80}
                    value={customerName}
                    onChange={(e) => {
                      setCustomerName(e.target.value);
                      if (errors.customerName)
                        setErrors((prev) => ({ ...prev, customerName: undefined }));
                    }}
                    placeholder={t.customerNamePlaceholder}
                    className={`min-h-[46px] w-full px-3.5 py-2.5 rounded-xl border text-sm bg-white focus:outline-none focus:ring-2 transition-all ${
                      errors.customerName
                        ? 'border-red-500 focus:ring-red-100'
                        : 'border-slate-200 focus:border-[#F97316] focus:ring-[#F97316]/15'
                    }`}
                  />
                  {errors.customerName && (
                    <p className="text-xs text-red-600 mt-1 font-medium" role="alert">
                      {errors.customerName}
                    </p>
                  )}
                </div>

                {/* Step 2: Phone Number */}
                <div>
                  <label
                    htmlFor="cod-phone"
                    className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-[#111827]"
                  >
                    <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#111827] text-[10px] font-black text-white">
                      {stepNum(2)}
                    </span>
                    <span>{t.phoneLabel}</span>
                    <span className="text-[#EA580C]">*</span>
                  </label>
                  <input
                    id="cod-phone"
                    type="tel"
                    inputMode="numeric"
                    required
                    maxLength={20}
                    value={phone}
                    onChange={(e) => {
                      setPhone(e.target.value);
                      if (errors.phone) setErrors((prev) => ({ ...prev, phone: undefined }));
                    }}
                    placeholder={t.phonePlaceholder}
                    className={`min-h-[46px] w-full px-3.5 py-2.5 rounded-xl border text-sm bg-white focus:outline-none focus:ring-2 transition-all tabular-nums ${
                      errors.phone
                        ? 'border-red-500 focus:ring-red-100'
                        : 'border-slate-200 focus:border-[#F97316] focus:ring-[#F97316]/15'
                    }`}
                  />
                  {errors.phone && (
                    <p className="text-xs text-red-600 mt-1 font-medium" role="alert">
                      {errors.phone}
                    </p>
                  )}
                </div>

                {/* Steps 3 & 4: Searchable Bangladesh District -> Thana/Upazila Picker */}
                <BangladeshLocationPicker
                  lang={lang}
                  district={district}
                  thana={thana}
                  districtStepBadge={stepNum(3)}
                  thanaStepBadge={stepNum(4)}
                  brahmanbariaFee={brahmanbariaFee}
                  outsideFee={outsideFee}
                  districtError={errors.district}
                  thanaError={errors.thana}
                  onChange={({ district: nextD, thana: nextT, deliveryZone: nextZ }) => {
                    setDistrict(nextD);
                    setThana(nextT);
                    setDeliveryZone(nextZ);
                    if (errors.district || errors.thana) {
                      setErrors((prev) => ({
                        ...prev,
                        district: nextD ? undefined : prev.district,
                        thana: nextT ? undefined : prev.thana,
                      }));
                    }
                  }}
                />

                {/* Step 5: Street / House / Village / Area */}
                <div>
                  <label
                    htmlFor="cod-address"
                    className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-[#111827]"
                  >
                    <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#111827] text-[10px] font-black text-white">
                      {stepNum(5)}
                    </span>
                    <span>{t.addressLabel}</span>
                    <span className="text-[#EA580C]">*</span>
                  </label>
                  <textarea
                    id="cod-address"
                    rows={2}
                    required
                    maxLength={260}
                    value={address}
                    onChange={(e) => {
                      setAddress(e.target.value);
                      if (errors.address) setErrors((prev) => ({ ...prev, address: undefined }));
                    }}
                    placeholder={t.addressPlaceholder}
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-sm bg-white focus:outline-none focus:ring-2 transition-all resize-none ${
                      errors.address
                        ? 'border-red-500 focus:ring-red-100'
                        : 'border-slate-200 focus:border-[#F97316] focus:ring-[#F97316]/15'
                    }`}
                  />
                  {errors.address && (
                    <p className="text-xs text-red-600 mt-1 font-medium" role="alert">
                      {errors.address}
                    </p>
                  )}
                </div>

                {/* Optional Delivery Note */}
                <div>
                  <label htmlFor="cod-note" className="block mb-1 text-xs font-bold text-slate-600">
                    {lang === 'bn' ? 'অর্ডার নোট (ঐচ্ছিক)' : 'Delivery Note (Optional)'}
                  </label>
                  <input
                    id="cod-note"
                    type="text"
                    maxLength={180}
                    value={orderNote}
                    onChange={(e) => setOrderNote(e.target.value)}
                    placeholder={
                      lang === 'bn'
                        ? 'যেমন: বিকাল ৪টার পর কল করবেন'
                        : 'e.g. Call before delivery after 4 PM'
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs bg-white focus:outline-none focus:border-[#F97316]"
                  />
                </div>
              </div>
            </div>

            {/* Sticky Bill Summary & Confirm COD Button */}
            <div className="border-t border-slate-200 bg-[#F8FAFC] px-4 sm:px-6 py-4 pb-safe shrink-0 space-y-3">
              <div className="space-y-1.5 text-sm">
                <div className="flex items-center justify-between text-slate-600">
                  <span>{t.subtotalLabel}</span>
                  <span className="font-semibold text-[#111827] tabular-nums">
                    {formatBdt(totals.subtotal, lang)}
                  </span>
                </div>
                {totals.discountAmount > 0 && (
                  <div className="flex items-center justify-between text-emerald-700 font-semibold">
                    <span>
                      {lang === 'bn' ? 'কুপন ছাড়' : 'Coupon Discount'} ({appliedCoupon?.code})
                    </span>
                    <span className="tabular-nums">-{formatBdt(totals.discountAmount, lang)}</span>
                  </div>
                )}
                {totals.taxAmount > 0 && (
                  <div className="flex items-center justify-between text-slate-600">
                    <span>
                      {lang === 'bn' ? 'ভ্যাট/ট্যাক্স' : 'Tax'} ({taxRatePercent}%)
                    </span>
                    <span className="tabular-nums">{formatBdt(totals.taxAmount, lang)}</span>
                  </div>
                )}
                <div className="flex items-center justify-between text-slate-600">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#F97316]" />
                    {t.deliveryChargeLabel}
                    {district ? (
                      <span className="text-[11px] text-slate-400">({district})</span>
                    ) : null}
                  </span>
                  <span
                    className="font-semibold text-[#111827] tabular-nums"
                    data-testid="cod-delivery-charge"
                  >
                    {formatBdt(totals.deliveryCharge, lang)}
                  </span>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-slate-200 text-base font-extrabold text-[#111827]">
                  <span>{t.totalPayableLabel}</span>
                  <span
                    className="text-[#F97316] text-lg tabular-nums"
                    data-testid="cod-total-bill"
                  >
                    {formatBdt(totals.total, lang)}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-1.5 text-[11px] font-medium text-emerald-700">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>{t.codNote}</span>
              </div>

              <button
                type="submit"
                disabled={submitting}
                data-testid="confirm-cod-order-btn"
                className="w-full min-h-[50px] py-3 px-4 rounded-xl bg-[#F97316] hover:bg-[#EA580C] active:scale-[0.99] disabled:opacity-60 text-white text-sm font-extrabold shadow-md shadow-orange-500/20 flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{submitting ? t.placingOrder : t.confirmOrderBtn}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
