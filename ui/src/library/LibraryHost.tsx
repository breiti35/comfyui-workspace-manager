import {
  Suspense,
  lazy,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  IconLayoutSidebarRight,
  IconLock,
  IconWindowMaximize,
  IconX,
} from "@tabler/icons-react";
import { WorkspaceContext } from "../WorkspaceContext";
import { useT } from "../i18n/LanguageContext";
import ErrorBoundary from "../components/ErrorBoundary";
import { mediaTable, workflowsTable } from "../db-tables/WorkspaceDB";
import { listPrompts } from "../prompt-library/promptsStore";
import { useDownloads } from "../model-manager/install-models/useDownloads";
import {
  LibraryContext,
  isLibrarySection,
  type LibrarySection,
} from "./libraryContext";
import {
  DOCK_LEFT_OFFSET,
  DOCK_MAX_WIDTH,
  DOCK_MIN_WIDTH,
  endTemporaryLibraryWindow,
  keepUndockedArea,
  leaveLibrarySection,
  rememberLibrarySection,
  showLibraryWindowTemporarily,
  temporaryWindowReturnsToDock,
  useLibraryDockSide,
  setLibraryDockWidth,
  useLibraryDocked,
  useLibraryDockWidth,
} from "./libraryState";
import LibrarySidebar from "./LibrarySidebar";
import { setLibraryIntent } from "./compact/libraryIntent";
import { useCompactSection } from "./compact/compactState";
import { windowTargetFor } from "./dockNavigation";
import { useLibraryDocking } from "./useLibraryJump";
import "./library.css";
// holds the shared toolbar, grid and scroll rules, so every section needs it
import "../model-manager/models.css";

const WorkflowsSection = lazy(() => import("./WorkflowsSection"));
const GalleryModal = lazy(() => import("../gallery/GalleryModal"));
const PromptLibraryModal = lazy(
  () => import("../prompt-library/PromptLibraryModal"),
);
const WorkspaceSettingsModal = lazy(
  () => import("../RecentFilesDrawer/WorkspaceSettingsModal"),
);
const ModelsPanel = lazy(() => import("../model-manager/ModelsPanel"));
const DownloadsSection = lazy(() => import("./sections/DownloadsSection"));
const CompactView = lazy(() => import("./compact/CompactView"));

// Elements that handle Esc themselves (menus, popovers, dialogs opened from a
// section). The library must not also back out when Esc was meant for them.
const OWN_ESC = '[role="dialog"],[role="alertdialog"],[role="menu"],[role="listbox"],.chakra-popover__popper';

interface Props {
  /** workflow DB loaded - the workflows section needs it */
  ready: boolean;
}

/**
 * One library, two presentations: a large window over a dimmed canvas, or a
 * docked panel on the right that leaves the canvas usable. Sections are the
 * sibling routes of routeStack.ts; switching sections replaces, Esc steps
 * back one level (section detail first, then the library), the X closes all.
 * Once opened the host stays mounted (hidden), so Models keep their state
 * until the page is reloaded.
 */
export default function LibraryHost({ ready }: Props) {
  const { t } = useT();
  const {
    route,
    routeStack,
    closeRoute,
    resetRoutes,
    curFlowID,
    openRoute,
    isDirty,
    requestSave,
  } = useContext(WorkspaceContext);
  const docked = useLibraryDocked();
  const compactSection = useCompactSection();
  const { dock, undock } = useLibraryDocking();
  const dockWidth = useLibraryDockWidth();
  const dockSide = useLibraryDockSide();
  const downloads = useDownloads();

  // Active section = topmost library route in the stack, so a dialog opened
  // from a section (version history, share ...) keeps the library visible.
  const active = useMemo(() => {
    for (let i = routeStack.length - 1; i >= 0; i--) {
      const r = routeStack[i];
      if (isLibrarySection(r)) return r;
    }
    return null;
  }, [routeStack]);
  const isOpen = active != null;

  const [everOpened, setEverOpened] = useState(false);
  const [modelsVisited, setModelsVisited] = useState(false);
  useEffect(() => {
    if (isOpen) setEverOpened(true);
    if (active === "modelList" || active === "installModels")
      setModelsVisited(true);
    if (active) rememberLibrarySection(active);
  }, [isOpen, active]);
  // Closed by whatever means: a temporary window must not leak into the next
  // opening.
  useEffect(() => {
    if (!isOpen) endTemporaryLibraryWindow();
  }, [isOpen]);
  useEffect(() => {
    if (!docked) keepUndockedArea(active);
  }, [docked, active]);

  const subLevels = useRef<Partial<Record<LibrarySection, () => void>>>({});
  const setSubLevel = useCallback(
    (s: LibrarySection, close: (() => void) | null) => {
      if (close) subLevels.current[s] = close;
      else delete subLevels.current[s];
    },
    [],
  );

  const dismiss = useCallback(() => {
    // Docked, the bar shows its own area, whatever the route says.
    const shown = docked ? windowTargetFor(compactSection).section : active;
    const sub = shown ? subLevels.current[shown] : undefined;
    if (sub) sub();
    else if (temporaryWindowReturnsToDock()) endTemporaryLibraryWindow();
    else closeRoute();
  }, [active, closeRoute, docked, compactSection]);

  // The X of a section. A temporary window leads back to the dock it came from.
  const closeAll = useCallback(() => {
    if (temporaryWindowReturnsToDock()) endTemporaryLibraryWindow();
    else resetRoutes();
  }, [resetRoutes]);

  const rootRef = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLElement | null>(null);

  // Esc: one level back. Only while a library section is the current route.
  useEffect(() => {
    if (!isOpen || !isLibrarySection(route)) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      const target = e.target as Element | null;
      // Docked, the canvas stays usable: Esc there is not ours.
      if (docked && !rootRef.current?.contains(target)) return;
      const own = target?.closest?.(OWN_ESC);
      if (own && own !== rootRef.current) return;
      e.preventDefault();
      dismiss();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [isOpen, route, dismiss, docked]);

  // Focus returns to whatever opened the library.
  useEffect(() => {
    if (isOpen) {
      opener.current = document.activeElement as HTMLElement | null;
      requestAnimationFrame(() => rootRef.current?.focus());
    } else if (opener.current) {
      opener.current.focus?.();
      opener.current = null;
    }
  }, [isOpen]);

  // Window and dock are different elements: keep the focus (and Esc) inside
  // when one replaces the other.
  const wasDocked = useRef(docked);
  useEffect(() => {
    if (wasDocked.current === docked) return;
    wasDocked.current = docked;
    if (isOpen) requestAnimationFrame(() => rootRef.current?.focus());
  }, [docked, isOpen]);

  // Docked panel starts where ComfyUI's own content area starts (below its
  // tab bar), not at a fixed pixel row.
  const [dockTop, setDockTop] = useState(52);
  useEffect(() => {
    if (!isOpen || !docked) return;
    const measure = () => {
      const rail = document.querySelector(".side-tool-bar-container");
      if (rail) setDockTop(Math.round(rail.getBoundingClientRect().top));
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [isOpen, docked]);

  const [counts, setCounts] = useState<Partial<Record<LibrarySection, number>>>({});
  useEffect(() => {
    if (!isOpen || !ready) return;
    let cancelled = false;
    (async () => {
      const [flows, media, prompts] = await Promise.all([
        workflowsTable?.listAll().catch(() => []) ?? [],
        mediaTable?.listAll().catch(() => []) ?? [],
        listPrompts().catch(() => []),
      ]);
      if (!cancelled)
        setCounts({
          recentFlows: flows.length,
          gallery: media.length,
          promptLibrary: prompts.length,
        });
    })();
    return () => {
      cancelled = true;
    };
  }, [isOpen, ready, active, curFlowID]);

  const dlCount = downloads.active.length + downloads.pending.length;
  const allCounts = { ...counts, downloads: dlCount || undefined };

  const startResize = (e: React.PointerEvent) => {
    e.preventDefault();
    const move = (ev: PointerEvent) =>
      setLibraryDockWidth(
        dockSide === "left"
          ? ev.clientX - DOCK_LEFT_OFFSET
          : window.innerWidth - ev.clientX,
      );
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  const openFromCompact = useCallback(
    (target: LibrarySection, key?: string) => {
      if (
        key &&
        (target === "modelList" ||
          target === "promptLibrary" ||
          target === "gallery")
      )
        setLibraryIntent({ section: target, key });
      showLibraryWindowTemporarily(true);
      openRoute(target);
    },
    [openRoute],
  );

  const ctx = useMemo(
    () => ({ docked, closeAll, setSubLevel }),
    [docked, closeAll, setSubLevel],
  );

  if (!everOpened) return null;

  const section = active ?? "modelList";
  const windowBody = (
    <>
      <LibrarySidebar active={section} narrow={docked} counts={allCounts} />
      <div className="lib-main">
        <ErrorBoundary label={t("library.errorBoundary")}>
          <Suspense fallback={null}>
            {modelsVisited && (
              <div
                className="lib-section"
                style={{
                  display:
                    section === "modelList" || section === "installModels"
                      ? undefined
                      : "none",
                }}
              >
                <ModelsPanel
                  route={section === "installModels" ? "installModels" : "modelList"}
                />
              </div>
            )}
            {isOpen && ready && section === "recentFlows" && (
              <WorkflowsSection />
            )}
            {isOpen && section === "gallery" && (
              <GalleryModal onclose={closeRoute} />
            )}
            {isOpen && section === "promptLibrary" && (
              <PromptLibraryModal onClose={closeRoute} />
            )}
            {isOpen && section === "settings" && (
              <WorkspaceSettingsModal onClose={closeRoute} />
            )}
            {isOpen && section === "downloads" && <DownloadsSection />}
          </Suspense>
        </ErrorBoundary>
      </div>
    </>
  );

  // Compact bar: "open in library" shows the window for the moment, on the
  // section and (where the section supports it) on the entry's detail page.
  const body = docked ? (
    <Suspense fallback={null}>
      <CompactView
        onOpenInLibrary={openFromCompact}
        errorLabel={t("library.errorBoundary")}
        workflowsReady={ready}
        onClose={closeRoute}
      />
    </Suspense>
  ) : (
    windowBody
  );

  const dockToggle = (
    <button
      type="button"
      className="lib-dock-toggle"
      onClick={() =>
        docked ? undock() : leaveLibrarySection(() => dock(active))
      }
      title={docked ? t("library.undock") : t("library.dock")}
      aria-label={docked ? t("library.undock") : t("library.dock")}
    >
      {docked ? <IconWindowMaximize size={16} /> : <IconLayoutSidebarRight size={16} />}
    </button>
  );

  // The topbar steps aside while docked, so name and save live here too.
  const flow = curFlowID ? workflowsTable?.curWorkflow : undefined;
  const locked = !!flow?.saveLock;
  const flowRow = (
    <div className="lib-dock-flow" role="group" aria-label={t("library.workflowGroup")}>
      <span className="name" title={flow?.name}>
        {flow?.name ?? t("library.noWorkflow")}
      </span>
      {flow && isDirty && !locked && (
        <span className="mark" role="img" title={t("library.unsaved")} aria-label={t("library.unsaved")}>
          *
        </span>
      )}
      {locked && (
        <span className="lock" role="img" title={t("topbar.workflowLockedTooltip")} aria-label={t("topbar.workflowLockedTooltip")}>
          <IconLock size={16} />
        </span>
      )}
      <button
        type="button"
        className="lib-btn"
        title={t("topbar.saveWorkflowTooltip")}
        onClick={requestSave}
      >
        {t("file.save")}
      </button>
    </div>
  );

  return (
    <LibraryContext.Provider value={ctx}>
      <div
        className="lib-root"
        style={{ display: isOpen ? undefined : "none" }}
        data-docked={docked ? "1" : "0"}
      >
        {docked ? (
          <div
            ref={rootRef}
            tabIndex={-1}
            className={"lib-docked " + dockSide}
            style={{ width: dockWidth, top: dockTop, outline: "none" }}
            role="complementary"
            aria-label={t("library.title")}
          >
            <div
              className="lib-resize"
              onPointerDown={startResize}
              role="separator"
              aria-orientation="vertical"
              aria-valuemin={DOCK_MIN_WIDTH}
              aria-valuemax={DOCK_MAX_WIDTH}
              aria-valuenow={dockWidth}
            />
            {flowRow}
            <div className="lib-dock-body">
              {/* Docked: the topbar may be moved away or covered, so the way
                  back to the window (and out) lives in the dock itself. */}
              <div className="lib-dock-top">
                {dockToggle}
                <button
                  type="button"
                  className="lib-dock-toggle"
                  onClick={resetRoutes}
                  title={t("library.close")}
                  aria-label={t("library.close")}
                >
                  <IconX size={16} />
                </button>
              </div>
              {body}
            </div>
          </div>
        ) : (
          <>
            <div className="lib-shade" onClick={dismiss} />
            <div
              ref={rootRef}
              tabIndex={-1}
              className="lib-window"
              style={{ outline: "none" }}
              role="dialog"
              aria-modal="true"
              aria-label={t("library.title")}
            >
              {body}
              {dockToggle}
            </div>
          </>
        )}
      </div>
    </LibraryContext.Provider>
  );
}
