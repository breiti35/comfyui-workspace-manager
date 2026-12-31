// Which area of the docked bar shows the same thing as which section of the
// library window. Pure (type imports only), so the tests can load it.
import type { LibrarySection } from "./libraryContext";
import type { CompactSection } from "./compact/compactState";

const AREA: Record<LibrarySection, CompactSection | null> = {
  recentFlows: "workflows",
  gallery: "gallery",
  promptLibrary: "prompts",
  modelList: "models",
  installModels: null, // window only
  downloads: "downloads",
  settings: "settings",
};

export function dockAreaFor(section: LibrarySection): CompactSection | null {
  return AREA[section];
}

/** Window section for a dock area; "preview" is the gallery's live tab. */
export function windowTargetFor(area: CompactSection): {
  section: LibrarySection;
  key?: "preview";
} {
  if (area === "live") return { section: "gallery", key: "preview" };
  const sections = Object.keys(AREA) as LibrarySection[];
  return { section: sections.find((s) => AREA[s] === area)! };
}

/**
 * Targeted jump while docked: the area to switch to, or null when the dock
 * cannot show the section (no such area, or switched off) - then the window
 * is shown for the moment.
 */
export function jumpArea(
  section: LibrarySection,
  enabled: readonly CompactSection[],
): CompactSection | null {
  const area = AREA[section];
  return area && enabled.includes(area) ? area : null;
}

/**
 * Docking the open window: the area to stay in the same section; null keeps
 * the last used one. `from` is the area the window was opened from, so that
 * live, which shares the gallery section, comes back as live.
 */
export function areaToDock(
  section: LibrarySection,
  enabled: readonly CompactSection[],
  from: CompactSection | null,
): CompactSection | null {
  const area =
    from && windowTargetFor(from).section === section
      ? from
      : (AREA[section] ?? "models"); // Discover has no area of its own
  return enabled.includes(area) ? area : null;
}
