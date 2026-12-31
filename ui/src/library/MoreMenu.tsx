import { useEffect, useState, type ReactNode } from "react";
import { Menu, MenuButton, MenuList, Portal } from "@chakra-ui/react";
import { IconDots } from "@tabler/icons-react";
import { useT } from "../i18n/LanguageContext";
import { app } from "../utils/comfyapp";

/**
 * "More" button for what is rarely needed. Children are Chakra menu parts
 * (MenuItem, MenuDivider, MenuOptionGroup ...). Used by every tool row, so it
 * looks and closes the same everywhere, in the window and in the docked bar.
 */
export default function MoreMenu({
  children,
  label,
  iconOnly,
  className = "lib-btn",
}: {
  children: ReactNode;
  /** defaults to "More" */
  label?: string;
  iconOnly?: boolean;
  className?: string;
}) {
  const { t } = useT();
  const [isOpen, setIsOpen] = useState(false);
  const text = label ?? t("library.more");

  // Docked, the canvas stays usable, and it swallows the mouse events Chakra
  // closes its menus with.
  useEffect(() => {
    if (!isOpen) return;
    const close = (e: PointerEvent) => {
      if (e.target === app.canvasEl) setIsOpen(false);
    };
    window.addEventListener("pointerdown", close, true);
    return () => window.removeEventListener("pointerdown", close, true);
  }, [isOpen]);

  return (
    <Menu
      isOpen={isOpen}
      onOpen={() => setIsOpen(true)}
      onClose={() => setIsOpen(false)}
      isLazy
      strategy="fixed"
      placement="bottom-end"
    >
      <MenuButton
        type="button"
        className={className}
        title={text}
        aria-label={text}
      >
        <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
          <IconDots size={14} />
          {!iconOnly && text}
        </span>
      </MenuButton>
      <Portal>
        <MenuList zIndex="popover" color="var(--chakra-colors-chakra-body-text)">
          {children}
        </MenuList>
      </Portal>
    </Menu>
  );
}
