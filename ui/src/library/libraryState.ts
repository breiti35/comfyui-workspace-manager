import { useSyncExternalStore } from "react";
import { isLibrarySection, type LibrarySection } from "./libraryContext";
import { getCompactSection, type CompactSection } from "./compact/compactState";
import { windowTargetFor } from "./dockNavigation";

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

// A window shown for the moment although the library is set to docked ("open in
// library", a section the dock cannot show). Never persisted.
let temporary: { returnToDock: boolean } | null = null;
// The dock area the current window was opened from, for docking back into it.
let undockedFrom: CompactSection | null = null;
const effectiveDocked = () => docked && !temporary;

export function setLibraryDocked(v: boolean, from: CompactSection | null = null) {
  docked = v;
  temporary = null;
  undockedFrom = from;
  writeLS(DOCK_KEY, v ? "1" : "0");
  emit();
}
/** `returnToDock`: closing the window leads back to the (open) docked bar. */
export function showLibraryWindowTemporarily(returnToDock: boolean) {
  if (!effectiveDocked()) return; // already a window: keep how it was opened
  temporary = { returnToDock };
  undockedFrom = getCompactSection();
  emit();
}
export function endTemporaryLibraryWindow() {
  if (!temporary) return;
  temporary = null;
  emit();
}
export function temporaryWindowReturnsToDock(): boolean {
  return !!temporary?.returnToDock;
}
export function getUndockedArea(): CompactSection | null {
  return undockedFrom;
}
/** The window moved on to another section (or closed): forget where from. */
export function keepUndockedArea(section: LibrarySection | null) {
  if (undockedFrom && windowTargetFor(undockedFrom).section !== section)
    undockedFrom = null;
}
/** Docked as it shows right now (false while a temporary window is up). */
export function isLibraryDocked(): boolean {
  return effectiveDocked();
}
// A form with unsaved input asks before the section it is in goes away.
let leaveGuard: ((leave: () => void) => void) | null = null;
export function setLibraryLeaveGuard(
  guard: ((leave: () => void) => void) | null,
) {
  leaveGuard = guard;
}
/** Runs `leave`, after asking if there is unsaved input. */
export function leaveLibrarySection(leave: () => void) {
  if (leaveGuard) leaveGuard(leave);
  else leave();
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
  return useSyncExternalStore(subscribe, effectiveDocked);
}
export function useLibraryDockSide(): "left" | "right" {
  return useSyncExternalStore(subscribe, () => dockSide);
}
export function useLibraryDockWidth(): number {
  return useSyncExternalStore(subscribe, () => dockWidth);
}
