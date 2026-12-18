import { X } from 'lucide-react';
import type { Language } from '../types/store';
import type { StoreTranslations } from '../data/translations';

interface AnnouncementBarProps {
  visible: boolean;
  lang: Language;
  t: StoreTranslations;
  customText?: string;
  onToggleLanguage: (next: Language) => void;
  onDismiss: () => void;
}

export function AnnouncementBar({
  visible,
  lang,
  t,
  customText,
  onToggleLanguage,
  onDismiss,
}: AnnouncementBarProps) {
  if (!visible) return null;

  return (
    <div className="bg-[#111827] text-white border-b border-white/10">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 py-2 flex items-center justify-between gap-2">
        <p className="text-[11px] sm:text-xs font-medium tracking-wide text-slate-100 truncate">
          {customText || t.announcement}
        </p>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <div
            role="group"
            aria-label="Language switch"
            className="inline-flex items-center rounded-full bg-white/10 p-0.5 border border-white/15"
          >
            <button
              type="button"
              onClick={() => onToggleLanguage('en')}
              aria-pressed={lang === 'en'}
              className={`px-2 py-0.5 text-[11px] font-bold rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                lang === 'en'
                  ? 'bg-[#F97316] text-white'
                  : 'text-slate-200 hover:text-white'
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => onToggleLanguage('bn')}
              aria-pressed={lang === 'bn'}
              className={`px-2 py-0.5 text-[11px] font-bold rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                lang === 'bn'
                  ? 'bg-[#F97316] text-white'
                  : 'text-slate-200 hover:text-white'
              }`}
            >
              বাংলা
            </button>
          </div>

          <button
            type="button"
            onClick={onDismiss}
            aria-label={t.closeAnnouncement}
            className="w-7 h-7 flex items-center justify-center rounded-full text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
