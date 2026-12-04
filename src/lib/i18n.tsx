"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

export type UiLang = "en" | "he";

const LANG_KEY = "quietfold_lang_v1";

interface I18nCtx {
  lang: UiLang;
  setLang: (lang: UiLang) => void;
  toggleLang: () => void;
}

const Context = createContext<I18nCtx>({
  lang: "en",
  setLang: () => {},
  toggleLang: () => {},
});

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<UiLang>("en");

  useEffect(() => {
    try {
      const saved = localStorage.getItem(LANG_KEY);
      if (saved === "he" || saved === "en") setLangState(saved);
    } catch {}
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "he" ? "rtl" : "ltr";
    try {
      localStorage.setItem(LANG_KEY, lang);
    } catch {}
  }, [lang]);

  return (
    <Context.Provider
      value={{
        lang,
        setLang: setLangState,
        toggleLang: () => setLangState((cur) => (cur === "en" ? "he" : "en")),
      }}
    >
      {children}
    </Context.Provider>
  );
}

export function useI18n() {
  return useContext(Context);
}
