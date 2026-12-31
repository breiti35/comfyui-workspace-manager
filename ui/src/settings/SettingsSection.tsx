import { ReactNode, useState } from "react";
import "./settings.css";

// Settings group as an index card: mono title strip, body with the controls.
export default function SettingsSection({
  title,
  children,
  wide,
  collapsible,
}: {
  title: string;
  children: ReactNode;
  /** span both columns in the wide layout */
  wide?: boolean;
  /** rarely needed: starts closed, the title strip opens it */
  collapsible?: boolean;
}) {
  const [open, setOpen] = useState(!collapsible);
  return (
    <section className={"lib-set-card" + (wide ? " wide" : "")}>
      {collapsible ? (
        <button
          type="button"
          className="lib-set-title"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          {title}
          <span className="caret" aria-hidden>
            {open ? "▲" : "▼"}
          </span>
        </button>
      ) : (
        <h2 className="lib-set-title">{title}</h2>
      )}
      {open && <div className="lib-set-body">{children}</div>}
    </section>
  );
}
