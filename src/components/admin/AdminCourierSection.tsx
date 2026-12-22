import { useMemo, useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  PackageCheck,
  Plus,
  Search,
  Send,
  Settings2,
  Truck,
} from 'lucide-react';
import type {
  CourierAccountConfig,
  CourierBookingRecord,
  CourierProviderId,
  Language,
  OrderRecord,
} from '../../types/store';
import { generateCourierTrackingCode } from '../../utils/erpEngine';
import { formatBdt, toLocalizedDigits } from '../../utils/commerce';

interface AdminCourierSectionProps {
  lang: Language;
  orders: OrderRecord[];
  accounts: CourierAccountConfig[];
  bookings: CourierBookingRecord[];
  preselectedOrderId?: string | null;
  onClearPreselectedOrder?: () => void;
  onAddBooking: (booking: CourierBookingRecord) => void;
  onUpdateBookingStatus: (bookingId: string, status: CourierBookingRecord['status']) => void;
  onSaveAccounts: (accounts: CourierAccountConfig[]) => void;
  onNotify: (msg: string) => void;
}

const PROVIDERS: { id: CourierProviderId; label: string }[] = [
  { id: 'steadfast', label: 'Steadfast Courier' },
  { id: 'pathao', label: 'Pathao Courier' },
  { id: 'redx', label: 'RedX Courier' },
];

export function AdminCourierSection({
  lang,
  orders,
  accounts,
  bookings,
  preselectedOrderId,
  onClearPreselectedOrder,
  onAddBooking,
  onUpdateBookingStatus,
  onSaveAccounts,
  onNotify,
}: AdminCourierSectionProps) {
  const [subTab, setSubTab] = useState<'book' | 'history' | 'accounts'>('book');
  const [selectedOrderId, setSelectedOrderId] = useState<string>(preselectedOrderId || '');
  const [selectedAccountId, setSelectedAccountId] = useState<string>(accounts[0]?.id || '');
  const [weightKg, setWeightKg] = useState('0.5');
  const [parcelQty, setParcelQty] = useState('1');
  const [codOverride, setCodOverride] = useState('');
  const [bookingBusy, setBookingBusy] = useState(false);
  const [trackingQuery, setTrackingQuery] = useState('');

  // Add account state
  const [newAccProvider, setNewAccProvider] = useState<CourierProviderId>('steadfast');
  const [newAccName, setNewAccName] = useState('');
  const [newAccMerchant, setNewAccMerchant] = useState('');
  const [newAccFeeBbaria, setNewAccFeeBbaria] = useState('60');
  const [newAccFeeOutside, setNewAccFeeOutside] = useState('110');

  const activeOrderId = preselectedOrderId || selectedOrderId;
  const bookableOrders = useMemo(
    () =>
      orders.filter(
        (o) => !o.deletedAtIso && o.status !== 'cancelled' && o.status !== 'returned'
      ),
    [orders]
  );

  const selectedOrder = useMemo(
    () => bookableOrders.find((o) => o.orderId === activeOrderId) || null,
    [bookableOrders, activeOrderId]
  );

  const activeAccount = useMemo(
    () => accounts.find((a) => a.id === selectedAccountId) || accounts[0] || null,
    [accounts, selectedAccountId]
  );

  const reportStats = useMemo(() => {
    const total = bookings.length;
    const delivered = bookings.filter((b) => b.status === 'delivered').length;
    const inTransit = bookings.filter((b) => b.status === 'in_transit' || b.status === 'picked' || b.status === 'booked').length;
    const totalCod = bookings.reduce((s, b) => s + b.codAmount, 0);
    const totalCharges = bookings.reduce((s, b) => s + b.deliveryCharge, 0);
    return { total, delivered, inTransit, totalCod, totalCharges };
  }, [bookings]);

  const filteredBookings = useMemo(() => {
    const q = trackingQuery.trim().toLowerCase();
    if (!q) return bookings;
    return bookings.filter(
      (b) =>
        b.trackingCode.toLowerCase().includes(q) ||
        b.orderId.toLowerCase().includes(q) ||
        b.customerName.toLowerCase().includes(q) ||
        b.phone.includes(q)
    );
  }, [bookings, trackingQuery]);

  const handleBookCourier = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedOrder || !activeAccount) return;
    setBookingBusy(true);
    try {
      const codAmount = Math.max(0, Math.round(Number(codOverride) || selectedOrder.total));
      const weight = Math.max(0.1, Number(weightKg) || 0.5);
      const qty = Math.max(1, Math.round(Number(parcelQty) || 1));
      const charge =
        selectedOrder.deliveryZone === 'brahmanbaria'
          ? activeAccount.defaultChargeBrahmanbaria
          : activeAccount.defaultChargeOutside;

      let trackingCode = generateCourierTrackingCode(activeAccount.provider, selectedOrder.orderId);
      let consignmentId = `CN-${Date.now().toString().slice(-6)}`;

      try {
        const res = await fetch('/api/admin/courier/book', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            provider: activeAccount.provider,
            orderId: selectedOrder.orderId,
            customerName: selectedOrder.customerName,
            phone: selectedOrder.phone,
            address: `${selectedOrder.address}${selectedOrder.thana ? `, ${selectedOrder.thana}` : ''}${selectedOrder.district ? `, ${selectedOrder.district}` : ''}`,
            codAmount,
            weightKg: weight,
            parcelQty: qty,
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as { trackingCode?: string; consignmentId?: string };
          if (data.trackingCode) trackingCode = data.trackingCode;
          if (data.consignmentId) consignmentId = data.consignmentId;
        }
      } catch {
        // Fallback to locally generated tracking consignment in static mode
      }

      const now = new Date().toISOString();
      onAddBooking({
        id: `cb_${Date.now()}`,
        orderId: selectedOrder.orderId,
        provider: activeAccount.provider,
        accountName: activeAccount.accountName,
        trackingCode,
        consignmentId,
        customerName: selectedOrder.customerName,
        phone: selectedOrder.phone,
        address: selectedOrder.address,
        codAmount,
        weightKg: weight,
        parcelQty: qty,
        deliveryCharge: charge,
        status: 'booked',
        bookedAtIso: now,
        updatedAtIso: now,
      });

      setSelectedOrderId('');
      setCodOverride('');
      onClearPreselectedOrder?.();
      setSubTab('history');
      onNotify(
        lang === 'bn'
          ? `কুরিয়ার বুকিং সফল! ট্র্যাকিং: ${trackingCode}`
          : `Courier booked! Tracking: ${trackingCode}`
      );
    } finally {
      setBookingBusy(false);
    }
  };

  const handleAddAccount = (e: FormEvent) => {
    e.preventDefault();
    if (newAccName.trim().length < 2) return;
    const next: CourierAccountConfig = {
      id: `cr_${Date.now()}`,
      provider: newAccProvider,
      accountName: newAccName.trim(),
      envPrefix: newAccProvider.toUpperCase(),
      defaultChargeBrahmanbaria: Math.max(0, Number(newAccFeeBbaria) || 60),
      defaultChargeOutside: Math.max(0, Number(newAccFeeOutside) || 110),
      active: true,
      sandboxMode: true,
      storeIdOrMerchant: newAccMerchant.trim() || undefined,
    };
    onSaveAccounts([...accounts, next]);
    setNewAccName('');
    setNewAccMerchant('');
    onNotify(lang === 'bn' ? 'নতুন কুরিয়ার অ্যাকাউন্ট যোগ হয়েছে' : 'Courier account added');
  };

  return (
    <div className="space-y-5">
      {/* Sub-tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-gray-200 pb-3">
        <button
          type="button"
          onClick={() => setSubTab('book')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold cursor-pointer ${
            subTab === 'book'
              ? 'bg-[#111827] text-white'
              : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
          }`}
        >
          <Send className="w-3.5 h-3.5 text-[#F97316]" />
          {lang === 'bn' ? 'কুরিয়ার বুকিং' : 'Book Parcel'}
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
          <PackageCheck className="w-3.5 h-3.5 text-[#F97316]" />
          {lang === 'bn' ? 'ট্র্যাকিং ও হিস্ট্রি' : 'Tracking & History'} ({toLocalizedDigits(bookings.length, lang)})
        </button>
        <button
          type="button"
          onClick={() => setSubTab('accounts')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold cursor-pointer ${
            subTab === 'accounts'
              ? 'bg-[#111827] text-white'
              : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
          }`}
        >
          <Settings2 className="w-3.5 h-3.5 text-[#F97316]" />
          {lang === 'bn' ? 'কুরিয়ার অ্যাকাউন্ট ও চার্জ' : 'Courier Accounts & Charges'}
        </button>
      </div>

      {/* Courier Delivery Report KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-500">
            {lang === 'bn' ? 'মোট বুকড পার্সেল' : 'Total Booked'}
          </p>
          <p className="mt-1.5 text-xl font-extrabold text-[#111827] tabular-nums">
            {toLocalizedDigits(reportStats.total, lang)}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-500">
            {lang === 'bn' ? 'ট্রানজিটে / ডেলিভার্ড' : 'In Transit / Delivered'}
          </p>
          <p className="mt-1.5 text-xl font-extrabold text-emerald-700 tabular-nums">
            {toLocalizedDigits(reportStats.inTransit, lang)} / {toLocalizedDigits(reportStats.delivered, lang)}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-500">
            {lang === 'bn' ? 'মোট COD কালেকশন' : 'Total COD Value'}
          </p>
          <p className="mt-1.5 text-xl font-extrabold text-[#111827] tabular-nums">
            {formatBdt(reportStats.totalCod, lang)}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-500">
            {lang === 'bn' ? 'মোট কুরিয়ার চার্জ' : 'Courier Charges'}
          </p>
          <p className="mt-1.5 text-xl font-extrabold text-[#EA580C] tabular-nums">
            {formatBdt(reportStats.totalCharges, lang)}
          </p>
        </div>
      </div>

      {subTab === 'book' && (
        <form onSubmit={handleBookCourier} className="bg-white rounded-xl border border-gray-200 p-5 space-y-4">
          <h2 className="text-sm font-extrabold text-[#111827] flex items-center gap-2">
            <Truck className="w-4 h-4 text-[#F97316]" />
            {lang === 'bn'
              ? 'Steadfast / Pathao / RedX পার্সেল বুকিং'
              : 'Book Parcel — Steadfast, Pathao & RedX'}
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                {lang === 'bn' ? 'অর্ডার সিলেক্ট করুন' : 'Select Order'}
              </label>
              <select
                value={activeOrderId}
                onChange={(e) => {
                  setSelectedOrderId(e.target.value);
                  onClearPreselectedOrder?.();
                }}
                required
                className="w-full px-3 py-2.5 rounded-lg border border-gray-300 bg-white text-xs font-semibold focus:border-[#F97316] focus:outline-none"
              >
                <option value="">{lang === 'bn' ? '-- অর্ডার বেছে নিন --' : '-- Choose an order --'}</option>
                {bookableOrders.map((o) => (
                  <option key={o.orderId} value={o.orderId}>
                    {o.orderId} — {o.customerName} ({o.phone}) · ৳{o.total}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                {lang === 'bn' ? 'কুরিয়ার অ্যাকাউন্ট' : 'Courier Account'}
              </label>
              <select
                value={activeAccount?.id || ''}
                onChange={(e) => setSelectedAccountId(e.target.value)}
                className="w-full px-3 py-2.5 rounded-lg border border-gray-300 bg-white text-xs font-semibold focus:border-[#F97316] focus:outline-none"
              >
                {accounts
                  .filter((a) => a.active)
                  .map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.accountName} ({a.provider.toUpperCase()})
                    </option>
                  ))}
              </select>
            </div>
          </div>

          {selectedOrder && (
            <div className="rounded-lg border border-gray-200 bg-[#F8FAFC] p-3.5 text-xs space-y-1">
              <p className="font-bold text-[#111827]">
                {lang === 'bn' ? 'অটোমেটিক কাস্টমার তথ্য:' : 'Auto-Transferred Customer Info:'}{' '}
                {selectedOrder.customerName} ({selectedOrder.phone})
              </p>
              <p className="text-gray-600">
                {selectedOrder.address}
                {selectedOrder.thana ? `, ${selectedOrder.thana}` : ''}
                {selectedOrder.district ? `, ${selectedOrder.district}` : ''}
              </p>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                {lang === 'bn' ? 'পার্সেল ওজন (কেজি)' : 'Parcel Weight (kg)'}
              </label>
              <input
                type="number"
                step="0.1"
                min={0.1}
                max={30}
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-gray-300 text-xs tabular-nums focus:border-[#F97316] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                {lang === 'bn' ? 'পার্সেল সংখ্যা' : 'Parcel Quantity'}
              </label>
              <input
                type="number"
                min={1}
                max={50}
                value={parcelQty}
                onChange={(e) => setParcelQty(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-gray-300 text-xs tabular-nums focus:border-[#F97316] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                {lang === 'bn' ? 'COD অ্যামাউন্ট (৳)' : 'Cash on Delivery Amount (৳)'}
              </label>
              <input
                type="number"
                min={0}
                value={codOverride || (selectedOrder ? String(selectedOrder.total) : '')}
                onChange={(e) => setCodOverride(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-gray-300 text-xs tabular-nums focus:border-[#F97316] focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={!selectedOrder || bookingBusy}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-extrabold disabled:opacity-50 cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
            {bookingBusy
              ? lang === 'bn'
                ? 'বুকিং হচ্ছে...'
                : 'Booking...'
              : lang === 'bn'
                ? 'কুরিয়ারে বুক করুন ও ট্র্যাকিং জেনারেট করুন'
                : 'Book Parcel & Generate Tracking'}
          </button>
        </form>
      )}

      {subTab === 'history' && (
        <div className="space-y-3">
          <div className="bg-white rounded-xl border border-gray-200 p-3.5 relative">
            <Search className="w-4 h-4 text-gray-400 absolute left-6 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={trackingQuery}
              onChange={(e) => setTrackingQuery(e.target.value)}
              placeholder={
                lang === 'bn'
                  ? 'ট্র্যাকিং নম্বর, অর্ডার আইডি বা ফোন দিয়ে পার্সেল খুঁজুন...'
                  : 'Track by tracking code, Order ID, or phone...'
              }
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-gray-200 text-xs focus:outline-none focus:border-[#F97316]"
            />
          </div>

          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F8FAFC] border-b border-gray-200 text-[11px] font-semibold uppercase text-gray-500">
                    <th className="py-3 px-4">{lang === 'bn' ? 'ট্র্যাকিং / অর্ডার' : 'Tracking / Order'}</th>
                    <th className="py-3 px-3">{lang === 'bn' ? 'কুরিয়ার' : 'Courier'}</th>
                    <th className="py-3 px-3">{lang === 'bn' ? 'কাস্টমার' : 'Customer'}</th>
                    <th className="py-3 px-3 text-right">COD / Charge</th>
                    <th className="py-3 px-4 text-right">{lang === 'bn' ? 'স্ট্যাটাস সিঙ্ক' : 'Sync Status'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredBookings.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-gray-500">
                        {lang === 'bn' ? 'কোনো কুরিয়ার বুকিং নেই' : 'No courier bookings yet'}
                      </td>
                    </tr>
                  ) : (
                    filteredBookings.map((b) => (
                      <tr key={b.id} className="hover:bg-[#F8FAFC]">
                        <td className="py-3 px-4">
                          <p className="font-mono font-extrabold text-[#EA580C]">{b.trackingCode}</p>
                          <p className="text-[11px] text-gray-500 font-mono">
                            {b.orderId} · {b.consignmentId}
                          </p>
                        </td>
                        <td className="py-3 px-3">
                          <p className="font-bold text-[#111827] uppercase">{b.provider}</p>
                          <p className="text-[11px] text-gray-500">
                            {b.weightKg}kg · {b.parcelQty} pc
                          </p>
                        </td>
                        <td className="py-3 px-3">
                          <p className="font-bold text-[#111827]">{b.customerName}</p>
                          <p className="text-[11px] font-mono text-gray-500">{b.phone}</p>
                        </td>
                        <td className="py-3 px-3 text-right tabular-nums whitespace-nowrap">
                          <p className="font-extrabold text-[#111827]">{formatBdt(b.codAmount, lang)}</p>
                          <p className="text-[11px] text-gray-500">
                            {lang === 'bn' ? 'চার্জ:' : 'Fee:'} {formatBdt(b.deliveryCharge, lang)}
                          </p>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <select
                            value={b.status}
                            onChange={(e) =>
                              onUpdateBookingStatus(
                                b.id,
                                e.target.value as CourierBookingRecord['status']
                              )
                            }
                            className="px-2.5 py-1.5 rounded-lg border border-gray-300 bg-white text-xs font-bold focus:border-[#F97316] focus:outline-none"
                          >
                            <option value="booked">Booked</option>
                            <option value="picked">Picked Up</option>
                            <option value="in_transit">In Transit</option>
                            <option value="delivered">Delivered</option>
                            <option value="returned">Returned</option>
                            <option value="cancelled">Cancelled</option>
                          </select>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {subTab === 'accounts' && (
        <div className="space-y-4">
          <form onSubmit={handleAddAccount} className="bg-white rounded-xl border border-gray-200 p-4 space-y-3">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-gray-600">
              {lang === 'bn' ? 'নতুন কুরিয়ার অ্যাকাউন্ট যোগ করুন' : 'Add Courier Account'}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
              <select
                value={newAccProvider}
                onChange={(e) => setNewAccProvider(e.target.value as CourierProviderId)}
                className="px-3 py-2 rounded-lg border border-gray-300 bg-white text-xs font-bold"
              >
                {PROVIDERS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={newAccName}
                onChange={(e) => setNewAccName(e.target.value)}
                placeholder={lang === 'bn' ? 'অ্যাকাউন্টের নাম' : 'Account Name'}
                required
                className="px-3 py-2 rounded-lg border border-gray-300 text-xs"
              />
              <input
                type="text"
                value={newAccMerchant}
                onChange={(e) => setNewAccMerchant(e.target.value)}
                placeholder="Merchant / Store ID"
                className="px-3 py-2 rounded-lg border border-gray-300 text-xs font-mono"
              />
              <div className="flex gap-1.5">
                <input
                  type="number"
                  value={newAccFeeBbaria}
                  onChange={(e) => setNewAccFeeBbaria(e.target.value)}
                  placeholder="Local ৳"
                  className="w-1/2 px-2 py-2 rounded-lg border border-gray-300 text-xs tabular-nums"
                />
                <input
                  type="number"
                  value={newAccFeeOutside}
                  onChange={(e) => setNewAccFeeOutside(e.target.value)}
                  placeholder="Outside ৳"
                  className="w-1/2 px-2 py-2 rounded-lg border border-gray-300 text-xs tabular-nums"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#111827] text-white text-xs font-bold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 text-[#F97316]" />
                {lang === 'bn' ? 'যোগ করুন' : 'Add'}
              </button>
            </div>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            {accounts.map((acc) => (
              <div
                key={acc.id}
                className="bg-white rounded-xl border border-gray-200 p-4 space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold uppercase text-[#EA580C]">
                    {acc.provider}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onSaveAccounts(
                        accounts.map((a) => (a.id === acc.id ? { ...a, active: !a.active } : a))
                      )
                    }
                    className={`px-2 py-0.5 rounded text-[11px] font-bold cursor-pointer ${
                      acc.active ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-100 text-gray-500'
                    }`}
                  >
                    {acc.active ? 'ACTIVE' : 'PAUSED'}
                  </button>
                </div>
                <p className="text-sm font-extrabold text-[#111827]">{acc.accountName}</p>
                <p className="text-[11px] text-gray-500 font-mono">
                  ID: {acc.storeIdOrMerchant || 'N/A'} · ENV: {acc.envPrefix}_API_KEY
                </p>
                <p className="text-xs text-gray-600 tabular-nums">
                  {lang === 'bn' ? 'লোকাল:' : 'Local:'} ৳{acc.defaultChargeBrahmanbaria} ·{' '}
                  {lang === 'bn' ? 'বাইরে:' : 'Outside:'} ৳{acc.defaultChargeOutside}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
