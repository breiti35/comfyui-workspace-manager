import { sameWorkflow } from "./sameWorkflow";

type Current = { id: string; json?: string; saveLock?: boolean } | null | undefined;

/**
 * The graph as ComfyUI shows it right after loading or saving. ComfyUI fills in
 * missing fields while loading (sizes, new inputs ...), so comparing with the
 * file alone would call a workflow edited that nobody touched.
 */
let clean: { id: string; json: string } | null = null;

export function markClean(id: string, graph: unknown) {
  clean = { id, json: JSON.stringify(graph) };
}

/** Another graph is about to be loaded, the old state says nothing about it. */
export function forgetClean() {
  clean = null;
}

/** Locked workflows are never "unsaved": they cannot be saved at all. */
export function hasUnsavedChanges(cur: Current, graph: unknown): boolean {
  if (!cur || cur.saveLock) return false;
  if (clean?.id === cur.id && sameWorkflow(clean.json, graph)) return false;
  return !sameWorkflow(cur.json, graph);
}
