import { ESortTypes } from "../RecentFilesDrawer/types";
import { scanLocalFiles } from "../apis/TwowaySyncApi";
import type { ScanLocalFile, ScanLocalFolder } from "../apis/TwowaySyncApi";
import { isFolder } from "../db-tables/WorkspaceDB";
import { indexdb } from "../db-tables/indexdb";
import type { Folder, Workflow } from "../types/dbTypes";
import { sortFileItem } from "../utils";
import { sanitizeRelPath } from "./OsPathUtils";

export async function scanMyWorkflowsDir(
  parentFolderID: string | null,
  sortBy?: ESortTypes,
): Promise<(Workflow | Folder)[]> {
  const parentRelPath = sanitizeRelPath(parentFolderID ?? "");
  // folderID is the relative path of the folder in two way sync mode
  const fileList = await scanLocalFiles(parentRelPath);

  const allFilesPromises = fileList.map(async (file) => {
    const fileName = file.name;
    const relPath = [parentRelPath, fileName].join("/");
    if (scanFileIsFolder(file)) {
      // is folder
      const folder: Folder = {
        id: sanitizeRelPath(relPath),
        name: file.name,
        parentFolderID: parentRelPath,
        type: "folder",
        createTime: Date.now(),
        updateTime: Date.now(),
      };
      return folder;
    } else {
      // is workflow

      const existingWorkflow = await indexdb.workflows
        ?.get(file.id)
        .catch((err) => {
          console.error(
            "Error getting workflow from indexdb",
            file.id,
            relPath,
            err,
          );
          return null;
        });

      const newWorkflow: Workflow = {
        cloudID: file.cloudID,
        coverMediaPath: file.coverMediaPath,
        saveLock: file.saveLock,
        ...existingWorkflow,
        id: file.id,
        json: file.json ?? "{}",
        name: fileName.replace(/\.json$/, ""),
        parentFolderID: parentRelPath,
        createTime: file.createTime,
        // setting updateTime will result latestVersionChcek() always fail if in
        // workflow.get() not pull updateTime from file
        updateTime: file.updateTime,
      };
      return newWorkflow;
    }
  });

  const result = await Promise.all(allFilesPromises);
  indexdb.workflows.bulkPut(
    result.filter((item) => !isFolder(item)) as Workflow[],
  );
  const all = result.filter((item) => item != null) as (Workflow | Folder)[];
  return sortFileItem(all, sortBy ?? ESortTypes.RECENTLY_MODIFIED);
}

/** Folder id (= relative path, "" for the root) a scanned item lives in. */
function parentOf(relPath: string) {
  return sanitizeRelPath(relPath.split("/").slice(0, -1).join("/"));
}

/**
 * All workflows on disk (two way sync mode), mirrored into indexdb.
 * workflow.get() only finds what indexdb knows: without the mirror no existing
 * file can be opened in a browser that has not seen it yet - e.g. on every new
 * RunPod pod, whose new URL comes with an empty indexdb.
 */
export async function scanAllWorkflows(): Promise<Workflow[]> {
  const files = (await scanLocalFiles("", true)).filter(
    (f) => f?.type === "workflow",
  ) as ScanLocalFile[];
  const known = await indexdb.workflows.bulkGet(files.map((f) => f.id));
  const added: Workflow[] = [];
  const moved: Workflow[] = [];
  const list = files.map((file, i) => {
    const existing = known[i];
    const workflow: Workflow = {
      cloudID: file.cloudID,
      coverMediaPath: file.coverMediaPath,
      saveLock: file.saveLock,
      ...existing,
      id: file.id,
      json: file.json ?? "{}",
      name: file.name.replace(/\.json$/, ""),
      parentFolderID: parentOf(file.relPath),
      createTime: file.createTime,
      // keep the stored time, latestVersionCheck() compares against it
      updateTime: existing?.updateTime ?? file.updateTime,
    };
    if (!existing) {
      added.push(workflow);
    } else if (
      existing.name !== workflow.name ||
      (existing.parentFolderID ?? "") !== workflow.parentFolderID
    ) {
      moved.push(workflow);
    }
    return workflow;
  });
  // add, not put: never overwrite a row another call stored in the meantime
  await indexdb.workflows.bulkAdd(added).catch(() => {});
  await Promise.all(
    moved.map(({ id, name, parentFolderID }) =>
      indexdb.workflows.update(id, { name, parentFolderID }),
    ),
  );
  return list;
}

/** All folders on disk (two way sync mode); their id is the relative path. */
export async function scanAllFolders(): Promise<Folder[]> {
  const items = await scanLocalFiles("", true, true);
  return items.filter(scanFileIsFolder).map((f) => ({
    id: sanitizeRelPath(f.relPath),
    name: f.name,
    parentFolderID: parentOf(f.relPath),
    type: "folder",
    createTime: f.createTime,
    updateTime: f.updateTime,
  }));
}

function scanFileIsFolder(
  scanFile: ScanLocalFile | ScanLocalFolder,
): scanFile is ScanLocalFolder {
  return "type" in scanFile && scanFile.type === "folder";
}
