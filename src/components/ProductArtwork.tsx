import { useState } from 'react';
import { Sparkles } from 'lucide-react';
import type { Language, Product, SvgArtworkVariant } from '../types/store';

interface ProductArtworkProps {
  product: Product;
  lang: Language;
  className?: string;
}

function BespokeProductSvg({ variant }: { variant: SvgArtworkVariant }) {
  if (variant === 'hyaluronic-mask') {
    return (
      <svg
        viewBox="0 0 400 300"
        className="w-full h-full object-cover"
        role="img"
        aria-label="Hyaluronic Hydrating Sheet Mask 5-pc Pack"
      >
        <defs>
          <linearGradient id="bg-ha" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#F0F9FF" />
            <stop offset="100%" stopColor="#E0F2FE" />
          </linearGradient>
          <linearGradient id="pouch-ha" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="100%" stopColor="#BAE6FD" />
          </linearGradient>
        </defs>
        <rect width="400" height="300" fill="url(#bg-ha)" />
        <ellipse cx="200" cy="256" rx="108" ry="14" fill="#0284C7" opacity="0.12" />
        {/* Back stack sheets */}
        <rect x="116" y="42" width="144" height="196" rx="14" fill="#E0F2FE" stroke="#7DD3FC" strokeWidth="1.5" />
        <rect x="128" y="48" width="144" height="196" rx="14" fill="#F0F9FF" stroke="#38BDF8" strokeWidth="1.5" />
        {/* Front pouch */}
        <rect x="140" y="54" width="144" height="196" rx="14" fill="url(#pouch-ha)" stroke="#0EA5E9" strokeWidth="1.5" />
        <line x1="140" y1="76" x2="284" y2="76" stroke="#7DD3FC" strokeWidth="1" strokeDasharray="4 3" />
        {/* Water drop emblem */}
        <path d="M212 102 C212 102 232 128 232 142 C232 153 223 162 212 162 C201 162 192 153 192 142 C192 128 212 102 212 102 Z" fill="#0284C7" opacity="0.85" />
        <path d="M206 135 C203 141 204 148 209 152" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" fill="none" />
        <text x="212" y="188" textAnchor="middle" fill="#0C4A6E" fontSize="13" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif">
          HYALURONIC
        </text>
        <text x="212" y="205" textAnchor="middle" fill="#0369A1" fontSize="9.5" fontWeight="600" fontFamily="Plus Jakarta Sans, sans-serif">
          HYDRATING SHEET MASK
        </text>
        <text x="212" y="228" textAnchor="middle" fill="#0284C7" fontSize="8.5" fontWeight="600" fontFamily="JetBrains Mono, monospace">
          5-PC VALUE PACK · 25ML
        </text>
      </svg>
    );
  }

  if (variant === 'aloe-gel') {
    return (
      <svg
        viewBox="0 0 400 300"
        className="w-full h-full object-cover"
        role="img"
        aria-label="Aloe Vera 99% Soothing Gel 300ml Tub"
      >
        <defs>
          <linearGradient id="bg-aloe" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#F0FDF4" />
            <stop offset="100%" stopColor="#DCFCE7" />
          </linearGradient>
          <linearGradient id="tub-aloe" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#16A34A" />
            <stop offset="50%" stopColor="#22C55E" />
            <stop offset="100%" stopColor="#15803D" />
          </linearGradient>
          <linearGradient id="lid-aloe" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#14532D" />
            <stop offset="50%" stopColor="#166534" />
            <stop offset="100%" stopColor="#14532D" />
          </linearGradient>
        </defs>
        <rect width="400" height="300" fill="url(#bg-aloe)" />
        {/* Botanical leaves accent */}
        <path d="M84 240 C78 190 98 152 126 126 C118 170 112 206 110 242 Z" fill="#4ADE80" opacity="0.45" />
        <path d="M312 242 C320 196 304 160 280 138 C286 178 290 210 292 242 Z" fill="#22C55E" opacity="0.35" />
        <ellipse cx="200" cy="248" rx="116" ry="15" fill="#15803D" opacity="0.14" />
        {/* Tub body */}
        <path d="M108 118 L292 118 L280 232 C278 242 268 246 254 246 L146 246 C132 246 122 242 120 232 Z" fill="url(#tub-aloe)" />
        {/* White front label */}
        <rect x="132" y="138" width="136" height="84" rx="10" fill="#FFFFFF" opacity="0.96" />
        {/* Lid */}
        <rect x="100" y="92" width="200" height="30" rx="10" fill="url(#lid-aloe)" />
        <rect x="114" y="96" width="172" height="5" rx="2.5" fill="#4ADE80" opacity="0.25" />
        <text x="200" y="164" textAnchor="middle" fill="#14532D" fontSize="15" fontWeight="800" fontFamily="Plus Jakarta Sans, sans-serif">
          ALOE VERA 99%
        </text>
        <text x="200" y="182" textAnchor="middle" fill="#15803D" fontSize="10" fontWeight="600" fontFamily="Plus Jakarta Sans, sans-serif">
          SOOTHING & COOLING GEL
        </text>
        <line x1="164" y1="194" x2="236" y2="194" stroke="#BBF7D0" strokeWidth="1.5" />
        <text x="200" y="210" textAnchor="middle" fill="#166534" fontSize="9" fontWeight="600" fontFamily="JetBrains Mono, monospace">
          300ML · PARABEN FREE
        </text>
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 400 300"
      className="w-full h-full object-cover"
      role="img"
      aria-label="Snail Mucin Barrier Repair Cream 60ml Jar"
    >
      <defs>
        <linearGradient id="bg-snail" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FAF8F5" />
          <stop offset="100%" stopColor="#F3EFEA" />
        </linearGradient>
        <linearGradient id="jar-snail" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#FFFBF5" />
          <stop offset="50%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#F5EBE0" />
        </linearGradient>
      </defs>
      <rect width="400" height="300" fill="url(#bg-snail)" />
      {/* Pedestal */}
      <rect x="86" y="232" width="228" height="22" rx="4" fill="#E7E1D8" />
      <ellipse cx="200" cy="232" rx="88" ry="10" fill="#111827" opacity="0.1" />
      {/* Jar body */}
      <rect x="122" y="114" width="156" height="118" rx="16" fill="url(#jar-snail)" stroke="#E5DDD3" strokeWidth="1.5" />
      {/* Dark matte cap */}
      <rect x="118" y="84" width="164" height="34" rx="8" fill="#111827" />
      <rect x="130" y="90" width="140" height="4" rx="2" fill="#FFFFFF" opacity="0.16" />
      {/* Orange minimalist accent rule */}
      <rect x="176" y="138" width="48" height="3" rx="1.5" fill="#F97316" />
      <text x="200" y="162" textAnchor="middle" fill="#111827" fontSize="14" fontWeight="800" fontFamily="Plus Jakarta Sans, sans-serif">
        SNAIL MUCIN 92
      </text>
      <text x="200" y="180" textAnchor="middle" fill="#64748B" fontSize="9.5" fontWeight="600" fontFamily="Plus Jakarta Sans, sans-serif">
        BARRIER REPAIR CREAM
      </text>
      <text x="200" y="210" textAnchor="middle" fill="#EA580C" fontSize="9" fontWeight="600" fontFamily="JetBrains Mono, monospace">
        60ML · ALL-IN-ONE
      </text>
    </svg>
  );
}

export function ProductArtwork({ product, lang, className = '' }: ProductArtworkProps) {
  const [imgFailed, setImgFailed] = useState(false);

  if (product.imageUrl && !imgFailed) {
    return (
      <img
        src={product.imageUrl}
        alt={`${product.name[lang]} — ${product.packInfo[lang]}`}
        referrerPolicy="no-referrer"
        loading="lazy"
        onError={() => setImgFailed(true)}
        className={`w-full h-full object-cover ${className}`}
      />
    );
  }

  if (product.svgVariant) {
    return <BespokeProductSvg variant={product.svgVariant} />;
  }

  return (
    <div
      className={`w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-orange-50 via-white to-slate-50 p-4 text-center ${className}`}
    >
      <Sparkles className="w-8 h-8 text-[#F97316] mb-2" />
      <span className="text-xs font-semibold text-[#111827] line-clamp-2">
        {product.name[lang]}
      </span>
    </div>
  );
}
