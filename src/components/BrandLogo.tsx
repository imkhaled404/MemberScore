"use client";

import React, { useState } from "react";

interface BrandLogoProps {
  className?: string;
}

export function BrandLogo({ className = "w-10 h-10" }: BrandLogoProps) {
  const [useLocalCrest, setUseLocalCrest] = useState(false);

  if (useLocalCrest) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src="/icon-192.png"
        alt="NIRAT MPMS Emblem"
        className={`${className} rounded-xl object-cover shadow-sm ring-1 ring-gold-400/40`}
      />
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="https://www.niratbd.org/logo.ico"
      alt="NIRAT Logo"
      onError={() => setUseLocalCrest(true)}
      className={`${className} rounded-xl object-contain bg-white/95 p-0.5 shadow-sm ring-1 ring-gold-400/50`}
    />
  );
}
