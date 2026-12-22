import { useMemo, useState, type FormEvent } from 'react';
import {
  Calculator,
  Download,
  Percent,
  Plus,
  Receipt,
  Trash2,
  Truck,
  TrendingUp,
} from 'lucide-react';
import type {
  AdminExpense,
  ExpenseCategory,
  Language,
  OrderRecord,
  Product,
} from '../../types/store';
import { formatSignedBdt, type AdminMetricsSummary } from '../../utils/admin';
import {
  buildFinancialReportCsv,
  buildPeriodSalesSummary,
  buildProductProfitAndStockReport,
  calculateIndividualOrderProfit,
} from '../../utils/erpEngine';
import { formatBdt, toLocalizedDigits } from '../../utils/commerce';

interface AdminFinanceSectionProps {
  lang: Language;
  orders?: OrderRecord[];
  products?: Product[];
  metrics: AdminMetricsSummary;
  expenses: AdminExpense[];
  splitScope: 'active' | 'delivered';
  onChangeSplitScope: (scope: 'active' | 'delivered') => void;
  deductDeliveryCost: boolean;
  onChangeDeductDeliveryCost: (val: boolean) => void;
  onAddExpense: (payload: {
    title: string;
    category: ExpenseCategory;
    amount: number;
    dateIso: string;
    note: string;
  }) => Promise<void>;
  onDeleteExpense: (expenseId: string) => Promise<void>;
}

const EXPENSE_CATEGORIES: { id: ExpenseCategory; en: string; bn: string }[] = [
  { id: 'packaging', en: 'Packaging & Tape', bn: 'প্যাকেজিং ও টেপ' },
  { id: 'marketing', en: 'Advertising & Marketing', bn: 'মার্কেটিং ও অ্যাডস' },
  { id: 'courier', en: 'Courier & Delivery Expense', bn: 'কুরিয়ার ও ডেলিভারি খরচ' },
  { id: 'payment_gateway', en: 'Payment Gateway Charges', bn: 'পেমেন্ট গেটওয়ে চার্জ' },
  { id: 'restock', en: 'Stock Purchase', bn: 'স্টক ক্রয়' },
  { id: 'other', en: 'Other Business Expense', bn: 'অন্যান্য খরচ' },
];

export function AdminFinanceSection({
  lang,
  orders = [],
  products = [],
  metrics,
  expenses,
  splitScope,
  onChangeSplitScope,
  deductDeliveryCost,
  onChangeDeductDeliveryCost,
  onAddExpense,
  onDeleteExpense,
}: AdminFinanceSectionProps) {
  const [activeTab, setActiveTab] = useState<'pnl' | 'order_profit' | 'product_profit'>('pnl');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('packaging');
  const [amount, setAmount] = useState('');
  const [dateIso, setDateIso] = useState(() => new Date().toISOString().slice(0, 10));
  const [note, setNote] = useState('');
  const [filterCategory, setFilterCategory] = useState<ExpenseCategory | 'all'>('all');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const activeOrders = useMemo(() => orders.filter((o) => !o.deletedAtIso), [orders]);
  const ledgerTotal = useMemo(() => expenses.reduce((sum, e) => sum + e.amount, 0), [expenses]);
  const periodSummary = useMemo(
    () => buildPeriodSalesSummary(activeOrders, products),
    [activeOrders, products]
  );
  const productProfitReport = useMemo(
    () => buildProductProfitAndStockReport(products, activeOrders),
    [products, activeOrders]
  );

  const filteredExpenses = useMemo(() => {
    if (filterCategory === 'all') return expenses;
    return expenses.filter((e) => e.category === filterCategory);
  }, [expenses, filterCategory]);

  const categoryLabel = (cat: ExpenseCategory) => {
    const match = EXPENSE_CATEGORIES.find((c) => c.id === cat);
    return match ? match[lang] : cat;
  };

  const handleExportFinancialCsv = () => {
    const csv = buildFinancialReportCsv(activeOrders, products, expenses);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ashol-financial-pnl-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleSubmitExpense = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const numAmount = Math.round(Number(amount));
    if (title.trim().length < 2) {
      setErrorMsg(lang === 'bn' ? 'খরচের শিরোনাম লিখুন।' : 'Enter an expense title.');
      return;
    }
    if (!Number.isFinite(numAmount) || numAmount < 1) {
      setErrorMsg(lang === 'bn' ? 'সঠিক টাকার পরিমাণ দিন।' : 'Enter a valid BDT amount.');
      return;
    }
    setSubmitting(true);
    try {
      await onAddExpense({
        title: title.trim(),
        category,
        amount: numAmount,
        dateIso,
        note: note.trim(),
      });
      setTitle('');
      setAmount('');
      setNote('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save expense.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6" data-testid="admin-finance-section">
      {/* Finance Sub-Tabs + Export CSV */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-xl border border-gray-200 p-3">
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'pnl' as const, en: 'P&L & Expense Ledger', bn: 'লাভ-ক্ষতি ও খরচ' },
            { id: 'order_profit' as const, en: 'Order-Wise Profit', bn: 'অর্ডারভিত্তিক লাভ' },
            { id: 'product_profit' as const, en: 'Product-Wise Profit', bn: 'প্রোডাক্টভিত্তিক লাভ' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-[#111827] text-white'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              {tab[lang]}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={handleExportFinancialCsv}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-gray-200 hover:bg-gray-50 text-xs font-bold text-[#111827] cursor-pointer"
        >
          <Download className="w-3.5 h-3.5 text-[#F97316]" />
          {lang === 'bn' ? 'ফাইন্যান্স রিপোর্ট CSV' : 'Export Financial CSV'}
        </button>
      </div>

      {/* Daily & Monthly Profit Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <p className="text-[11px] font-bold uppercase text-gray-500">
            {lang === 'bn' ? 'আজকের লাভ (Daily Profit)' : 'Daily Profit (Today)'}
          </p>
          <p className="mt-1.5 text-xl font-extrabold text-emerald-700 tabular-nums">
            {formatSignedBdt(periodSummary.todayProfit, lang)}
          </p>
          <p className="text-[11px] text-gray-500 mt-0.5 tabular-nums">
            {lang === 'bn' ? 'বিক্রি:' : 'Sales:'} {formatBdt(periodSummary.todaySales, lang)}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <p className="text-[11px] font-bold uppercase text-gray-500">
            {lang === 'bn' ? 'এই মাসের লাভ (Monthly Profit)' : 'Monthly Profit'}
          </p>
          <p className="mt-1.5 text-xl font-extrabold text-emerald-700 tabular-nums">
            {formatSignedBdt(periodSummary.monthProfit, lang)}
          </p>
          <p className="text-[11px] text-gray-500 mt-0.5 tabular-nums">
            {lang === 'bn' ? 'বিক্রি:' : 'Sales:'} {formatBdt(periodSummary.monthSales, lang)}
          </p>
        </div>
        <div className="bg-[#111827] text-white rounded-xl p-4">
          <p className="text-[11px] font-bold uppercase text-orange-300">
            {lang === 'bn' ? 'সর্বমোট নেট লাভ' : 'Net Profit (After Expenses)'}
          </p>
          <p className="mt-1.5 text-xl font-extrabold tabular-nums">
            {formatSignedBdt(metrics.netProfit, lang)}
          </p>
          <p className="text-[11px] text-gray-300 mt-0.5 tabular-nums">
            {lang === 'bn' ? 'মার্জিন:' : 'Margin:'} {toLocalizedDigits(metrics.profitMarginPercent, lang)}%
          </p>
        </div>
      </div>

      {activeTab === 'order_profit' && (
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h3 className="text-sm font-extrabold text-[#111827] mb-3">
            {lang === 'bn' ? 'প্রতিটি অর্ডারের লাভ-ক্ষতি বিশ্লেষণ' : 'Individual Order Profit Breakdown'}
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-gray-200 text-[11px] uppercase text-gray-500">
                  <th className="py-2 pr-3">Order ID</th>
                  <th className="py-2 pr-3">Customer</th>
                  <th className="py-2 pr-3">Date</th>
                  <th className="py-2 pr-3 text-right">Revenue</th>
                  <th className="py-2 pr-3 text-right">Purchase Cost</th>
                  <th className="py-2 text-right">Order Profit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 tabular-nums">
                {activeOrders.slice(0, 40).map((order) => {
                  const p = calculateIndividualOrderProfit(order, products);
                  return (
                    <tr key={order.orderId} className="hover:bg-[#F8FAFC]">
                      <td className="py-2.5 pr-3 font-mono font-bold text-[#111827]">{order.orderId}</td>
                      <td className="py-2.5 pr-3">{order.customerName}</td>
                      <td className="py-2.5 pr-3 text-gray-500">{order.createdAtIso.slice(0, 10)}</td>
                      <td className="py-2.5 pr-3 text-right font-semibold">{formatBdt(p.revenue, lang)}</td>
                      <td className="py-2.5 pr-3 text-right text-red-600">{formatBdt(p.cogs, lang)}</td>
                      <td className="py-2.5 text-right font-extrabold text-emerald-700">
                        {formatSignedBdt(p.profit, lang)} ({p.marginPercent}%)
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'product_profit' && (
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h3 className="text-sm font-extrabold text-[#111827] mb-3">
            {lang === 'bn' ? 'প্রোডাক্টভিত্তিক লাভের রিপোর্ট' : 'Product-Wise Profit Report'}
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-gray-200 text-[11px] uppercase text-gray-500">
                  <th className="py-2 pr-3">Product</th>
                  <th className="py-2 pr-3 text-right">Units Sold</th>
                  <th className="py-2 pr-3 text-right">Revenue</th>
                  <th className="py-2 pr-3 text-right">Cost (COGS)</th>
                  <th className="py-2 text-right">Gross Profit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 tabular-nums">
                {productProfitReport.map((row) => (
                  <tr key={row.productId} className="hover:bg-[#F8FAFC]">
                    <td className="py-2.5 pr-3 font-bold text-[#111827]">
                      {lang === 'bn' ? row.nameBn : row.nameEn}
                    </td>
                    <td className="py-2.5 pr-3 text-right">{toLocalizedDigits(row.soldUnits, lang)}</td>
                    <td className="py-2.5 pr-3 text-right font-semibold">{formatBdt(row.revenue, lang)}</td>
                    <td className="py-2.5 pr-3 text-right text-red-600">{formatBdt(row.cogs, lang)}</td>
                    <td className="py-2.5 text-right font-extrabold text-emerald-700">
                      {formatSignedBdt(row.profit, lang)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'pnl' && (
        <>
          {/* Section 1: Net Profit & Business Summary */}
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-gray-100">
              <div>
                <h2 className="text-base font-extrabold text-[#111827] flex items-center gap-2">
                  <Calculator className="w-4 h-4 text-[#F97316]" />
                  {lang === 'bn' ? 'নেট লাভ ও ব্যবসার খরচ' : 'Profit & Loss Statement (P&L)'}
                </h2>
              </div>
              <div className="inline-flex rounded-lg bg-gray-100 p-0.5 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => onChangeSplitScope('active')}
                  className={`px-3 py-1.5 rounded-md transition-colors cursor-pointer ${
                    splitScope === 'active'
                      ? 'bg-[#111827] text-white'
                      : 'text-gray-600 hover:text-[#111827]'
                  }`}
                >
                  {lang === 'bn' ? 'সব সক্রিয় অর্ডার' : 'All Active Orders'}
                </button>
                <button
                  type="button"
                  onClick={() => onChangeSplitScope('delivered')}
                  className={`px-3 py-1.5 rounded-md transition-colors cursor-pointer ${
                    splitScope === 'delivered'
                      ? 'bg-[#111827] text-white'
                      : 'text-gray-600 hover:text-[#111827]'
                  }`}
                >
                  {lang === 'bn' ? 'শুধু ডেলিভার্ড' : 'Delivered Only'}
                </button>
              </div>
            </div>

            <div className="mt-4">
              <label className="flex items-center justify-between gap-3 rounded-lg border border-gray-200 bg-[#F8FAFC] px-4 py-3 cursor-pointer">
                <div>
                  <p className="text-xs font-bold text-[#111827]">
                    {lang === 'bn' ? 'লাভ থেকে ডেলিভারি খরচ বাদ দিন' : 'Deduct Delivery Fees from Profit'}
                  </p>
                  <p className="text-[11px] text-gray-500 mt-0.5 tabular-nums">
                    {lang === 'bn'
                      ? `মোট কুরিয়ার ফি: ${formatBdt(metrics.totalDeliveryFees, lang)} · খরচ লেজার (${formatBdt(ledgerTotal, lang)})`
                      : `Current delivery total: ${formatBdt(metrics.totalDeliveryFees, lang)} · Expense ledger (${formatBdt(ledgerTotal, lang)})`}
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={deductDeliveryCost}
                  onChange={(e) => onChangeDeductDeliveryCost(e.target.checked)}
                  className="w-4 h-4 accent-[#F97316]"
                />
              </label>
            </div>

            <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-7 border border-gray-200 rounded-xl overflow-hidden">
                <table className="w-full text-xs border-collapse">
                  <tbody className="divide-y divide-gray-100">
                    <tr className="bg-[#F8FAFC]">
                      <td className="px-4 py-2.5 font-semibold text-gray-700">
                        {lang === 'bn' ? 'মোট পণ্য বিক্রি (Product Sales)' : 'Total Product Sales'}
                      </td>
                      <td className="px-4 py-2.5 text-right font-bold text-[#111827] tabular-nums">
                        {formatBdt(metrics.grossProductSales, lang)}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2.5 text-gray-600">
                        {lang === 'bn' ? 'পাইকারি ক্রয়মূল্য (COGS)' : 'Total Product Purchase Cost (COGS)'}
                      </td>
                      <td className="px-4 py-2.5 text-right font-semibold text-red-600 tabular-nums">
                        -{formatBdt(metrics.estimatedProductCost, lang)}
                      </td>
                    </tr>
                    {deductDeliveryCost && (
                      <tr>
                        <td className="px-4 py-2.5 text-gray-600">
                          {lang === 'bn' ? 'কুরিয়ার / ডেলিভারি খরচ' : 'Courier Delivery Expenses'}
                        </td>
                        <td className="px-4 py-2.5 text-right font-semibold text-red-600 tabular-nums">
                          -{formatBdt(metrics.deductedDeliveryCost, lang)}
                        </td>
                      </tr>
                    )}
                    <tr>
                      <td className="px-4 py-2.5 text-gray-600">
                        {lang === 'bn' ? 'ব্যবসায়িক খরচ লেজার' : 'Recorded Business Expenses'}
                      </td>
                      <td className="px-4 py-2.5 text-right font-semibold text-red-600 tabular-nums">
                        -{formatBdt(metrics.extraExpenses, lang)}
                      </td>
                    </tr>
                    <tr className="bg-[#111827] text-white">
                      <td className="px-4 py-3 font-extrabold text-sm">
                        {lang === 'bn' ? 'মোট নেট লাভ (Net Profit)' : 'Total Net Profit'}
                      </td>
                      <td
                        className={`px-4 py-3 text-right font-extrabold text-base tabular-nums ${
                          metrics.netProfit >= 0 ? 'text-white' : 'text-red-300'
                        }`}
                      >
                        {formatSignedBdt(metrics.netProfit, lang)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-3">
                <div className="rounded-xl border border-orange-200 bg-orange-50/70 p-4 flex items-center justify-between">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wide text-[#EA580C] flex items-center gap-1.5">
                      <Percent className="w-3.5 h-3.5" />
                      {lang === 'bn' ? 'লাভের হার' : 'Profit Margin'}
                    </p>
                  </div>
                  <p className="text-xl font-extrabold text-[#111827] tabular-nums">
                    {toLocalizedDigits(metrics.profitMarginPercent, lang)}%
                  </p>
                </div>

                <div className="rounded-xl border border-gray-200 bg-[#F8FAFC] p-4 flex items-center justify-between">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wide text-[#111827] flex items-center gap-1.5">
                      <TrendingUp className="w-3.5 h-3.5 text-[#F97316]" />
                      {lang === 'bn' ? 'হিসাবকৃত অর্ডার' : 'Orders Included'}
                    </p>
                  </div>
                  <p className="text-xl font-extrabold text-[#111827] tabular-nums">
                    {toLocalizedDigits(
                      splitScope === 'delivered'
                        ? metrics.deliveredOrdersCount
                        : metrics.activeOrdersCount,
                      lang
                    )}
                  </p>
                </div>

                <div className="rounded-xl border border-gray-200 bg-[#F8FAFC] p-4 flex items-center justify-between">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wide text-[#111827] flex items-center gap-1.5">
                      <Truck className="w-3.5 h-3.5 text-[#F97316]" />
                      {lang === 'bn' ? 'ডেলিভারি কালেকশন' : 'Delivery Collected'}
                    </p>
                  </div>
                  <p className="text-xl font-extrabold text-[#111827] tabular-nums">
                    {formatBdt(metrics.totalDeliveryFees, lang)}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Section 2: Persistent Business Expense Ledger */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <form
              onSubmit={handleSubmitExpense}
              className="lg:col-span-4 bg-white rounded-xl border border-gray-200 p-5 space-y-3.5 self-start"
            >
              <div className="pb-3 border-b border-gray-100">
                <h3 className="text-sm font-extrabold text-[#111827] flex items-center gap-1.5">
                  <Plus className="w-4 h-4 text-[#F97316]" />
                  {lang === 'bn' ? 'নতুন খরচ যোগ করুন' : 'Record Business Expense'}
                </h3>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  {lang === 'bn' ? 'খরচের বিবরণ *' : 'Expense Title *'}
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={lang === 'bn' ? 'যেমন: ফেসবুক বুস্ট বা প্যাকেজিং' : 'e.g., Facebook Ads or Packaging'}
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 text-xs focus:outline-none focus:border-[#F97316]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    {lang === 'bn' ? 'ক্যাটাগরি' : 'Category'}
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
                    className="w-full px-2.5 py-2 rounded-lg border border-gray-300 bg-white text-xs"
                  >
                    {EXPENSE_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c[lang]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    {lang === 'bn' ? 'পরিমাণ (৳) *' : 'Amount (৳) *'}
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="350"
                    className="w-full px-3 py-2 rounded-lg border border-gray-300 text-xs tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  {lang === 'bn' ? 'তারিখ' : 'Date'}
                </label>
                <input
                  type="date"
                  value={dateIso}
                  onChange={(e) => setDateIso(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  {lang === 'bn' ? 'নোট (ঐচ্ছিক)' : 'Note (Optional)'}
                </label>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 text-xs"
                />
              </div>

              {errorMsg && <p className="text-xs font-semibold text-red-600">{errorMsg}</p>}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 rounded-lg bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-bold transition-colors disabled:opacity-50 cursor-pointer"
              >
                {submitting
                  ? '...'
                  : lang === 'bn'
                    ? '+ খরচ সংরক্ষণ করুন'
                    : '+ Add Expense to Ledger'}
              </button>
            </form>

            <div className="lg:col-span-8 bg-white rounded-xl border border-gray-200 p-5">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-gray-100">
                <div>
                  <h3 className="text-sm font-extrabold text-[#111827] flex items-center gap-1.5">
                    <Receipt className="w-4 h-4 text-[#F97316]" />
                    {lang === 'bn' ? 'ব্যবসায়িক খরচের হিসাব' : 'Business Expense Ledger'}
                  </h3>
                  <p className="text-xs text-gray-500 mt-0.5 tabular-nums">
                    {expenses.length} entries · Total: {formatBdt(ledgerTotal, lang)}
                  </p>
                </div>

                <select
                  value={filterCategory}
                  onChange={(e) => setFilterCategory(e.target.value as ExpenseCategory | 'all')}
                  aria-label="Filter expense category"
                  className="px-3 py-1.5 rounded-lg border border-gray-200 bg-white text-xs font-semibold text-gray-700"
                >
                  <option value="all">{lang === 'bn' ? 'সব ক্যাটাগরি' : 'All Categories'}</option>
                  {EXPENSE_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c[lang]}
                    </option>
                  ))}
                </select>
              </div>

              {filteredExpenses.length === 0 ? (
                <div className="py-12 text-center text-xs text-gray-500">
                  {lang === 'bn' ? 'কোনো খরচ যোগ করা হয়নি।' : 'No expenses recorded yet.'}
                </div>
              ) : (
                <div className="overflow-x-auto mt-2">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-gray-200 text-[11px] font-semibold uppercase tracking-wide text-gray-500">
                        <th className="py-2 pr-3">Date</th>
                        <th className="py-2 pr-3">Title</th>
                        <th className="py-2 pr-3">Category</th>
                        <th className="py-2 pr-3 text-right">Amount</th>
                        <th className="py-2 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {filteredExpenses.map((exp) => (
                        <tr key={exp.id} className="hover:bg-[#F8FAFC]">
                          <td className="py-2.5 pr-3 text-gray-500 tabular-nums">{exp.dateIso}</td>
                          <td className="py-2.5 pr-3">
                            <div className="font-bold text-[#111827]">{exp.title}</div>
                            {exp.note && <div className="text-[11px] text-gray-500">{exp.note}</div>}
                          </td>
                          <td className="py-2.5 pr-3 text-gray-600">{categoryLabel(exp.category)}</td>
                          <td className="py-2.5 pr-3 text-right font-extrabold text-[#111827] tabular-nums">
                            {formatBdt(exp.amount, lang)}
                          </td>
                          <td className="py-2.5 text-right whitespace-nowrap">
                            {confirmDeleteId === exp.id ? (
                              <span className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    void onDeleteExpense(exp.id);
                                    setConfirmDeleteId(null);
                                  }}
                                  className="px-2 py-1 rounded bg-red-600 text-white text-[11px] font-bold cursor-pointer"
                                >
                                  Yes
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="px-2 py-1 rounded border border-gray-200 text-gray-600 text-[11px] cursor-pointer"
                                >
                                  No
                                </button>
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(exp.id)}
                                className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                                aria-label={`Delete ${exp.title}`}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
