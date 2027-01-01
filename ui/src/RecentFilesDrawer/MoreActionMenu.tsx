import { ChangeEvent, useContext, useRef, useState } from "react";
import {
  IconButton,
  Menu,
  MenuButton,
  MenuItem,
  MenuList,
  Portal,
  Tooltip,
} from "@chakra-ui/react";
import {
  IconCopy,
  IconDotsVertical,
  IconExternalLink,
  IconLock,
  IconLockOpen,
  IconPencil,
  IconUpload,
} from "@tabler/icons-react";
import { Workflow } from "../types/dbTypes";
import { mediaTable, workflowsTable } from "../db-tables/WorkspaceDB";
import { WorkspaceContext } from "../WorkspaceContext";
import NameDialog from "../components/NameDialog";
import { useCanvasClosedMenu } from "../library/useCanvasClosedMenu";
import { openWorkflowInNewTab } from "../utils";
import { fetchApi } from "../Api";
import { useT } from "../i18n/LanguageContext";

type Props = {
  workflow: Workflow;
};
export default function MoreActionMenu({ workflow }: Props) {
  const { t } = useT();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { onDuplicateWorkflow, renameWorkflow, setWorkflowLock } =
    useContext(WorkspaceContext);
  const [isRenaming, setIsRenaming] = useState(false);
  const menu = useCanvasClosedMenu();

  const isLocked = !!workflow.saveLock;

  const onLockChange = () => {
    setWorkflowLock(workflow.id, !isLocked);
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files) return;

    const body = new FormData();

    Array.from(files).forEach((file, index) => {
      body.append(`images[${index}]`, file, file.name);
    });
    body.append("subfolder", "workspace_manager");
    const response = await fetchApi("/workspace/images/save", {
      method: "POST",
      body,
    });
    if (!response.ok) {
      console.error("Cover-Upload fehlgeschlagen", await response.text());
      return;
    }
    // Only the files the backend actually stored (rejected ones are left out,
    // possibly renamed to avoid overwriting another workflow's cover).
    const { savedNames = [] }: { savedNames?: string[] } = await response.json();
    savedNames.forEach((name) => {
      const localPath = `workspace_manager/${name}`;
      mediaTable?.create({
        workflowID: workflow.id,
        localPath: localPath,
      });
      workflowsTable?.updateMetaInfo(workflow.id, {
        coverMediaPath: localPath,
      });
    });
  };

  return (
    <>
      <Menu
        {...menu}
        isLazy
        closeOnSelect={false}
        strategy="fixed"
        placement="right-start"
        gutter={0}
      >
        <MenuButton
          border={0}
          as={IconButton}
          aria-label={t("drawer.menu.optionsAria")}
          icon={<IconDotsVertical size={20} />}
          size={"sm"}
          variant="outline"
        />
        {/* out of the card, which cuts off what hangs over its edge */}
        <Portal>
          <MenuList>
            <MenuItem
              icon={<IconPencil />}
              closeOnSelect
              onClick={() => setIsRenaming(true)}
            >
              {t("drawer.rename")}
            </MenuItem>
            <MenuItem
              icon={<IconCopy />}
              onClick={() =>
                onDuplicateWorkflow && onDuplicateWorkflow(workflow.id)
              }
            >
              {t("drawer.duplicate")}
            </MenuItem>
            <MenuItem
              icon={<IconExternalLink size={20} />}
              onClick={() => openWorkflowInNewTab(workflow.id)}
            >
              {t("drawer.openInNewTab")}
            </MenuItem>
            {/* <AddTagToWorkflowPopover workflow={workflow} /> */}
            <Tooltip
              hasArrow
              label={
                isLocked ? t("drawer.unlockTooltip") : t("drawer.lockTooltip")
              }
              placement="bottom"
            >
              <MenuItem
                icon={isLocked ? <IconLock /> : <IconLockOpen />}
                onClick={onLockChange}
              >
                {isLocked ? t("drawer.unlock") : t("drawer.lock")}
              </MenuItem>
            </Tooltip>
            <MenuItem
              icon={<IconUpload />}
              onClick={() => {
                fileInputRef.current?.click();
              }}
            >
              {t("drawer.uploadThumbnail")}
            </MenuItem>
          </MenuList>
        </Portal>
      </Menu>
      {isRenaming && (
        <NameDialog
          title={t("file.renameTitle")}
          label={t("topbar.newWorkflow.nameLabel")}
          initialName={workflow.name}
          onSubmit={(name) => renameWorkflow(workflow, name)}
          onClose={() => setIsRenaming(false)}
        />
      )}
      <input
        style={{ display: "none" }}
        ref={fileInputRef}
        type="file"
        accept=".json,image/png"
        multiple
        onChange={handleFileChange}
        onClick={(e) => {
          e.stopPropagation();
        }}
      />
    </>
  );
}
