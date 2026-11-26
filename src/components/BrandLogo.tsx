import React from 'react';

interface BrandLogoProps {
  variant?: 'light' | 'dark';
  showTagline?: boolean;
}

export function BrandLogo({ variant = 'dark', showTagline = false }: BrandLogoProps) {
  const isLightText = variant === 'light';
  return (
    <div className="inline-flex items-center gap-3 shrink-0">
      <svg
        width="36"
        height="36"
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          width="36"
          height="36"
          rx="8"
          fill={isLightText ? '#1E3A8A' : '#0B192C'}
        />
        <rect x="8" y="9" width="20" height="14" rx="3" stroke="#FFFFFF" strokeWidth="1.8" />
        <path d="M8 15H28" stroke="#60A5FA" strokeWidth="1.8" />
        <circle cx="12.5" cy="26" r="2" fill="#60A5FA" />
        <circle cx="23.5" cy="26" r="2" fill="#60A5FA" />
        <path d="M14 9V6.5H22V9" stroke="#93C5FD" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
      <div className="min-w-0">
        <span
          className={`block font-display text-base font-bold tracking-tight whitespace-nowrap ${
            isLightText ? 'text-white' : 'text-slate-900'
          }`}
        >
          SVCE BUS TRACKER
        </span>
        {showTagline ? (
          <span
            className={`block text-xs whitespace-nowrap ${
              isLightText ? 'text-slate-300' : 'text-slate-500'
            }`}
          >
            Every Bus. Every Route. Every Journey. Live.
          </span>
        ) : null}
      </div>
    </div>
  );
}
