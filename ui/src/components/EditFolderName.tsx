import { useContext } from "react";
import { foldersTable } from "../db-tables/WorkspaceDB";
import { RecentFilesContext } from "../WorkspaceContext";
import type { Folder } from "../types/dbTypes";
import { useT } from "../i18n/LanguageContext";
import type { TransKey } from "../i18n/translations";
import NameDialog from "./NameDialog";

type Props = {
  folder: Folder;
  onclose: () => void;
};

export default function EditFolderNameModal({ folder, onclose }: Props) {
  const { t } = useT();
  const { onRefreshFilesList } = useContext(RecentFilesContext);

  const rename = async (name: string): Promise<TransKey | null> => {
    if (name === folder.name) return null;
    const free = await foldersTable?.generateUniqueName(
      name,
      folder.parentFolderID ?? "",
    );
    if (free !== name) return "app.name.taken";
    await foldersTable?.update(folder.id, { name });
    onRefreshFilesList?.();
    return null;
  };

  return (
    <NameDialog
      title={t("folder.renameTitle")}
      label={t("folder.nameLabel")}
      initialName={folder.name}
      onSubmit={rename}
      onClose={onclose}
    />
  );
}
