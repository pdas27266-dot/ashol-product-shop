import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  MessageCircle,
  PhoneCall,
  Search,
  ShoppingCart,
  Trash2,
} from 'lucide-react';
import type { IncompleteOrder, Language } from '../../types/store';
import { formatBdt, normalizeBangladeshPhone, toLocalizedDigits } from '../../utils/commerce';

interface AdminIncompleteOrdersSectionProps {
  lang: Language;
  incompleteOrders: IncompleteOrder[];
  onToggleContacted: (id: string, contacted: boolean) => void;
  onUpdateFollowUpNote: (id: string, note: string) => void;
  onConvertToOrder: (record: IncompleteOrder) => Promise<void>;
  onDeleteIncomplete: (id: string) => void;
}

export function AdminIncompleteOrdersSection({
  lang,
  incompleteOrders,
  onToggleContacted,
  onUpdateFollowUpNote,
  onConvertToOrder,
  onDeleteIncomplete,
}: AdminIncompleteOrdersSectionProps) {
  const [search, setSearch] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'pending' | 'contacted' | 'converted'>('all');
  const [convertingId, setConvertingId] = useState<string | null>(null);
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [draftNote, setDraftNote] = useState('');

  const stats = useMemo(() => {
    const total = incompleteOrders.length;
    const converted = incompleteOrders.filter((o) => Boolean(o.convertedOrderId)).length;
    const contacted = incompleteOrders.filter((o) => o.contacted && !o.convertedOrderId).length;
    const potentialValue = incompleteOrders
      .filter((o) => !o.convertedOrderId)
      .reduce((sum, o) => sum + o.total, 0);
    return { total, converted, contacted, potentialValue };
  }, [incompleteOrders]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return incompleteOrders.filter((item) => {
      if (filterMode === 'pending' && (item.contacted || item.convertedOrderId)) return false;
      if (filterMode === 'contacted' && (!item.contacted || item.convertedOrderId)) return false;
      if (filterMode === 'converted' && !item.convertedOrderId) return false;
      if (!q) return true;
      return (
        item.customerName.toLowerCase().includes(q) ||
        item.phone.includes(q) ||
        (item.address || '').toLowerCase().includes(q)
      );
    });
  }, [incompleteOrders, search, filterMode]);

  const buildWhatsAppUrl = (item: IncompleteOrder) => {
    const norm = normalizeBangladeshPhone(item.phone).replace(/^0/, '880');
    const summary = item.items.map((i) => `${i.nameEn} x${i.quantity}`).join(', ');
    const msg =
      lang === 'bn'
        ? `আসসালামু আলাইকুম ${item.customerName || ''}, Ashol Product Shop-এ আপনার কার্টে থাকা (${summary}) অর্ডারটি কনফার্ম করতে কি সহযোগিতা করতে পারি?`
        : `Assalamu Alaikum ${item.customerName || ''}, we noticed you left (${summary}) in your cart at Ashol Product Shop. Would you like us to confirm your Cash on Delivery order?`;
    return `https://wa.me/${norm}?text=${encodeURIComponent(msg)}`;
  };

  const handleConvert = async (item: IncompleteOrder) => {
    setConvertingId(item.id);
    try {
      await onConvertToOrder(item);
    } finally {
      setConvertingId(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-500">
            {lang === 'bn' ? 'মোট অসম্পূর্ণ অর্ডার' : 'Incomplete Orders'}
          </p>
          <p className="mt-1.5 text-xl font-extrabold text-[#111827] tabular-nums">
            {toLocalizedDigits(stats.total, lang)}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-500">
            {lang === 'bn' ? 'রিকভারযোগ্য সেলস' : 'Recoverable Value'}
          </p>
          <p className="mt-1.5 text-xl font-extrabold text-[#EA580C] tabular-nums">
            {formatBdt(stats.potentialValue, lang)}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-500">
            {lang === 'bn' ? 'যোগাযোগ করা হয়েছে' : 'Contacted Follow-Ups'}
          </p>
          <p className="mt-1.5 text-xl font-extrabold text-blue-700 tabular-nums">
            {toLocalizedDigits(stats.contacted, lang)}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-500">
            {lang === 'bn' ? 'কনফার্ম অর্ডারে রূপান্তর' : 'Converted to Orders'}
          </p>
          <p className="mt-1.5 text-xl font-extrabold text-emerald-700 tabular-nums">
            {toLocalizedDigits(stats.converted, lang)}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-gray-200 p-4 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex-1 min-w-[200px] relative">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              lang === 'bn' ? 'কাস্টমারের নাম বা ফোন খুঁজুন...' : 'Search by customer name or phone...'
            }
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-gray-200 text-xs focus:outline-none focus:border-[#F97316]"
          />
        </div>
        <select
          value={filterMode}
          onChange={(e) => setFilterMode(e.target.value as typeof filterMode)}
          className="px-3 py-2 rounded-lg border border-gray-200 bg-white text-xs font-semibold text-gray-700 focus:outline-none focus:border-[#F97316]"
        >
          <option value="all">{lang === 'bn' ? 'সবগুলো' : 'All Abandoned'}</option>
          <option value="pending">{lang === 'bn' ? 'ফলো-আপ বাকি' : 'Needs Follow-Up'}</option>
          <option value="contacted">{lang === 'bn' ? 'যোগাযোগ হয়েছে' : 'Contacted'}</option>
          <option value="converted">{lang === 'bn' ? 'অর্ডারে রূপান্তরিত' : 'Converted'}</option>
        </select>
      </div>

      {/* List */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 p-8 text-center space-y-2">
          <ShoppingCart className="w-8 h-8 text-gray-300 mx-auto" />
          <p className="text-sm font-bold text-[#111827]">
            {lang === 'bn' ? 'কোনো অসম্পূর্ণ অর্ডার পাওয়া যায়নি' : 'No incomplete orders yet'}
          </p>
          <p className="text-xs text-gray-500">
            {lang === 'bn'
              ? 'কাস্টমার চেকআউটে নাম/ফোন দিয়ে অর্ডার না করে বের হয়ে গেলে অটোমেটিক এখানে সেভ হবে।'
              : 'When shoppers enter their phone number at checkout without completing the order, abandoned carts appear here automatically.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="bg-white rounded-xl border border-gray-200 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="space-y-1.5 min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-extrabold text-[#111827]">
                    {item.customerName || (lang === 'bn' ? 'নামহীন কাস্টমার' : 'Unnamed Shopper')}
                  </p>
                  <span className="text-xs font-mono font-bold text-[#EA580C]">{item.phone}</span>
                  {item.convertedOrderId ? (
                    <span className="text-[11px] font-bold text-emerald-700">
                      · {lang === 'bn' ? 'কনভার্টেড:' : 'Converted:'} {item.convertedOrderId}
                    </span>
                  ) : item.contacted ? (
                    <span className="text-[11px] font-bold text-blue-700">
                      · {lang === 'bn' ? 'যোগাযোগ হয়েছে' : 'Contacted'}
                    </span>
                  ) : (
                    <span className="text-[11px] font-bold text-amber-700">
                      · {lang === 'bn' ? 'নতুন লিড' : 'New Lead'}
                    </span>
                  )}
                </div>

                <p className="text-xs text-gray-600">
                  {item.items
                    .map((i) => `${lang === 'bn' ? i.nameBn : i.nameEn} ×${i.quantity}`)
                    .join(' · ')}{' '}
                  — <strong className="text-[#111827] tabular-nums">{formatBdt(item.total, lang)}</strong>
                </p>

                {item.address && (
                  <p className="text-[11px] text-gray-500">
                    {item.address}
                    {item.thana ? `, ${item.thana}` : ''}
                    {item.district ? `, ${item.district}` : ''}
                  </p>
                )}

                <p className="text-[11px] text-gray-400 tabular-nums">
                  {new Date(item.updatedAtIso).toLocaleString()}
                </p>

                {/* Follow-up note */}
                {editingNoteId === item.id ? (
                  <div className="flex items-center gap-2 pt-1 max-w-md">
                    <input
                      type="text"
                      value={draftNote}
                      onChange={(e) => setDraftNote(e.target.value)}
                      placeholder={lang === 'bn' ? 'ফলো-আপ নোট লিখুন...' : 'Follow-up note...'}
                      className="flex-1 px-2.5 py-1.5 rounded border border-gray-300 text-xs focus:border-[#F97316] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        onUpdateFollowUpNote(item.id, draftNote.trim());
                        setEditingNoteId(null);
                      }}
                      className="px-2.5 py-1.5 rounded bg-[#111827] text-white text-xs font-bold cursor-pointer"
                    >
                      {lang === 'bn' ? 'সেভ' : 'Save'}
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 text-[11px] text-gray-500">
                    <span>
                      {lang === 'bn' ? 'নোট:' : 'Note:'}{' '}
                      {item.followUpNote || (lang === 'bn' ? 'নেই' : 'None')}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingNoteId(item.id);
                        setDraftNote(item.followUpNote || '');
                      }}
                      className="text-[#EA580C] font-bold hover:underline cursor-pointer"
                    >
                      {lang === 'bn' ? 'এডিট' : 'Edit'}
                    </button>
                  </div>
                )}
              </div>

              {/* Action Controls */}
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <a
                  href={`tel:${normalizeBangladeshPhone(item.phone)}`}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-gray-200 hover:bg-gray-50 text-xs font-bold text-[#111827]"
                >
                  <PhoneCall className="w-3.5 h-3.5 text-blue-600" />
                  {lang === 'bn' ? 'কল' : 'Call'}
                </a>
                <a
                  href={buildWhatsAppUrl(item)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-xs font-bold text-emerald-800"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  WhatsApp
                </a>
                {!item.convertedOrderId && (
                  <>
                    <button
                      type="button"
                      onClick={() => onToggleContacted(item.id, !item.contacted)}
                      className={`px-3 py-2 rounded-lg border text-xs font-bold cursor-pointer ${
                        item.contacted
                          ? 'border-blue-200 bg-blue-50 text-blue-800'
                          : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
                      }`}
                    >
                      {item.contacted
                        ? lang === 'bn'
                          ? 'যোগাযোগ সম্পন্ন'
                          : 'Contacted ✓'
                        : lang === 'bn'
                          ? 'যোগাযোগ মার্ক'
                          : 'Mark Contacted'}
                    </button>
                    <button
                      type="button"
                      disabled={convertingId === item.id}
                      onClick={() => void handleConvert(item)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {lang === 'bn' ? 'অর্ডার কনফার্ম করুন' : 'Convert to Order'}
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => onDeleteIncomplete(item.id)}
                  className="p-2 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                  aria-label="Delete incomplete order"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
