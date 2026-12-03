"use client";

import { useCivicEye } from "@/lib/store";
import { Language } from "@/lib/types";

const LANGS: { code: Language; label: string }[] = [
  { code: "en", label: "EN" },
  { code: "pa", label: "ਪੰਜਾਬੀ" },
  { code: "hi", label: "हिन्दी" },
];

export function LanguageToggle() {
  const { language, setLanguage } = useCivicEye();

  return (
    <div className="lang-switcher" role="group" aria-label="Language selector">
      {LANGS.map((item) => (
        <button
          key={item.code}
          type="button"
          onClick={() => setLanguage(item.code)}
          className={`lang-btn ${language === item.code ? "active" : ""}`}
          aria-pressed={language === item.code}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}
