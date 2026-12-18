import { MessageCircle } from 'lucide-react';
import type { StoreTranslations } from '../data/translations';
import { buildWhatsAppDirectUrl } from '../utils/commerce';

interface FloatingWhatsAppProps {
  t: StoreTranslations;
}

export function FloatingWhatsApp({ t }: FloatingWhatsAppProps) {
  return (
    <a
      href={buildWhatsAppDirectUrl()}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={t.whatsappFloatLabel}
      title={t.whatsappFloatLabel}
      className="fixed bottom-18 right-4 md:bottom-6 md:right-6 z-40 w-13 h-13 rounded-full bg-[#25D366] hover:bg-[#1EB958] active:scale-95 text-white shadow-lg shadow-emerald-600/30 flex items-center justify-center transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#25D366]"
    >
      <MessageCircle className="w-6 h-6 fill-current" />
    </a>
  );
}
