/** Entries of the workflow folder select that are not folders (ids are UUIDs). */
export const ROOT = "__root";
export const RECENT = "__recent";
const RECENT_DAYS = 7;

/** The folder the selection points to; "all", "no folder" and "recent" have none. */
export const selectedFolderId = (sel: string): string | undefined =>
  sel && sel !== ROOT && sel !== RECENT ? sel : undefined;

export function matchesFolderSel(
  flow: {
    parentFolderID?: string | null;
    updateTime: number;
    lastOpenedTime?: number;
  },
  sel: string,
  inFolder: (folderId: string) => boolean,
  now: number,
): boolean {
  if (sel === ROOT) return !flow.parentFolderID;
  if (sel === RECENT) {
    const last = Math.max(flow.updateTime, flow.lastOpenedTime ?? 0);
    return last >= now - RECENT_DAYS * 86400000;
  }
  return !sel || inFolder(sel);
}
