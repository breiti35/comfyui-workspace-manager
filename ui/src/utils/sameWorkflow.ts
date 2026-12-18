import { COMFYSPACE_TRACKING_FIELD_NAME } from "../const";

function withoutTracking(graph: any) {
  return JSON.stringify({
    ...graph,
    extra: { ...graph?.extra, [COMFYSPACE_TRACKING_FIELD_NAME]: undefined },
  });
}

/**
 * Does the canvas still show the saved workflow? Our own bookkeeping in
 * extra.workspace_info is ignored: saving adds fields to the file (saveLock,
 * cloudID, ...) that the graph on the canvas does not have, which made every
 * saved workflow look unsaved after a page reload.
 */
export function sameWorkflow(savedJson: string | undefined, graph: unknown) {
  if (!savedJson) return false;
  try {
    // round trip drops undefined values, like in the saved file
    return (
      withoutTracking(JSON.parse(savedJson)) ===
      withoutTracking(JSON.parse(JSON.stringify(graph)))
    );
  } catch {
    return false;
  }
}
