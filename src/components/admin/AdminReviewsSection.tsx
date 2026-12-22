import { useMemo, useState } from 'react';
import {
  BadgeCheck,
  Check,
  EyeOff,
  MessageSquareReply,
  Star,
  Trash2,
} from 'lucide-react';
import type { CustomerReview, Language } from '../../types/store';
import { toLocalizedDigits } from '../../utils/commerce';

interface AdminReviewsSectionProps {
  lang: Language;
  reviews: CustomerReview[];
  onUpdateStatus: (reviewId: string, status: CustomerReview['status']) => void;
  onReplyReview: (reviewId: string, replyText: string) => void;
  onDeleteReview: (reviewId: string) => void;
}

export function AdminReviewsSection({
  lang,
  reviews,
  onUpdateStatus,
  onReplyReview,
  onDeleteReview,
}: AdminReviewsSectionProps) {
  const [filter, setFilter] = useState<'all' | 'pending' | 'approved' | 'hidden'>('all');
  const [replyingId, setReplyingId] = useState<string | null>(null);
  const [replyDraft, setReplyDraft] = useState('');

  const stats = useMemo(() => {
    const avg =
      reviews.length > 0
        ? Math.round((reviews.reduce((s, r) => s + r.rating, 0) / reviews.length) * 10) / 10
        : 0;
    return {
      total: reviews.length,
      pending: reviews.filter((r) => r.status === 'pending').length,
      approved: reviews.filter((r) => r.status === 'approved').length,
      avg,
    };
  }, [reviews]);

  const filtered = useMemo(
    () => (filter === 'all' ? reviews : reviews.filter((r) => r.status === filter)),
    [reviews, filter]
  );

  return (
    <div className="space-y-5">
      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-500">
            {lang === 'bn' ? 'মোট রিভিউ' : 'Total Reviews'}
          </p>
          <p className="mt-1.5 text-xl font-extrabold text-[#111827] tabular-nums">
            {toLocalizedDigits(stats.total, lang)}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-500">
            {lang === 'bn' ? 'অপেক্ষমান (Pending)' : 'Pending Approval'}
          </p>
          <p className="mt-1.5 text-xl font-extrabold text-amber-700 tabular-nums">
            {toLocalizedDigits(stats.pending, lang)}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-500">
            {lang === 'bn' ? 'অনুমোদিত' : 'Approved'}
          </p>
          <p className="mt-1.5 text-xl font-extrabold text-emerald-700 tabular-nums">
            {toLocalizedDigits(stats.approved, lang)}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-500">
            {lang === 'bn' ? 'গড় রেটিং' : 'Average Rating'}
          </p>
          <p className="mt-1.5 text-xl font-extrabold text-[#F97316] tabular-nums">
            {stats.avg.toFixed(1)} / 5.0
          </p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-2">
        {(['all', 'pending', 'approved', 'hidden'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setFilter(tab)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold capitalize cursor-pointer ${
              filter === tab
                ? 'bg-[#111827] text-white'
                : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Reviews List */}
      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="bg-white rounded-xl border border-gray-200 p-8 text-center text-xs text-gray-500">
            {lang === 'bn' ? 'এই ক্যাটাগরিতে কোনো রিভিউ নেই।' : 'No reviews match this filter.'}
          </div>
        ) : (
          filtered.map((rev) => (
            <div
              key={rev.id}
              className="bg-white rounded-xl border border-gray-200 p-4 space-y-2.5"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-extrabold text-[#111827]">{rev.customerName}</span>
                    {rev.verifiedPurchase && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700">
                        <BadgeCheck className="w-3.5 h-3.5" />
                        {lang === 'bn' ? 'ভেরিফায়েড ক্রেতা' : 'Verified Purchase'}
                      </span>
                    )}
                    <span className="text-[11px] font-bold uppercase text-gray-500">
                      · {rev.status}
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-[#EA580C] mt-0.5">{rev.productName}</p>
                </div>

                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      className={`w-3.5 h-3.5 ${
                        star <= rev.rating ? 'text-[#F97316] fill-[#F97316]' : 'text-gray-200'
                      }`}
                    />
                  ))}
                </div>
              </div>

              <p className="text-xs text-gray-700 leading-relaxed">{rev.comment}</p>

              {rev.adminReply && (
                <div className="rounded-lg bg-[#F8FAFC] border border-gray-200 px-3 py-2 text-xs text-gray-700">
                  <strong className="text-[#111827]">
                    {lang === 'bn' ? 'শপ রিপ্লাই:' : 'Store Reply:'}
                  </strong>{' '}
                  {rev.adminReply}
                </div>
              )}

              {replyingId === rev.id && (
                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="text"
                    value={replyDraft}
                    onChange={(e) => setReplyDraft(e.target.value)}
                    placeholder={lang === 'bn' ? 'কাস্টমারকে উত্তর লিখুন...' : 'Write store reply...'}
                    className="flex-1 px-3 py-1.5 rounded-lg border border-gray-300 text-xs focus:border-[#F97316] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (replyDraft.trim()) {
                        onReplyReview(rev.id, replyDraft.trim());
                      }
                      setReplyingId(null);
                      setReplyDraft('');
                    }}
                    className="px-3 py-1.5 rounded-lg bg-[#F97316] text-white text-xs font-bold cursor-pointer"
                  >
                    {lang === 'bn' ? 'রিপ্লাই সেভ' : 'Save Reply'}
                  </button>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-gray-100 text-xs">
                <span className="text-[11px] text-gray-400 tabular-nums">
                  {new Date(rev.createdAtIso).toLocaleDateString()}
                </span>
                <div className="flex items-center gap-1.5">
                  {rev.status !== 'approved' && (
                    <button
                      type="button"
                      onClick={() => onUpdateStatus(rev.id, 'approved')}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-bold cursor-pointer"
                    >
                      <Check className="w-3 h-3" />
                      {lang === 'bn' ? 'অনুমোদন' : 'Approve'}
                    </button>
                  )}
                  {rev.status !== 'hidden' && (
                    <button
                      type="button"
                      onClick={() => onUpdateStatus(rev.id, 'hidden')}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-gray-200 text-gray-700 hover:bg-gray-50 text-[11px] font-bold cursor-pointer"
                    >
                      <EyeOff className="w-3 h-3" />
                      {lang === 'bn' ? 'লুকান' : 'Hide'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setReplyingId(rev.id);
                      setReplyDraft(rev.adminReply || '');
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-gray-200 text-[#111827] hover:bg-gray-50 text-[11px] font-bold cursor-pointer"
                  >
                    <MessageSquareReply className="w-3 h-3" />
                    {lang === 'bn' ? 'রিপ্লাই' : 'Reply'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteReview(rev.id)}
                    className="p-1.5 rounded text-gray-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                    aria-label="Delete review"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
