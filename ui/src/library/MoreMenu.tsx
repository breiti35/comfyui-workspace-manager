import type { ReactNode } from "react";
import { Menu, MenuButton, MenuList, Portal } from "@chakra-ui/react";
import { IconDots } from "@tabler/icons-react";
import { useT } from "../i18n/LanguageContext";
import { useCanvasClosedMenu } from "./useCanvasClosedMenu";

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
  const menu = useCanvasClosedMenu();
  const text = label ?? t("library.more");

  return (
    <Menu
      {...menu}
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
        <MenuList>
          {children}
        </MenuList>
      </Portal>
    </Menu>
  );
}
