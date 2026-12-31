import { useContext, useEffect, useState } from "react";
import {
  Button,
  Menu,
  MenuButton,
  MenuDivider,
  MenuItem,
  MenuList,
} from "@chakra-ui/react";
import {
  IconArrowBackUpDouble,
  IconChevronDown,
  IconCopy,
  IconDeviceFloppy,
  IconDownload,
  IconHistory,
  IconLock,
  IconLockOpen,
  IconPencil,
  IconPlus,
} from "@tabler/icons-react";
import { userSettingsTable, workflowsTable } from "../db-tables/WorkspaceDB";
import { WorkspaceContext } from "../WorkspaceContext";
import { useT } from "../i18n/LanguageContext";
import { app } from "../utils/comfyapp";
import { downloadJsonFile } from "../utils/downloadJsonFile";
import { formatShortcut } from "../utils/formatShortcut";
import { BAR_BTN } from "./barButton";

/** Everything that can be done with the workflow on the canvas. */
export default function FileMenu() {
  const { t, lang } = useT();
  const {
    curFlowID,
    isDirty,
    discardUnsavedChanges,
    loadNewWorkflow,
    openRoute,
    requestSave,
    setWorkflowLock,
  } = useContext(WorkspaceContext);
  const [isOpen, setIsOpen] = useState(false);
  const noWorkflow = !curFlowID;
  const locked = !!workflowsTable?.curWorkflow?.saveLock;
  const shortcuts = userSettingsTable?.settings?.shortcuts;

  // The canvas swallows the mouse events Chakra closes its menus with.
  useEffect(() => {
    if (!isOpen) return;
    const close = (e: PointerEvent) => {
      if (e.target === app.canvasEl) setIsOpen(false);
    };
    window.addEventListener("pointerdown", close, true);
    return () => window.removeEventListener("pointerdown", close, true);
  }, [isOpen]);

  const exportFile = () =>
    downloadJsonFile(
      JSON.stringify(app.graph.serialize(), null, 2),
      workflowsTable?.curWorkflow?.name ??
        t("topbar.newWorkflow.defaultName"),
    );

  return (
    <Menu
      isOpen={isOpen}
      onOpen={() => setIsOpen(true)}
      onClose={() => setIsOpen(false)}
      isLazy
      strategy="fixed"
    >
      <MenuButton
        as={Button}
        {...BAR_BTN}
        px={2}
        fontWeight={500}
        rightIcon={<IconChevronDown size={16} />}
        iconSpacing={1}
      >
        {t("file.menu")}
      </MenuButton>
      <MenuList zIndex={1000} color="var(--chakra-colors-chakra-body-text)">
        <MenuItem icon={<IconPlus size={18} />} onClick={() => loadNewWorkflow()}>
          {t("drawer.newWorkflow")}
        </MenuItem>
        <MenuDivider />
        <MenuItem
          icon={<IconDeviceFloppy size={18} />}
          command={formatShortcut(shortcuts?.save, lang)}
          onClick={requestSave}
        >
          {t("file.save")}
        </MenuItem>
        <MenuItem
          icon={<IconCopy size={18} />}
          command={formatShortcut(shortcuts?.saveAs, lang)}
          onClick={() => openRoute("saveAsModal")}
        >
          {t("file.saveAs")}
        </MenuItem>
        <MenuItem
          icon={<IconArrowBackUpDouble size={18} />}
          // locked ones never count as changed, but can be reset to the file
          isDisabled={noWorkflow || (!isDirty && !locked)}
          onClick={discardUnsavedChanges}
        >
          {t("file.discard")}
        </MenuItem>
        <MenuDivider />
        <MenuItem
          icon={<IconPencil size={18} />}
          isDisabled={noWorkflow}
          onClick={() => openRoute("renameModal")}
        >
          {t("file.rename")}
        </MenuItem>
        <MenuItem
          icon={locked ? <IconLockOpen size={18} /> : <IconLock size={18} />}
          isDisabled={noWorkflow}
          title={locked ? t("drawer.unlockTooltip") : t("drawer.lockTooltip")}
          onClick={() => setWorkflowLock(curFlowID!, !locked)}
        >
          {locked ? t("drawer.unlock") : t("drawer.lock")}
        </MenuItem>
        <MenuItem
          icon={<IconHistory size={18} />}
          isDisabled={noWorkflow}
          onClick={() => openRoute("versionHistory")}
        >
          {t("file.history")}
        </MenuItem>
        <MenuDivider />
        <MenuItem icon={<IconDownload size={18} />} onClick={exportFile}>
          {t("file.export")}
        </MenuItem>
      </MenuList>
    </Menu>
  );
}
