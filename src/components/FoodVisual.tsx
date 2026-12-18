import { useState } from 'react';
import { FOOD_IMAGE_PATHS } from '../data/menuCatalog.ts';

interface FoodVisualProps {
  imageKey: string;
  alt: string;
  className?: string;
}

function CulinaryIllustration({ imageKey }: { imageKey: string }) {
  if (imageKey.startsWith('tiffin')) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#FFFBEB] via-[#FFF7ED] to-[#FDE68A]/50 p-6">
        <svg viewBox="0 0 240 180" className="w-full h-full max-h-44" aria-hidden="true">
          <ellipse cx="120" cy="146" rx="72" ry="14" fill="#2C1810" opacity="0.14" />
          {/* Steel Thali Plate */}
          <ellipse cx="120" cy="108" rx="78" ry="44" fill="#F8FAFC" stroke="#2C1810" strokeWidth="3" />
          <ellipse cx="120" cy="108" rx="68" ry="37" fill="#FFF7ED" stroke="#D6C3B8" strokeWidth="1.5" />
          {/* Dal bowl */}
          <circle cx="92" cy="88" r="18" fill="#F59E0B" stroke="#2C1810" strokeWidth="2.5" />
          <circle cx="92" cy="88" r="12" fill="#FBBF24" />
          {/* Sabji bowl */}
          <circle cx="144" cy="88" r="18" fill="#EA580C" stroke="#2C1810" strokeWidth="2.5" />
          <circle cx="144" cy="88" r="11" fill="#F97316" />
          {/* Chapattis */}
          <circle cx="105" cy="124" r="19" fill="#FDE68A" stroke="#2C1810" strokeWidth="2.5" />
          <circle cx="114" cy="121" r="17" fill="#FCD34D" stroke="#2C1810" strokeWidth="2" />
          {/* Rice / Raita bowl */}
          <circle cx="150" cy="122" r="14" fill="#FFFFFF" stroke="#2C1810" strokeWidth="2.5" />
        </svg>
      </div>
    );
  }

  if (imageKey.startsWith('burger')) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#2C1810] to-[#4A2A1C] p-6">
        <svg viewBox="0 0 240 180" className="w-full h-full max-h-44" aria-hidden="true">
          <ellipse cx="120" cy="152" rx="66" ry="10" fill="#000000" opacity="0.35" />
          <rect x="64" y="122" width="112" height="20" rx="9" fill="#EA580C" stroke="#FFF7ED" strokeWidth="2" />
          <rect x="58" y="102" width="124" height="20" rx="9" fill="#5C2D16" stroke="#2C1810" strokeWidth="2.5" />
          <path d="M62 96 L178 96 L170 110 L142 104 L120 114 L94 104 L68 110 Z" fill="#FBBF24" />
          <path d="M56 90 Q78 80 100 90 T144 90 T184 90" fill="none" stroke="#22C55E" strokeWidth="7" strokeLinecap="round" />
          <path d="M62 84 C62 46 86 36 120 36 C154 36 178 46 178 84 Z" fill="#F97316" stroke="#FFF7ED" strokeWidth="2" />
          <circle cx="96" cy="54" r="2.2" fill="#FEF3C7" />
          <circle cx="118" cy="48" r="2.2" fill="#FEF3C7" />
          <circle cx="142" cy="56" r="2.2" fill="#FEF3C7" />
        </svg>
      </div>
    );
  }

  // Pizza variant illustrations (veg / corn / spicy)
  const isCorn = imageKey === 'pizza-corn';
  const isPepperoni = imageKey === 'pizza-pepperoni';

  return (
    <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#FFF7ED] via-[#FEF3C7] to-[#FFEDD5] p-6">
      <svg viewBox="0 0 240 180" className="w-full h-full max-h-44" aria-hidden="true">
        <ellipse cx="120" cy="148" rx="68" ry="11" fill="#2C1810" opacity="0.12" />
        <path d="M120 144 L54 46 Q120 28 186 46 Z" fill="#FBBF24" stroke="#2C1810" strokeWidth="3" strokeLinejoin="round" />
        <path d="M50 48 Q120 24 190 48" fill="none" stroke="#D97706" strokeWidth="14" strokeLinecap="round" />
        <path d="M50 48 Q120 24 190 48" fill="none" stroke="#2C1810" strokeWidth="2.5" strokeLinecap="round" opacity="0.35" />
        {isCorn ? (
          <>
            <circle cx="98" cy="64" r="5.5" fill="#FDE047" stroke="#2C1810" strokeWidth="1.5" />
            <circle cx="124" cy="68" r="5.5" fill="#FDE047" stroke="#2C1810" strokeWidth="1.5" />
            <circle cx="142" cy="62" r="5.5" fill="#FDE047" stroke="#2C1810" strokeWidth="1.5" />
            <circle cx="114" cy="92" r="5.5" fill="#FDE047" stroke="#2C1810" strokeWidth="1.5" />
            <circle cx="132" cy="96" r="5.5" fill="#FDE047" stroke="#2C1810" strokeWidth="1.5" />
            <circle cx="120" cy="116" r="5.5" fill="#FDE047" stroke="#2C1810" strokeWidth="1.5" />
          </>
        ) : isPepperoni ? (
          <>
            <circle cx="102" cy="68" r="10" fill="#DC2626" stroke="#2C1810" strokeWidth="2" />
            <circle cx="140" cy="70" r="9" fill="#DC2626" stroke="#2C1810" strokeWidth="2" />
            <circle cx="120" cy="100" r="9" fill="#15803D" stroke="#2C1810" strokeWidth="2" />
            <rect x="114" y="64" width="12" height="12" rx="2" fill="#FFFBEB" stroke="#2C1810" strokeWidth="1.5" />
          </>
        ) : (
          <>
            <circle cx="102" cy="68" r="9" fill="#DC2626" stroke="#2C1810" strokeWidth="2" />
            <circle cx="138" cy="70" r="8" fill="#15803D" stroke="#2C1810" strokeWidth="2" />
            <rect x="112" y="88" width="14" height="12" rx="2" fill="#FFFBEB" stroke="#2C1810" strokeWidth="1.5" />
            <circle cx="120" cy="118" r="6" fill="#2C1810" />
          </>
        )}
      </svg>
    </div>
  );
}

export function FoodVisual({ imageKey, alt, className = '' }: FoodVisualProps) {
  const [imgError, setImgError] = useState(false);
  const src = FOOD_IMAGE_PATHS[imageKey];

  if (!src || imgError) {
    return (
      <div className={`w-full h-full overflow-hidden ${className}`}>
        <CulinaryIllustration imageKey={imageKey} />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setImgError(true)}
      className={`w-full h-full object-cover ${className}`}
    />
  );
}
