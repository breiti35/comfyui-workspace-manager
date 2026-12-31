import { createContext } from "react";
import type { Folder, Workflow } from "./types/dbTypes";
import type { TransKey } from "./i18n/translations";
import type { WorkspaceRoute } from "./types/types";
export type JsonDiff = {
  old: Object;
  new: Object;
} | null;

export const WorkspaceContext = createContext<{
  curFlowID: string | null;
  onDuplicateWorkflow?: (flowID: string, newFlowName?: string) => void;
  loadWorkflowID: (id: string | null) => void;
  setIsDirty: (dirty: boolean) => void;
  saveCurWorkflow: (force?: boolean) => Promise<boolean>;
  /** Save as the user means it: asks for a name first if there is none. */
  requestSave: () => Promise<void>;
  /** These two return the text to show when the name can't be used. */
  saveAsNewWorkflow: (name: string) => Promise<TransKey | null>;
  renameWorkflow: (
    workflow: Pick<Workflow, "id" | "name" | "parentFolderID">,
    name: string,
  ) => Promise<TransKey | null>;
  /** Changes when a workflow was added, renamed or locked. */
  workflowsStamp: number;
  setWorkflowLock: (id: string, locked: boolean) => Promise<boolean>;
  loadEarlierState: (json: string) => Promise<void>;
  discardUnsavedChanges: () => Promise<void>;
  isDirty: boolean;
  loadNewWorkflow: (input?: {
    json?: string;
    name?: string;
    parentFolderID?: string;
  }) => void;
  loadFilePath: (path: string, overwriteCurrent?: boolean) => void;
  /** @deprecated Narrow compatibility shim - prefer openRoute/closeRoute/resetRoutes. */
  setRoute: (route: WorkspaceRoute) => void;
  route: WorkspaceRoute;
  routeStack: WorkspaceRoute[];
  openRoute: (route: WorkspaceRoute) => void;
  closeRoute: () => void;
  resetRoutes: () => void;
  setCurFlowIDAndName: (workflow: Workflow | null) => void;
}>({
  curFlowID: null,
  loadWorkflowID: () => {},
  saveCurWorkflow: async () => false,
  requestSave: async () => {},
  workflowsStamp: 0,
  saveAsNewWorkflow: async () => null,
  renameWorkflow: async () => null,
  setWorkflowLock: async () => false,
  loadEarlierState: async () => {},
  discardUnsavedChanges: async () => {},
  isDirty: false,
  loadNewWorkflow: () => {},
  loadFilePath: () => {},
  setRoute: () => {},
  route: "root",
  routeStack: ["root"],
  openRoute: () => {},
  closeRoute: () => {},
  resetRoutes: () => {},
  setIsDirty: () => {},
  setCurFlowIDAndName: () => {},
});

export const RecentFilesContext = createContext<{
  onRefreshFilesList?: () => void;
  draggingFile?: Workflow | Folder;
  setDraggingFile?: (file: Workflow | Folder) => void;
  isMultiSelecting?: boolean;
  multiSelectedFlowsID?: string[];
  onMultiSelectFlow?: (flowId: string, selected: boolean) => void;
  onDeleteFlow?: (flowId: string) => void;
  refreshFolderStamp: number;
  setRefreshFolderStamp: (stamp: number) => void;
}>({
  refreshFolderStamp: 0,
  setRefreshFolderStamp: () => {},
});
