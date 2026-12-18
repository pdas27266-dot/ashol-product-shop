import { useMemo, useState, type FormEvent } from 'react';
import { Calculator, Percent, Plus, Receipt, Trash2, Truck, TrendingUp } from 'lucide-react';
import type {
  AdminExpense,
  ExpenseCategory,
  Language,
} from '../../types/store';
import { formatSignedBdt, type AdminMetricsSummary } from '../../utils/admin';
import { formatBdt, toLocalizedDigits } from '../../utils/commerce';

interface AdminFinanceSectionProps {
  lang: Language;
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
  { id: 'marketing', en: 'Marketing & Ads', bn: 'মার্কেটিং ও অ্যাডস' },
  { id: 'courier', en: 'Courier & Return Fee', bn: 'কুরিয়ার ও রিটার্ন ফি' },
  { id: 'restock', en: 'Stock Purchase', bn: 'স্টক ক্রয়' },
  { id: 'other', en: 'Other Operating', bn: 'অন্যান্য খরচ' },
];

export function AdminFinanceSection({
  lang,
  metrics,
  expenses,
  splitScope,
  onChangeSplitScope,
  deductDeliveryCost,
  onChangeDeductDeliveryCost,
  onAddExpense,
  onDeleteExpense,
}: AdminFinanceSectionProps) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('packaging');
  const [amount, setAmount] = useState('');
  const [dateIso, setDateIso] = useState(() => new Date().toISOString().slice(0, 10));
  const [note, setNote] = useState('');
  const [filterCategory, setFilterCategory] = useState<ExpenseCategory | 'all'>('all');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const ledgerTotal = useMemo(
    () => expenses.reduce((sum, e) => sum + e.amount, 0),
    [expenses]
  );

  const filteredExpenses = useMemo(() => {
    if (filterCategory === 'all') return expenses;
    return expenses.filter((e) => e.category === filterCategory);
  }, [expenses, filterCategory]);

  const categoryLabel = (cat: ExpenseCategory) => {
    const match = EXPENSE_CATEGORIES.find((c) => c.id === cat);
    return match ? match[lang] : cat;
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
      {/* Section 1: Net Profit & Business Summary */}
      <div className="bg-white rounded-xl border border-gray-200 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-gray-100">
          <div>
            <h2 className="text-base font-extrabold text-[#111827] flex items-center gap-2">
              <Calculator className="w-4 h-4 text-[#F97316]" />
              {lang === 'bn' ? 'নেট লাভ ও ব্যবসার খরচ' : 'Net Profit & Business Expenses'}
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">
              {lang === 'bn'
                ? 'পণ্যের ক্রয়মূল্য, খরচ লেজার ও ডেলিভারি বাদ দিয়ে স্বয়ংক্রিয় নেট লাভের হিসাব'
                : 'Auto-combines wholesale cost, recorded expense ledger, and optional delivery deductions'}
            </p>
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

        {/* Delivery Deduction Control */}
        <div className="mt-4">
          <label className="flex items-center justify-between gap-3 rounded-lg border border-gray-200 bg-[#F8FAFC] px-4 py-3 cursor-pointer">
            <div>
              <p className="text-xs font-bold text-[#111827]">
                {lang === 'bn' ? 'লাভ থেকে ডেলিভারি খরচ বাদ দিন' : 'Deduct Delivery Fees from Profit'}
              </p>
              <p className="text-[11px] text-gray-500 mt-0.5 tabular-nums">
                {lang === 'bn'
                  ? `মোট কুরিয়ার ফি: ${formatBdt(metrics.totalDeliveryFees, lang)} · খরচ লেজার স্বয়ংক্রিয়ভাবে যুক্ত (${formatBdt(ledgerTotal, lang)})`
                  : `Current delivery total: ${formatBdt(metrics.totalDeliveryFees, lang)} · Expense ledger auto-included (${formatBdt(ledgerTotal, lang)})`}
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

        {/* P&L Waterfall + Clean Business Health KPIs */}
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
                    {lang === 'bn' ? 'আনুমানিক পাইকারি ক্রয়মূল্য (COGS)' : 'Est. Wholesale Product Cost (COGS)'}
                  </td>
                  <td className="px-4 py-2.5 text-right font-semibold text-red-600 tabular-nums">
                    -{formatBdt(metrics.estimatedProductCost, lang)}
                  </td>
                </tr>
                {deductDeliveryCost && (
                  <tr>
                    <td className="px-4 py-2.5 text-gray-600">
                      {lang === 'bn' ? 'কুরিয়ার / ডেলিভারি খরচ' : 'Deducted Courier / Delivery Cost'}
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
                    <span className="ml-2 text-xs font-normal text-orange-300 tabular-nums">
                      ({toLocalizedDigits(metrics.profitMarginPercent, lang)}%{' '}
                      {lang === 'bn' ? 'মার্জিন' : 'margin'})
                    </span>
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
                  {lang === 'bn' ? 'লাভের হার (Margin)' : 'Profit Margin'}
                </p>
                <p className="text-xs text-gray-600 mt-0.5">
                  {lang === 'bn' ? 'বিক্রির বিপরীতে নিট লাভ' : 'Net profit vs product revenue'}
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
                <p className="text-xs text-gray-600 mt-0.5 tabular-nums">
                  {lang === 'bn'
                    ? `ডেলিভার্ড: ${toLocalizedDigits(metrics.deliveredOrdersCount, lang)}`
                    : `Delivered: ${metrics.deliveredOrdersCount}`}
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
                  {lang === 'bn' ? 'মোট ডেলিভারি চার্জ' : 'Total Delivery Collected'}
                </p>
                <p className="text-xs text-gray-600 mt-0.5">
                  {lang === 'bn' ? 'কুরিয়ার ফি বাবদ' : 'Across included orders'}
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
        {/* Add Expense Form */}
        <form
          onSubmit={handleSubmitExpense}
          className="lg:col-span-4 bg-white rounded-xl border border-gray-200 p-5 space-y-3.5 self-start"
        >
          <div className="pb-3 border-b border-gray-100">
            <h3 className="text-sm font-extrabold text-[#111827] flex items-center gap-1.5">
              <Plus className="w-4 h-4 text-[#F97316]" />
              {lang === 'bn' ? 'নতুন খরচ যোগ করুন' : 'Record Business Expense'}
            </h3>
            <p className="text-xs text-gray-500 mt-0.5">
              {lang === 'bn'
                ? 'যোগ করা খরচ স্বয়ংক্রিয়ভাবে নেট লাভ থেকে বাদ যাবে'
                : 'Recorded costs automatically update Net Profit'}
            </p>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">
              {lang === 'bn' ? 'খরচের বিবরণ *' : 'Expense Title *'}
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={lang === 'bn' ? 'যেমন: ফেসবুক বুস্ট বা প্যাকেজিং বক্স' : 'e.g., Facebook Boost or Packing Boxes'}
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
                className="w-full px-2.5 py-2 rounded-lg border border-gray-300 bg-white text-xs focus:outline-none focus:border-[#F97316]"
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
                className="w-full px-3 py-2 rounded-lg border border-gray-300 text-xs tabular-nums focus:outline-none focus:border-[#F97316]"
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
              className="w-full px-3 py-2 rounded-lg border border-gray-300 text-xs focus:outline-none focus:border-[#F97316]"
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
              placeholder={lang === 'bn' ? 'অতিরিক্ত তথ্য...' : 'Supplier or campaign note...'}
              className="w-full px-3 py-2 rounded-lg border border-gray-300 text-xs focus:outline-none focus:border-[#F97316]"
            />
          </div>

          {errorMsg && <p className="text-xs font-semibold text-red-600">{errorMsg}</p>}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 rounded-lg bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-bold transition-colors disabled:opacity-50"
          >
            {submitting
              ? lang === 'bn'
                ? 'সংরক্ষণ হচ্ছে...'
                : 'Saving...'
              : lang === 'bn'
                ? '+ খরচ সংরক্ষণ করুন'
                : '+ Add Expense to Ledger'}
          </button>
        </form>

        {/* Expense Ledger Table */}
        <div className="lg:col-span-8 bg-white rounded-xl border border-gray-200 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-gray-100">
            <div>
              <h3 className="text-sm font-extrabold text-[#111827] flex items-center gap-1.5">
                <Receipt className="w-4 h-4 text-[#F97316]" />
                {lang === 'bn' ? 'ব্যবসায়িক খরচের হিসাব' : 'Business Expense Ledger'}
              </h3>
              <p className="text-xs text-gray-500 mt-0.5 tabular-nums">
                {lang === 'bn'
                  ? `মোট রেকর্ড: ${toLocalizedDigits(expenses.length, lang)} · মোট খরচ: ${formatBdt(ledgerTotal, lang)}`
                  : `${expenses.length} entries · Total recorded: ${formatBdt(ledgerTotal, lang)}`}
              </p>
            </div>

            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value as ExpenseCategory | 'all')}
              aria-label={lang === 'bn' ? 'ক্যাটাগরি ফিল্টার' : 'Filter expense category'}
              className="px-3 py-1.5 rounded-lg border border-gray-200 bg-white text-xs font-semibold text-gray-700 focus:outline-none focus:border-[#F97316]"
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
              {lang === 'bn'
                ? 'এখনও কোনো খরচ যোগ করা হয়নি। বামের ফর্ম থেকে প্যাকেজিং, মার্কেটিং বা কুরিয়ার খরচ যোগ করুন।'
                : 'No expenses recorded yet. Use the form on the left to log packaging, marketing, or courier costs.'}
            </div>
          ) : (
            <div className="overflow-x-auto mt-2">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-gray-200 text-[11px] font-semibold uppercase tracking-wide text-gray-500">
                    <th className="py-2 pr-3">{lang === 'bn' ? 'তারিখ' : 'Date'}</th>
                    <th className="py-2 pr-3">{lang === 'bn' ? 'বিবরণ' : 'Title'}</th>
                    <th className="py-2 pr-3">{lang === 'bn' ? 'ক্যাটাগরি' : 'Category'}</th>
                    <th className="py-2 pr-3 text-right">{lang === 'bn' ? 'টাকা' : 'Amount'}</th>
                    <th className="py-2 text-right">{lang === 'bn' ? 'অ্যাকশন' : 'Action'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredExpenses.map((exp) => (
                    <tr key={exp.id} className="hover:bg-[#F8FAFC]">
                      <td className="py-2.5 pr-3 text-gray-500 tabular-nums whitespace-nowrap">
                        {exp.dateIso}
                      </td>
                      <td className="py-2.5 pr-3">
                        <div className="font-bold text-[#111827]">{exp.title}</div>
                        {exp.note && <div className="text-[11px] text-gray-500">{exp.note}</div>}
                      </td>
                      <td className="py-2.5 pr-3 text-gray-600 whitespace-nowrap">
                        {categoryLabel(exp.category)}
                      </td>
                      <td className="py-2.5 pr-3 text-right font-extrabold text-[#111827] tabular-nums whitespace-nowrap">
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
                              className="px-2 py-1 rounded bg-red-600 text-white text-[11px] font-bold"
                            >
                              {lang === 'bn' ? 'হ্যাঁ' : 'Yes'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2 py-1 rounded border border-gray-200 text-gray-600 text-[11px] font-semibold"
                            >
                              {lang === 'bn' ? 'না' : 'No'}
                            </button>
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(exp.id)}
                            className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors"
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
    </div>
  );
}
