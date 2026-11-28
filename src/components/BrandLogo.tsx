"use client";

import React, { useState } from "react";

interface BrandLogoProps {
  className?: string;
}

export function BrandLogo({ className = "w-10 h-10" }: BrandLogoProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <svg
        viewBox="0 0 64 64"
        className={className}
        xmlns="http://www.w3.org/2000/svg"
      >
        <circle cx="32" cy="32" r="30" fill="#064e3b" stroke="#f59e0b" strokeWidth="3" />
        <circle cx="32" cy="32" r="22" fill="#022c22" stroke="#10b981" strokeWidth="1.5" />
        <text
          x="32"
          y="37"
          textAnchor="middle"
          fill="#ffffff"
          fontSize="14"
          fontWeight="800"
          fontFamily="sans-serif"
        >
          NIRAT
        </text>
      </svg>
    );
  }

  return (
    <img
      src="https://www.niratbd.org/logo.ico"
      alt="NIRAT Logo"
      onError={() => setFailed(true)}
      className={`${className} rounded-xl object-contain bg-slate-900/40 p-0.5 ring-1 ring-emerald-400/30`}
    />
  );
}
