import React, { useState } from 'react';

interface ShoeImageProps {
  src: string;
  alt: string;
  className?: string;
}

export const ShoeImage: React.FC<ShoeImageProps> = ({ src, alt, className = '' }) => {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={`w-full h-full bg-[#F4F4F4] flex flex-col items-center justify-center p-6 text-center select-none ${className}`}
        role="img"
        aria-label={alt}
      >
        <svg
          viewBox="0 0 240 120"
          className="w-40 h-20 text-[#111111] mb-3"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M22 86C48 86 86 72 114 44C128 30 140 20 152 20C162 20 172 38 192 46C212 54 224 62 226 76C228 84 222 92 214 94H18C12 94 12 86 22 86Z"
            stroke="currentColor"
            strokeWidth="2"
            fill="#FFFFFF"
          />
          <path
            d="M14 94H222C225 94 226 101 220 104C198 108 140 108 80 108C40 108 18 107 13 102C10 99 11 94 14 94Z"
            fill="currentColor"
          />
          <path d="M116 48L134 56M126 38L144 46M136 28L154 36" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
        </svg>
        <span className="text-[11px] font-medium tracking-wide text-[#555555] uppercase">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};
