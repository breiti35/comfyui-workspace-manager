import { useContext } from "react";
import { WorkspaceContext } from "../WorkspaceContext";
import NameDialog from "../components/NameDialog";
import { VersionHistoryDrawer } from "../components/VersionHistoryDrawer";
import { workflowsTable } from "../db-tables/WorkspaceDB";
import { useT } from "../i18n/LanguageContext";

/** Dialogs of the current workflow; opened by route from menu and shortcut. */
export default function WorkflowDialogs() {
  const { t } = useT();
  const { route, closeRoute, saveAsNewWorkflow, renameWorkflow } =
    useContext(WorkspaceContext);
  const workflow = workflowsTable?.curWorkflow;

  if (route === "saveAsModal") {
    return (
      <NameDialog
        title={workflow ? t("file.saveAs") : t("file.saveTitle")}
        label={t("topbar.newWorkflow.nameLabel")}
        initialName={workflow?.name ?? t("topbar.newWorkflow.defaultName")}
        onSubmit={saveAsNewWorkflow}
        onClose={closeRoute}
      />
    );
  }
  if (!workflow) return null;
  if (route === "renameModal") {
    return (
      <NameDialog
        title={t("file.renameTitle")}
        label={t("topbar.newWorkflow.nameLabel")}
        initialName={workflow.name}
        onSubmit={(name) => renameWorkflow(workflow, name)}
        onClose={closeRoute}
      />
    );
  }
  if (route === "versionHistory") {
    return <VersionHistoryDrawer onClose={closeRoute} />;
  }
  return null;
}
