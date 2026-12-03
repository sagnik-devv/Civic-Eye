import { Language } from "../types";
import { en, TranslationDict } from "./en";
import { pa } from "./pa";
import { hi } from "./hi";

const DICTIONARIES: Record<Language, TranslationDict> = {
  en,
  pa,
  hi,
};

export function getDictionary(lang: Language): TranslationDict {
  return DICTIONARIES[lang] || en;
}
