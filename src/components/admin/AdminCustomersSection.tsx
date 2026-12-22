import { useMemo, useState } from 'react';
import {
  Ban,
  History,
  MessageCircle,
  PhoneCall,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import type { AdminCustomerSummary, Language, OrderRecord, StoreSettings } from '../../types/store';
import { buildCustomerDirectory } from '../../utils/erpEngine';
import { formatBdt, normalizeBangladeshPhone, toLocalizedDigits } from '../../utils/commerce';

interface AdminCustomersSectionProps {
  lang: Language;
  orders: OrderRecord[];
  blockedPhones: string[];
  deletedCustomerPhones: string[];
  settings: StoreSettings;
  onToggleBlockPhone: (phone: string) => void;
  onSoftDeleteCustomer: (phone: string) => void;
  onSaveFraudSettings: (patch: { hourlyOrderLimit: number; duplicateWindowMinutes: number }) => void;
  onNotify: (msg: string) => void;
}

export function AdminCustomersSection({
  lang,
  orders,
  blockedPhones,
  deletedCustomerPhones,
  settings,
  onToggleBlockPhone,
  onSoftDeleteCustomer,
  onSaveFraudSettings,
  onNotify,
}: AdminCustomersSectionProps) {
  const [search, setSearch] = useState('');
  const [riskFilter, setRiskFilter] = useState<'all' | 'low' | 'medium' | 'high' | 'blocked'>('all');
  const [historyCustomer, setHistoryCustomer] = useState<AdminCustomerSummary | null>(null);
  const [hourlyLimit, setHourlyLimit] = useState(String(settings.hourlyOrderLimit ?? 4));
  const [dupWindow, setDupWindow] = useState(String(settings.duplicateWindowMinutes ?? 10));

  const customers = useMemo(
    () =>
      buildCustomerDirectory(orders, blockedPhones, deletedCustomerPhones).filter(
        (c) => !c.deletedAtIso
      ),
    [orders, blockedPhones, deletedCustomerPhones]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers.filter((c) => {
      if (riskFilter === 'blocked' && !c.blocked) return false;
      if (riskFilter !== 'all' && riskFilter !== 'blocked' && c.riskLevel !== riskFilter) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.phone.includes(q) ||
        c.address.toLowerCase().includes(q)
      );
    });
  }, [customers, search, riskFilter]);

  const highRiskCount = useMemo(
    () => customers.filter((c) => c.riskLevel === 'high' || c.blocked).length,
    [customers]
  );

  const customerOrders = useMemo(() => {
    if (!historyCustomer) return [];
    const target = normalizeBangladeshPhone(historyCustomer.phone);
    return orders.filter(
      (o) => !o.deletedAtIso && normalizeBangladeshPhone(o.phone) === target
    );
  }, [historyCustomer, orders]);

  const handleSaveGuard = () => {
    const h = Math.max(1, Math.min(50, Math.round(Number(hourlyLimit) || 4)));
    const d = Math.max(1, Math.min(180, Math.round(Number(dupWindow) || 10)));
    onSaveFraudSettings({ hourlyOrderLimit: h, duplicateWindowMinutes: d });
    onNotify(
      lang === 'bn'
        ? 'ফেক অর্ডার প্রোটেকশন সেটিংস সেভ হয়েছে'
        : 'Fake-order protection settings saved'
    );
  };

  return (
    <div className="space-y-5">
      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-500">
            {lang === 'bn' ? 'মোট কাস্টমার' : 'Total Customers'}
          </p>
          <p className="mt-1.5 text-xl font-extrabold text-[#111827] tabular-nums">
            {toLocalizedDigits(customers.length, lang)}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-500">
            {lang === 'bn' ? 'রিপিট কাস্টমার' : 'Repeat Buyers'}
          </p>
          <p className="mt-1.5 text-xl font-extrabold text-emerald-700 tabular-nums">
            {toLocalizedDigits(customers.filter((c) => c.orderCount >= 2).length, lang)}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-500">
            {lang === 'bn' ? 'রিস্ক / ফ্ল্যাগড' : 'High Risk / Flagged'}
          </p>
          <p className="mt-1.5 text-xl font-extrabold text-amber-700 tabular-nums">
            {toLocalizedDigits(highRiskCount, lang)}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-500">
            {lang === 'bn' ? 'ব্লকড নম্বর' : 'Blocked Phones'}
          </p>
          <p className="mt-1.5 text-xl font-extrabold text-red-600 tabular-nums">
            {toLocalizedDigits(blockedPhones.length, lang)}
          </p>
        </div>
      </div>

      {/* Fake Order Protection Rules Card */}
      <div className="bg-white rounded-xl border border-gray-200 p-4 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-sm font-extrabold text-[#111827] flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-[#F97316]" />
            {lang === 'bn'
              ? 'ফেক অর্ডার প্রোটেকশন ও লিমিটেশন'
              : 'Fake Order Protection & Rate Guard'}
          </h2>
          <p className="text-xs text-gray-500">
            {lang === 'bn'
              ? 'একই নম্বর থেকে ডুপ্লিকেট অর্ডার ও ঘণ্টায় অতিরিক্ত ফেক অর্ডার স্বয়ংক্রিয়ভাবে ব্লক করুন।'
              : 'Automatically blocks duplicate orders, suspicious phone numbers, and excessive hourly checkout attempts.'}
          </p>
        </div>
        <div className="flex flex-wrap items-end gap-2.5">
          <div>
            <label className="block text-[11px] font-bold text-gray-600 mb-1">
              {lang === 'bn' ? 'ঘণ্টায় সর্বোচ্চ অর্ডার' : 'Hourly Order Limit'}
            </label>
            <input
              type="number"
              min={1}
              max={50}
              value={hourlyLimit}
              onChange={(e) => setHourlyLimit(e.target.value)}
              className="w-28 px-3 py-1.5 rounded-lg border border-gray-300 text-xs tabular-nums focus:border-[#F97316] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-gray-600 mb-1">
              {lang === 'bn' ? 'ডুপ্লিকেট উইন্ডো (মিনিট)' : 'Duplicate Window (min)'}
            </label>
            <input
              type="number"
              min={1}
              max={180}
              value={dupWindow}
              onChange={(e) => setDupWindow(e.target.value)}
              className="w-32 px-3 py-1.5 rounded-lg border border-gray-300 text-xs tabular-nums focus:border-[#F97316] focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={handleSaveGuard}
            className="px-4 py-2 rounded-lg bg-[#111827] hover:bg-gray-800 text-white text-xs font-bold cursor-pointer"
          >
            {lang === 'bn' ? 'গার্ড সেভ করুন' : 'Save Guard'}
          </button>
        </div>
      </div>

      {/* Search & Risk Filter */}
      <div className="bg-white rounded-xl border border-gray-200 p-4 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex-1 min-w-[200px] relative">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              lang === 'bn' ? 'নাম, ফোন নম্বর বা ঠিকানা খুঁজুন...' : 'Search by name, phone, or address...'
            }
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-gray-200 text-xs focus:outline-none focus:border-[#F97316]"
          />
        </div>
        <select
          value={riskFilter}
          onChange={(e) => setRiskFilter(e.target.value as typeof riskFilter)}
          className="px-3 py-2 rounded-lg border border-gray-200 bg-white text-xs font-semibold text-gray-700 focus:outline-none focus:border-[#F97316]"
        >
          <option value="all">{lang === 'bn' ? 'সব রিস্ক লেভেল' : 'All Risk Levels'}</option>
          <option value="low">{lang === 'bn' ? 'নিরাপদ (Low)' : 'Low Risk'}</option>
          <option value="medium">{lang === 'bn' ? 'মাঝারি (Medium)' : 'Medium Risk'}</option>
          <option value="high">{lang === 'bn' ? 'উচ্চ রিস্ক (High)' : 'High Risk'}</option>
          <option value="blocked">{lang === 'bn' ? 'ব্লকড নম্বর' : 'Blocked Only'}</option>
        </select>
      </div>

      {/* Customer Table */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-gray-200 text-[11px] font-semibold uppercase tracking-wide text-gray-500">
                <th className="py-3 px-4">{lang === 'bn' ? 'কাস্টমার' : 'Customer'}</th>
                <th className="py-3 px-3 text-center">{lang === 'bn' ? 'মোট / ডেলি / বাতিল' : 'Orders / Del / Canc'}</th>
                <th className="py-3 px-3 text-right">{lang === 'bn' ? 'সাকসেস রেট' : 'Success %'}</th>
                <th className="py-3 px-3 text-right">{lang === 'bn' ? 'মোট খরচ' : 'Total Spent'}</th>
                <th className="py-3 px-3 text-center">{lang === 'bn' ? 'রিস্ক' : 'Risk'}</th>
                <th className="py-3 px-4 text-right">{lang === 'bn' ? 'অ্যাকশন' : 'Actions'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-gray-500">
                    {lang === 'bn' ? 'কোনো কাস্টমার পাওয়া যায়নি' : 'No customers found'}
                  </td>
                </tr>
              ) : (
                filtered.map((customer) => {
                  const waPhone = normalizeBangladeshPhone(customer.phone).replace(/^0/, '880');
                  return (
                    <tr key={customer.id} className="hover:bg-[#F8FAFC]">
                      <td className="py-3 px-4">
                        <p className="font-bold text-[#111827]">{customer.name}</p>
                        <p className="text-[11px] font-mono text-gray-500">{customer.phone}</p>
                        <p className="text-[11px] text-gray-400 truncate max-w-[220px]">
                          {customer.address}
                        </p>
                      </td>
                      <td className="py-3 px-3 text-center tabular-nums whitespace-nowrap">
                        <strong className="text-[#111827]">{customer.orderCount}</strong> /{' '}
                        <span className="text-emerald-700 font-bold">{customer.deliveredCount}</span> /{' '}
                        <span className="text-red-600 font-bold">{customer.cancelledCount}</span>
                      </td>
                      <td className="py-3 px-3 text-right font-extrabold tabular-nums">
                        <span
                          className={
                            customer.successRatePercent >= 75
                              ? 'text-emerald-700'
                              : customer.successRatePercent >= 45
                                ? 'text-amber-700'
                                : 'text-red-600'
                          }
                        >
                          {toLocalizedDigits(customer.successRatePercent, lang)}%
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right font-bold text-[#111827] tabular-nums whitespace-nowrap">
                        {formatBdt(customer.totalSpent, lang)}
                      </td>
                      <td className="py-3 px-3 text-center whitespace-nowrap">
                        <span
                          className={`text-[11px] font-extrabold uppercase ${
                            customer.blocked
                              ? 'text-red-700'
                              : customer.riskLevel === 'high'
                                ? 'text-red-600'
                                : customer.riskLevel === 'medium'
                                  ? 'text-amber-700'
                                  : 'text-emerald-700'
                          }`}
                        >
                          {customer.blocked
                            ? lang === 'bn'
                              ? 'ব্লকড'
                              : 'BLOCKED'
                            : customer.riskLevel}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <a
                            href={`tel:${normalizeBangladeshPhone(customer.phone)}`}
                            className="p-1.5 rounded text-blue-600 hover:bg-blue-50"
                            title="Call customer"
                          >
                            <PhoneCall className="w-3.5 h-3.5" />
                          </a>
                          <a
                            href={`https://wa.me/${waPhone}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1.5 rounded text-emerald-600 hover:bg-emerald-50"
                            title="WhatsApp customer"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                          </a>
                          <button
                            type="button"
                            onClick={() => setHistoryCustomer(customer)}
                            className="p-1.5 rounded text-gray-600 hover:bg-gray-100 cursor-pointer"
                            title={lang === 'bn' ? 'অর্ডার হিস্ট্রি' : 'Order History'}
                          >
                            <History className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onToggleBlockPhone(customer.phone)}
                            className={`p-1.5 rounded cursor-pointer ${
                              customer.blocked
                                ? 'text-emerald-700 hover:bg-emerald-50'
                                : 'text-red-600 hover:bg-red-50'
                            }`}
                            title={customer.blocked ? 'Unblock phone' : 'Block phone'}
                          >
                            {customer.blocked ? (
                              <ShieldCheck className="w-3.5 h-3.5" />
                            ) : (
                              <Ban className="w-3.5 h-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => onSoftDeleteCustomer(customer.phone)}
                            className="p-1.5 rounded text-gray-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                            title={lang === 'bn' ? 'ট্র্যাশে পাঠান' : 'Move to Trash'}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Customer Order History Modal */}
      {historyCustomer && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-gray-200 max-w-xl w-full max-h-[85vh] flex flex-col overflow-hidden">
            <div className="px-5 py-3.5 border-b border-gray-200 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-extrabold text-[#111827]">{historyCustomer.name}</h3>
                <p className="text-xs font-mono text-gray-500">{historyCustomer.phone}</p>
              </div>
              <button
                type="button"
                onClick={() => setHistoryCustomer(null)}
                className="p-1.5 rounded-lg text-gray-500 hover:bg-gray-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto space-y-2.5">
              {customerOrders.map((order) => (
                <div
                  key={order.orderId}
                  className="p-3 rounded-xl border border-gray-200 bg-[#F8FAFC] flex items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <p className="font-mono font-bold text-[#111827]">{order.orderId}</p>
                    <p className="text-[11px] text-gray-500">
                      {new Date(order.createdAtIso).toLocaleDateString()} · {order.status}
                    </p>
                  </div>
                  <p className="font-extrabold text-[#111827] tabular-nums">
                    {formatBdt(order.total, lang)}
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
