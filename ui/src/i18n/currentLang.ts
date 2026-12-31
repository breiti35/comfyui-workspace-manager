import { translations, type Lang, type TransKey } from "./translations";

/** Without a stored choice the UI speaks the browser's language. */
export function browserLang(): Lang {
  try {
    return navigator.language?.toLowerCase().startsWith("de") ? "de" : "en";
  } catch {
    return "en";
  }
}

let current: Lang = browserLang();
export const setCurrentLang = (l: Lang) => {
  current = l;
};

/** Translate outside of React components. */
export const tr = (key: TransKey): string =>
  translations[current][key] ?? translations.en[key] ?? key;
