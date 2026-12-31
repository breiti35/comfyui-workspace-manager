import { chakra, Tooltip } from "@chakra-ui/react";
import { useContext } from "react";
import { WorkspaceContext } from "../WorkspaceContext";
import { useT } from "../i18n/LanguageContext";
import { BAR_BTN } from "../topbar/barButton";

/** Name of the current workflow; a click renames it. */
export default function EditFlowName({ displayName }: { displayName: string }) {
  const { t } = useT();
  const { curFlowID, isDirty, openRoute } = useContext(WorkspaceContext);
  if (curFlowID == null) return null;
  return (
    <Tooltip
      label={`${displayName} – ${t("topbar.renameHint")}`}
      placement="bottom"
    >
      <chakra.button
        type="button"
        onClick={() => openRoute("renameModal")}
        maxW={160}
        px={1}
        height={BAR_BTN.height}
        borderRadius={BAR_BTN.borderRadius}
        color={BAR_BTN.color}
        _hover={BAR_BTN._hover}
        _focusVisible={BAR_BTN._focusVisible}
        fontWeight={500}
        whiteSpace="nowrap"
        overflow="hidden"
        textOverflow="ellipsis"
      >
        {isDirty && "* "}
        {displayName}
      </chakra.button>
    </Tooltip>
  );
}
