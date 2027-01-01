import { Box, Menu, MenuList, MenuItem, Portal } from "@chakra-ui/react";
import { MouseEvent, useContext, useState } from "react";
import { RecentFilesContext, WorkspaceContext } from "../WorkspaceContext";
import { foldersTable } from "../db-tables/WorkspaceDB";
import EditFolderNameModal from "../components/EditFolderName";
import {
  IconFolderPlus,
  IconPencil,
  IconPlus,
  IconTrash,
} from "@tabler/icons-react";
import { EFlowOperationType, Folder } from "../types/dbTypes";
import ImportFlowsFileInput from "./ImportFlowsFileInput";
import { useDialog } from "../components/AlertDialogProvider";
import { getFileCountInFolder } from "../db-tables/DiskFileUtils";
import { useT } from "../i18n/LanguageContext";

type Props = {
  menuPosition: { x: number; y: number };
  onClose: () => void;
  isopen: boolean;
  folder: Folder;
};
export default function FilesListFolderItemRightClickMenu({
  menuPosition,
  isopen,
  folder,
  onClose,
}: Props) {
  const { t } = useT();
  const [isRenameOpen, setIsRenameOpen] = useState(false);
  const { onRefreshFilesList } = useContext(RecentFilesContext);
  const { loadNewWorkflow } = useContext(WorkspaceContext);
  const { showDialog } = useDialog();

  const onClickNewFolder = async (e: MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    await foldersTable?.create({
      name: t("drawer.newFolderName"),
      parentFolderID: folder.id,
    });
    onRefreshFilesList && onRefreshFilesList();
  };
  const onClickNewFile = async (e: MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    onClose();
    loadNewWorkflow({ parentFolderID: folder.id });
  };

  const openDeleteConfirm = async (e: MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    const fileCount = await getFileCountInFolder(folder.id);
    showDialog(
      `${t("drawer.deleteFolderConfirmPrefix")}${fileCount}${t("drawer.deleteFolderConfirmSuffix")}`,
      [
        // {
        //   label: "Keep and move to root directory",
        //   colorScheme: "blue",
        //   onClick: () => {
        //     onDelete(EFlowOperationType.MOVE_TO_ROOT_FOLDER);
        //   },
        // },
        {
          label: t("drawer.deleteAllFiles"),
          colorScheme: "red",
          onClick: () => {
            onDelete(EFlowOperationType.DELETE);
          },
        },
      ],
    );
  };

  const onDelete = async (operationType: EFlowOperationType) => {
    await foldersTable?.deleteFolder(folder.id, operationType);
    onClose();
    onRefreshFilesList && onRefreshFilesList();
  };

  return (
    <>
      {/* the position is meant for the page, the library window has its own origin */}
      <Portal>
        <Box
          position="fixed"
          zIndex="popover"
          top={`${menuPosition.y}px`}
          // stays on screen next to a bar docked on the right
          left={`min(${menuPosition.x}px, calc(100vw - 240px))`}
        >
          <Menu
            isOpen={isopen}
            onClose={onClose}
            isLazy
            lazyBehavior="keepMounted"
          >
            <MenuList>
              <MenuItem
                icon={<IconPencil size={19} />}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setIsRenameOpen(true);
                }}
              >
                {t("drawer.rename")}
              </MenuItem>
              <MenuItem
                icon={<IconTrash size={19} />}
                onClick={openDeleteConfirm}
              >
                {t("drawer.delete")}
              </MenuItem>
              <MenuItem
                onClick={onClickNewFolder}
                icon={<IconFolderPlus size={19} />}
              >
                {t("drawer.newFolder")}
              </MenuItem>
              <MenuItem onClick={onClickNewFile} icon={<IconPlus size={19} />}>
                {t("drawer.newWorkflow")}
              </MenuItem>
              <ImportFlowsFileInput
                parentFolderID={folder.id}
                onlyImportFile={true}
              />
            </MenuList>
          </Menu>
        </Box>
      </Portal>

      {isRenameOpen && (
        <EditFolderNameModal
          folder={folder}
          onclose={() => setIsRenameOpen(false)}
        />
      )}
    </>
  );
}
