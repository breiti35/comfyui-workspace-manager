import { useContext } from "react";
import { Menu, MenuButton, MenuItem, MenuList, Portal } from "@chakra-ui/react";
import { IconChevronDown } from "@tabler/icons-react";
import { WorkspaceContext } from "../../WorkspaceContext";
import { useT } from "../../i18n/LanguageContext";
import { useCanvasClosedMenu } from "../../library/useCanvasClosedMenu";

/**
 * "Open workflow" opens the image as a new workflow. Taking it into the current
 * one is rarer and can lose work, so it sits in the small menu beside it.
 */
export function OpenWorkflowButton({
  path,
  small,
}: {
  path: string;
  /** fits into a grid tile */
  small?: boolean;
}) {
  const { t } = useT();
  const { curFlowID, loadFilePath } = useContext(WorkspaceContext);
  const menu = useCanvasClosedMenu();

  const size = small ? { height: 26, fontSize: 12, padding: "0 7px" } : {};
  return (
    // Clicks stay here (also those from the menu): a tile opens on click.
    <span
      style={{ display: "inline-flex", gap: 2 }}
      onClick={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        className="lib-btn primary"
        style={size}
        onClick={() => loadFilePath(path)}
      >
        {t("gallery.openWorkflow")}
      </button>
      {curFlowID != null && (
        <Menu
          {...menu}
          isLazy
          strategy="fixed"
          placement="bottom-end"
        >
          <MenuButton
            type="button"
            className="lib-btn primary icon-sm"
            style={small ? { height: 26, width: 24 } : undefined}
            title={t("gallery.openOptions")}
            aria-label={t("gallery.openOptions")}
          >
            <span style={{ display: "inline-flex" }}>
              <IconChevronDown size={14} />
            </span>
          </MenuButton>
          <Portal>
            <MenuList>
              <MenuItem onClick={() => loadFilePath(path, true)}>
                {t("gallery.applyToCurrent")}
              </MenuItem>
            </MenuList>
          </Portal>
        </Menu>
      )}
    </span>
  );
}
