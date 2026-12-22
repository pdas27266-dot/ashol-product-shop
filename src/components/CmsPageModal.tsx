import { useEffect } from 'react';
import { FileText, X } from 'lucide-react';
import type { CmsPageRecord, Language } from '../types/store';

interface CmsPageModalProps {
  page: CmsPageRecord | null;
  lang: Language;
  onClose: () => void;
}

export function CmsPageModal({ page, lang, onClose }: CmsPageModalProps) {
  useEffect(() => {
    if (!page) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, page]);

  if (!page) return null;

  const title = lang === 'bn' ? page.titleBn : page.titleEn;
  const content = lang === 'bn' ? page.contentBn : page.contentEn;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#111827]/60 p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cms-page-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-xl max-h-[88vh] bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <FileText className="w-4 h-4 text-[#F97316] shrink-0" />
            <h2 id="cms-page-title" className="text-base sm:text-lg font-extrabold text-[#111827] truncate">
              {title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close page"
            className="w-9 h-9 rounded-full flex items-center justify-center text-slate-500 hover:bg-slate-100 hover:text-[#111827] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 overflow-y-auto space-y-3 text-sm text-slate-700 leading-relaxed whitespace-pre-line">
          {content}
        </div>
      </div>
    </div>
  );
}
