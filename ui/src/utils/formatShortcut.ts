import type { Lang } from "../i18n/translations";

/** "Control+Alt+S" as written on the user's keyboard. */
export function formatShortcut(shortcut: string | undefined, lang: Lang) {
  const names: Record<string, string> =
    lang === "de"
      ? { Control: "Strg", Shift: "Umschalt", Command: "Cmd" }
      : { Control: "Ctrl", Command: "Cmd" };
  return (shortcut ?? "")
    .split("+")
    .map((k) => names[k] ?? k)
    .join("+");
}
