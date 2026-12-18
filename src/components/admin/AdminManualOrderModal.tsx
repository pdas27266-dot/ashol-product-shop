import { useMemo, useState, type FormEvent } from 'react';
import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import type {
  DeliveryZone,
  Language,
  OrderStatus,
  Product,
  StoreSettings,
} from '../../types/store';
import { formatBdt, formatFullDeliveryAddress, toLocalizedDigits } from '../../utils/commerce';
import { BangladeshLocationPicker } from '../BangladeshLocationPicker';

interface AdminManualOrderModalProps {
  open: boolean;
  lang: Language;
  products: Product[];
  settings: StoreSettings;
  onClose: () => void;
  onCreateManualOrder: (payload: {
    customerName: string;
    phone: string;
    district?: string;
    thana?: string;
    address: string;
    deliveryZone: DeliveryZone;
    items: { productId: string; quantity: number }[];
    status?: OrderStatus;
  }) => Promise<void>;
}

interface DraftLine {
  productId: string;
  quantity: number;
}

export function AdminManualOrderModal({
  open,
  lang,
  products,
  settings,
  onClose,
  onCreateManualOrder,
}: AdminManualOrderModalProps) {
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [district, setDistrict] = useState('Brahmanbaria');
  const [thana, setThana] = useState('');
  const [deliveryZone, setDeliveryZone] = useState<DeliveryZone>('brahmanbaria');
  const [address, setAddress] = useState('');
  const [status, setStatus] = useState<OrderStatus>('confirmed');
  const [selectedProductId, setSelectedProductId] = useState<string>(products[0]?.id || '');
  const [lines, setLines] = useState<DraftLine[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const productMap = useMemo(() => {
    const m = new Map<string, Product>();
    for (const p of products) m.set(p.id, p);
    return m;
  }, [products]);

  const subtotal = useMemo(() => {
    return lines.reduce((sum, line) => {
      const p = productMap.get(line.productId);
      return sum + (p ? p.price * line.quantity : 0);
    }, 0);
  }, [lines, productMap]);

  const deliveryFee =
    deliveryZone === 'outside'
      ? settings.outsideDeliveryFee
      : settings.brahmanbariaDeliveryFee;

  if (!open) return null;

  const handleAddLine = () => {
    const pid = selectedProductId || products[0]?.id;
    if (!pid) return;
    setLines((prev) => {
      const existing = prev.find((l) => l.productId === pid);
      if (existing) {
        return prev.map((l) =>
          l.productId === pid ? { ...l, quantity: Math.min(50, l.quantity + 1) } : l
        );
      }
      return [...prev, { productId: pid, quantity: 1 }];
    });
  };

  const handleQtyDelta = (productId: string, delta: number) => {
    setLines((prev) =>
      prev
        .map((l) =>
          l.productId === productId ? { ...l, quantity: l.quantity + delta } : l
        )
        .filter((l) => l.quantity > 0)
    );
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (customerName.trim().length < 2) {
      setErrorMsg(lang === 'bn' ? 'কাস্টমারের নাম লিখুন।' : 'Enter customer name.');
      return;
    }
    if (!/^(?:\+?88)?01[3-9]\d{8}$/.test(phone.trim())) {
      setErrorMsg(
        lang === 'bn'
          ? 'সঠিক ১১ ডিজিটের মোবাইল নম্বর দিন (01XXXXXXXXX)।'
          : 'Enter a valid 11-digit Bangladesh phone number (01XXXXXXXXX).'
      );
      return;
    }
    if (!district.trim() || !thana.trim()) {
      setErrorMsg(
        lang === 'bn' ? 'জেলা ও থানা নির্বাচন করুন।' : 'Select district and thana.'
      );
      return;
    }
    if (address.trim().length < 4) {
      setErrorMsg(lang === 'bn' ? 'বাসা, গ্রাম বা রোডের নাম লিখুন।' : 'Enter house, village, or road details.');
      return;
    }
    if (lines.length === 0) {
      setErrorMsg(
        lang === 'bn' ? 'অন্তত একটি প্রোডাক্ট যোগ করুন।' : 'Add at least one product to the order.'
      );
      return;
    }

    setSubmitting(true);
    try {
      await onCreateManualOrder({
        customerName: customerName.trim(),
        phone: phone.trim(),
        district: district.trim(),
        thana: thana.trim(),
        address: formatFullDeliveryAddress(address, thana, district),
        deliveryZone,
        items: lines,
        status,
      });
      setCustomerName('');
      setPhone('');
      setDistrict('Brahmanbaria');
      setThana('');
      setDeliveryZone('brahmanbaria');
      setAddress('');
      setLines([]);
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not create order.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={lang === 'bn' ? 'ম্যানুয়াল COD অর্ডার তৈরি' : 'Create Manual COD Order'}
    >
      <div className="w-full max-w-xl bg-white rounded-2xl border border-gray-200 overflow-hidden max-h-[92vh] flex flex-col">
        <div className="px-5 py-4 bg-[#111827] text-white flex items-center justify-between">
          <div>
            <h2 className="text-sm font-extrabold flex items-center gap-2">
              <ShoppingBag className="w-4 h-4 text-[#F97316]" />
              {lang === 'bn'
                ? 'ম্যানুয়াল COD অর্ডার (ফোন / হোয়াটসঅ্যাপ / ফেসবুক)'
                : 'Create Manual COD Order (Phone / WhatsApp / FB)'}
            </h2>
            <p className="text-[11px] text-gray-300 mt-0.5">
              {lang === 'bn'
                ? 'স্টক অটো আপডেট হবে এবং পার্সেল স্লিপ প্রিন্ট করা যাবে'
                : 'Automatically updates inventory stock & generates printable parcel slip'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-300 hover:text-white hover:bg-white/10"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 overflow-y-auto space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                {lang === 'bn' ? 'কাস্টমারের নাম *' : 'Customer Name *'}
              </label>
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder={lang === 'bn' ? 'যেমন: তানিয়া আক্তার' : 'e.g., Tania Akter'}
                className="w-full px-3 py-2 rounded-lg border border-gray-300 text-xs focus:outline-none focus:border-[#F97316]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                {lang === 'bn' ? 'মোবাইল নম্বর *' : 'Phone Number *'}
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="017XXXXXXXX"
                className="w-full px-3 py-2 rounded-lg border border-gray-300 text-xs tabular-nums focus:outline-none focus:border-[#F97316]"
              />
            </div>
          </div>

          <BangladeshLocationPicker
            lang={lang}
            district={district}
            thana={thana}
            compact
            brahmanbariaFee={settings.brahmanbariaDeliveryFee}
            outsideFee={settings.outsideDeliveryFee}
            onChange={({ district: nextD, thana: nextT, deliveryZone: nextZ }) => {
              setDistrict(nextD);
              setThana(nextT);
              setDeliveryZone(nextZ);
            }}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                {lang === 'bn' ? 'বাসা / রোড / গ্রাম *' : 'House / Village / Road *'}
              </label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder={
                  lang === 'bn' ? 'বাসা ১২, কলেজ পাড়া' : 'House 12, College Para'
                }
                className="w-full px-3 py-2 rounded-lg border border-gray-300 text-xs focus:outline-none focus:border-[#F97316]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                {lang === 'bn' ? 'প্রাথমিক স্ট্যাটাস' : 'Initial Status'}
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as OrderStatus)}
                className="w-full px-3 py-2 rounded-lg border border-gray-300 bg-white text-xs font-semibold focus:outline-none focus:border-[#F97316]"
              >
                <option value="confirmed">{lang === 'bn' ? 'কনফার্মড' : 'Confirmed'}</option>
                <option value="pending">{lang === 'bn' ? 'পেন্ডিং' : 'Pending'}</option>
                <option value="shipped">{lang === 'bn' ? 'শিপড' : 'Shipped'}</option>
              </select>
            </div>
          </div>

          {/* Product Picker */}
          <div className="rounded-xl border border-gray-200 bg-[#F8FAFC] p-3.5 space-y-3">
            <label className="block text-xs font-bold text-[#111827]">
              {lang === 'bn' ? 'প্রোডাক্ট যোগ করুন *' : 'Add Products *'}
            </label>
            <div className="flex gap-2">
              <select
                value={selectedProductId || products[0]?.id || ''}
                onChange={(e) => setSelectedProductId(e.target.value)}
                className="flex-1 min-w-0 px-3 py-2 rounded-lg border border-gray-300 bg-white text-xs focus:outline-none focus:border-[#F97316]"
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name[lang]} — ৳{p.price} (Stock: {p.stock})
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleAddLine}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-[#111827] hover:bg-gray-800 text-white text-xs font-bold shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                {lang === 'bn' ? 'যোগ' : 'Add'}
              </button>
            </div>

            {lines.length > 0 && (
              <div className="divide-y divide-gray-200 bg-white rounded-lg border border-gray-200">
                {lines.map((line) => {
                  const p = productMap.get(line.productId);
                  if (!p) return null;
                  return (
                    <div
                      key={line.productId}
                      className="px-3 py-2 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-[#111827] truncate">{p.name[lang]}</p>
                        <p className="text-[11px] text-gray-500 tabular-nums">
                          {formatBdt(p.price, lang)} × {toLocalizedDigits(line.quantity, lang)} ={' '}
                          <strong className="text-[#111827]">
                            {formatBdt(p.price * line.quantity, lang)}
                          </strong>
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleQtyDelta(line.productId, -1)}
                          className="w-6 h-6 rounded border border-gray-200 flex items-center justify-center hover:bg-gray-100"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-5 text-center font-bold tabular-nums">
                          {line.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleQtyDelta(line.productId, 1)}
                          className="w-6 h-6 rounded border border-gray-200 flex items-center justify-center hover:bg-gray-100"
                          aria-label="Increase quantity"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleQtyDelta(line.productId, -line.quantity)}
                          className="p-1 text-gray-400 hover:text-red-600"
                          aria-label="Remove item"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="rounded-lg bg-[#111827] text-white px-4 py-3 flex items-center justify-between text-xs tabular-nums">
            <span className="text-gray-300">
              {lang === 'bn' ? 'মোট COD (ডেলিভারি সহ)' : 'Total COD (with delivery)'}
            </span>
            <span className="text-base font-extrabold text-[#F97316]">
              {formatBdt(subtotal + (lines.length > 0 ? deliveryFee : 0), lang)}
            </span>
          </div>

          {errorMsg && <p className="text-xs font-semibold text-red-600">{errorMsg}</p>}

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-gray-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-gray-200 text-xs font-bold text-gray-700 hover:bg-gray-50"
            >
              {lang === 'bn' ? 'বাতিল' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-lg bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-bold transition-colors disabled:opacity-50"
            >
              {submitting
                ? lang === 'bn'
                  ? 'তৈরি হচ্ছে...'
                  : 'Creating...'
                : lang === 'bn'
                  ? 'অর্ডার সংরক্ষণ করুন'
                  : 'Save Manual Order'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
