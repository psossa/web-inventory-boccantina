import React from 'react';

interface LogoProps {
  className?: string;
  showText?: boolean;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  onClick?: () => void;
}

export default function Logo({ className = '', showText = true, size = 'md', onClick }: LogoProps) {
  const getLogoSize = () => {
    switch (size) {
      case 'sm': return { svg: 'w-8 h-8', textTitle: 'text-sm', textSub: 'text-[7px]' };
      case 'lg': return { svg: 'w-24 h-24', textTitle: 'text-2xl', textSub: 'text-xs' };
      case 'xl': return { svg: 'w-40 h-40', textTitle: 'text-4xl', textSub: 'text-sm' };
      case 'md':
      default:
        return { svg: 'w-14 h-14', textTitle: 'text-lg', textSub: 'text-[9px]' };
    }
  };

  const dimensions = getLogoSize();

  return (
    <div 
      onClick={onClick}
      className={`flex flex-col items-center justify-center select-none ${className}`}
    >
      {/* Golden Scrollwork Stylized brand 'B' (SVG Vector representation of uploaded image) */}
      <svg
        className={`${dimensions.svg} text-[#dfb445] transition-all duration-300 drop-shadow-[0_2px_10px_rgba(223,180,69,0.25)]`}
        viewBox="0 0 100 100"
        fill="currentColor"
        role="img"
        aria-label="Boccantina Logo Icon"
      >
        <path d="M25 15h25c12 0 18 5 18 13.5 0 6.5-4 10.5-10 12.5 8 2 12 7 12 14.5C70 75 62 80 50 80H25V15zm10 23.5V23h15c6.5 0 9.5 2 9.5 6.5s-3 6.5-9.5 6.5H35zm0 31.5h15c7 0 11-2.5 11-8s-4-8-11-8H35V70z" fill="url(#goldGradient)" />
        {/* Intricate internal scrollwork paths (fine arabesque detailing) */}
        <path d="M40 25c2 0 3.5 1.5 3.5 3s-1.5 3.5-3.5 3.5S36.5 30 36.5 28.5s1.5-3.5 3.5-3.5zm2 1.5c.5.5.5 1.5 0 2s-1.5.5-2 0s-.5-1.5 0-2 1.5-.5 2 0z" fill="#0d1017" opacity="0.8" />
        <path d="M45 55c4 0 7 3 7 7s-3 7-7 7-7-3-7-7 3-7 7-7zm0 1.5c-3 0-5 2-5 5s2 5 5 5 5-2 5-5-2-5-5-5z" fill="#0d1017" opacity="0.8" />
        <path d="M48 61.5c1 0 1.5.5 1.5 1.5s-.5 1.5-1.5 1.5s-1.5-.5-1.5-1.5s.5-1.5 1.5-1.5z" fill="url(#goldGradient)" />
        <path d="M48 28.5c1 0 1.5.5 1.5 1.5s-.5 1.5-1.5 1.5s-1.5-.5-1.5-1.5s.5-1.5 1.5-1.5z" fill="currentColor" />
        <path d="M38 45s5-15 15-15 15 15 15 15S53 60 38 45z" fill="url(#goldGradient)" opacity="0.3" style={{ mixBlendMode: 'overlay' }} />
        <defs>
          <linearGradient id="goldGradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#f0d381" />
            <stop offset="50%" stopColor="#dfb445" />
            <stop offset="100%" stopColor="#bfa136" />
          </linearGradient>
        </defs>
      </svg>

      {/* Elegant serif branding label under the logo */}
      {showText && (
        <div className="text-center mt-2 font-serif tracking-[0.25em] text-[#dfb445]">
          <h1 className={`${dimensions.textTitle} font-bold uppercase`}>BOCCANTINA</h1>
          <h2 className={`${dimensions.textSub} font-medium tracking-[0.4em] text-brand-espresso/60 mt-0.5 uppercase`}>
            CANTINA DE VINOS
          </h2>
        </div>
      )}
    </div>
  );
}
