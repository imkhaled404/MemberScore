"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { SessionProvider } from "next-auth/react";
import { dictionary, type Locale } from "@/lib/i18n";

interface LocaleContextValue {
  locale: Locale;
  setLocale: (l: Locale) => void;
  t: (typeof dictionary)["en"] | (typeof dictionary)["bn"];
}

const LocaleContext = createContext<LocaleContextValue>({
  locale: "en",
  setLocale: () => {},
  t: dictionary.en,
});

export function useLocale() {
  return useContext(LocaleContext);
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("en");

  useEffect(() => {
    const saved = localStorage.getItem("mpms_locale");
    if (saved === "bn" || saved === "en") {
      setLocaleState(saved);
    }
  }, []);

  const setLocale = (l: Locale) => {
    setLocaleState(l);
    localStorage.setItem("mpms_locale", l);
  };

  return (
    <SessionProvider>
      <LocaleContext.Provider value={{ locale, setLocale, t: dictionary[locale] }}>
        {children}
      </LocaleContext.Provider>
    </SessionProvider>
  );
}
