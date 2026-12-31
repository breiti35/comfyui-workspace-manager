import { useSyncExternalStore } from "react";
import { isLibrarySection, type LibrarySection } from "./libraryContext";

// Small module-level store shared by the topbar (open / dock buttons) and the
// library host. Dock, width and last section survive reloads through
// localStorage (a per-viewer convenience, so every access is guarded).

const DOCK_KEY = "workspaceManager.library.docked";
const WIDTH_KEY = "workspaceManager.library.dockWidth";
const SECTION_KEY = "workspaceManager.library.section";
const SIDE_KEY = "workspaceManager.library.dockSide";
/** ComfyUI's own icon rail on the left; a left dock sits next to it. */
export const DOCK_LEFT_OFFSET = 60;
export const DOCK_MIN_WIDTH = 340;
export const DOCK_MAX_WIDTH = 900;

function readLS(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function writeLS(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* storage unavailable: setting just won't persist */
  }
}

let docked = readLS(DOCK_KEY) === "1";
let dockWidth = Math.min(
  DOCK_MAX_WIDTH,
  Math.max(DOCK_MIN_WIDTH, Number(readLS(WIDTH_KEY)) || 460),
);
let dockSide: "left" | "right" = readLS(SIDE_KEY) === "left" ? "left" : "right";
const storedSection = readLS(SECTION_KEY) as LibrarySection | null;
let lastSection: LibrarySection =
  storedSection && isLibrarySection(storedSection) ? storedSection : "recentFlows";
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => listeners.delete(cb);
};

export function setLibraryDocked(v: boolean) {
  docked = v;
  writeLS(DOCK_KEY, v ? "1" : "0");
  emit();
}
export function setLibraryDockSide(s: "left" | "right") {
  dockSide = s;
  writeLS(SIDE_KEY, s);
  emit();
}
export function setLibraryDockWidth(w: number) {
  dockWidth = Math.min(DOCK_MAX_WIDTH, Math.max(DOCK_MIN_WIDTH, Math.round(w)));
  writeLS(WIDTH_KEY, String(dockWidth));
  emit();
}
export function rememberLibrarySection(s: LibrarySection) {
  // The gear leads there on purpose; "Library" should not.
  if (s === "settings") return;
  lastSection = s;
  writeLS(SECTION_KEY, s);
}
/** Section the "Library" button reopens (last one used). */
export function getLastLibrarySection(): LibrarySection {
  return lastSection;
}

export function useLibraryDocked(): boolean {
  return useSyncExternalStore(subscribe, () => docked);
}
export function useLibraryDockSide(): "left" | "right" {
  return useSyncExternalStore(subscribe, () => dockSide);
}
export function useLibraryDockWidth(): number {
  return useSyncExternalStore(subscribe, () => dockWidth);
}
