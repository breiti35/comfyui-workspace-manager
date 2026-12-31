// The ways into the library that care whether it is docked.
import { useCallback, useContext } from "react";
import { WorkspaceContext } from "../WorkspaceContext";
import { isLibrarySection, type LibrarySection } from "./libraryContext";
import {
  getCompactSection,
  setCompactSection,
} from "./compact/compactState";
import { useDockSections } from "./compact/dockSections";
import { setLibraryIntent } from "./compact/libraryIntent";
import { areaToDock, jumpArea, windowTargetFor } from "./dockNavigation";
import {
  getUndockedArea,
  isLibraryDocked,
  setLibraryDocked,
  showLibraryWindowTemporarily,
} from "./libraryState";

/**
 * A targeted jump ("Gallery", the gear): docked, the bar switches to that
 * area too. The general "Library" button does not use this, it keeps the
 * bar's last area.
 */
export function useLibraryJump() {
  const { openRoute, routeStack } = useContext(WorkspaceContext);
  const enabled = useDockSections();
  return useCallback(
    (section: LibrarySection) => {
      if (isLibraryDocked()) {
        const area = jumpArea(section, enabled);
        if (area) setCompactSection(area);
        else showLibraryWindowTemporarily(routeStack.some(isLibrarySection));
      }
      openRoute(section);
    },
    [openRoute, routeStack, enabled],
  );
}

/** Dock and undock so that one stays in the same section. */
export function useLibraryDocking() {
  const { openRoute } = useContext(WorkspaceContext);
  const enabled = useDockSections();
  /** `section`: what the open window shows, null when the library is closed. */
  const dock = useCallback(
    (section: LibrarySection | null) => {
      const area =
        section && areaToDock(section, enabled, getUndockedArea());
      if (area) setCompactSection(area);
      setLibraryDocked(true);
    },
    [enabled],
  );
  const undock = useCallback(() => {
    const area = getCompactSection();
    const { section, key } = windowTargetFor(area);
    if (key) setLibraryIntent({ section: "gallery", key });
    setLibraryDocked(false, area);
    openRoute(section);
  }, [openRoute]);
  return { dock, undock };
}
