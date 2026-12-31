import type { Lang } from "../i18n/translations";

/** Date and time the way they are written in the UI language. */
export const formatDate = (time: number | string | undefined, lang: Lang) =>
  time
    ? new Date(time).toLocaleString(lang === "de" ? "de-DE" : "en-US", {
        dateStyle: "medium",
        timeStyle: "short",
      })
    : "";
