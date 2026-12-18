import { useState } from 'react';
import { ChevronDown, ShieldCheck } from 'lucide-react';
import type { Language, PublicStoreSettings } from '../types/store';
import { getStoreFaqs } from '../data/storeFaqs';

interface StoreFaqSectionProps {
  lang: Language;
  settings: PublicStoreSettings;
}

export function StoreFaqSection({ lang, settings }: StoreFaqSectionProps) {
  const faqs = getStoreFaqs(settings);
  const [openId, setOpenId] = useState<string>(faqs[0]?.id ?? 'authenticity');

  return (
    <section
      aria-labelledby="store-faq-heading"
      data-testid="store-faq-section"
      className="max-w-7xl mx-auto px-3 sm:px-6 pb-8 sm:pb-12"
    >
      <div className="bg-[#F8FAFC] border border-slate-200/80 rounded-2xl p-4 sm:p-6">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-8 h-8 rounded-xl bg-orange-50 border border-orange-200/80 flex items-center justify-center text-[#F97316] shrink-0">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <div>
            <h2
              id="store-faq-heading"
              className="text-base sm:text-lg font-extrabold text-[#111827] tracking-tight"
            >
              {lang === 'bn'
                ? 'আসল পণ্য, ডেলিভারি ও রিটার্ন প্রশ্নোত্তর'
                : 'Authenticity, Delivery & Return FAQ'}
            </h2>
            <p className="text-xs text-slate-500">
              {lang === 'bn'
                ? 'অর্ডার করার আগে আপনার সাধারণ প্রশ্নগুলোর সহজ উত্তর'
                : 'Quick answers before you place your Cash on Delivery order'}
            </p>
          </div>
        </div>

        <div className="divide-y divide-slate-200/80 bg-white rounded-xl border border-slate-200/80 overflow-hidden">
          {faqs.map((faq) => {
            const isOpen = openId === faq.id;
            return (
              <div key={faq.id}>
                <button
                  type="button"
                  onClick={() => setOpenId(isOpen ? '' : faq.id)}
                  aria-expanded={isOpen}
                  className="w-full px-4 py-3.5 text-left flex items-center justify-between gap-3 hover:bg-slate-50/80 transition-colors cursor-pointer"
                >
                  <span className="text-xs sm:text-sm font-bold text-[#111827]">
                    {faq.question[lang]}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 ${
                      isOpen ? 'rotate-180 text-[#F97316]' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-4 pb-3.5 text-xs sm:text-sm text-slate-600 leading-relaxed">
                    {faq.answer[lang]}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
