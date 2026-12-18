import { useEffect, useState } from 'react';
import type { Language } from '../types/store';
import { formatCountdownParts, toLocalizedDigits } from '../utils/commerce';

interface FlashSaleCountdownProps {
  lang: Language;
  endsInLabel: string;
}

const INITIAL_SECONDS = 4 * 3600 + 38 * 60 + 22;

export function FlashSaleCountdown({ lang, endsInLabel }: FlashSaleCountdownProps) {
  const [secondsLeft, setSecondsLeft] = useState(INITIAL_SECONDS);

  useEffect(() => {
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : INITIAL_SECONDS));
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const countdown = formatCountdownParts(secondsLeft);

  return (
    <div
      aria-label="Flash sale countdown"
      className="inline-flex items-center gap-1 text-[11px] sm:text-xs font-bold"
    >
      <span className="text-slate-500 mr-0.5 hidden sm:inline">{endsInLabel}</span>
      <span className="px-1.5 py-0.5 rounded bg-[#111827] text-white font-mono-tabular">
        {toLocalizedDigits(countdown.hours, lang)}
      </span>
      <span className="text-[#111827] font-bold">:</span>
      <span className="px-1.5 py-0.5 rounded bg-[#111827] text-white font-mono-tabular">
        {toLocalizedDigits(countdown.minutes, lang)}
      </span>
      <span className="text-[#111827] font-bold">:</span>
      <span className="px-1.5 py-0.5 rounded bg-[#F97316] text-white font-mono-tabular">
        {toLocalizedDigits(countdown.seconds, lang)}
      </span>
    </div>
  );
}
