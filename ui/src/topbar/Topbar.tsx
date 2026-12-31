import { createPortal } from "react-dom";
import { Button, HStack, IconButton, Tooltip } from "@chakra-ui/react";
import Draggable from "../components/Draggable";
import {
  IconBooks,
  IconDeviceFloppy,
  IconGripVertical,
  IconLayoutSidebarRight,
  IconPhoto,
  IconSettings,
  IconLock,
} from "@tabler/icons-react";
import {
  Suspense,
  lazy,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import EditFlowName from "../components/EditFlowName";
import { WorkspaceContext } from "../WorkspaceContext";
import { PanelPosition } from "../types/dbTypes";
import "./Topbar.css";
import { app } from "../utils/comfyapp";
import FileMenu from "./FileMenu";
import WorkflowDialogs from "./WorkflowDialogs";
import { BAR_BTN } from "./barButton";
import { userSettingsTable, workflowsTable } from "../db-tables/WorkspaceDB";
import { useT } from "../i18n/LanguageContext";
import { isLibrarySection } from "../library/libraryContext";
import {
  getLastLibrarySection,
  leaveLibrarySection,
  useLibraryDocked,
} from "../library/libraryState";
import {
  useLibraryDocking,
  useLibraryJump,
} from "../library/useLibraryJump";
const AppIsDirtyEventListener = lazy(() => import("./AppIsDirtyEventListener"));
const ModelManagerTopbar = lazy(
  () => import("../model-manager/topbar/ModelManagerTopbar"),
);
const SpotlightSearch = lazy(() => import("../components/SpotlightSearch"));

interface Props {
  curFlowName: string | null;
}
export function Topbar({ curFlowName }: Props) {
  const { t } = useT();
  const {
    isDirty,
    requestSave,
    openRoute,
    resetRoutes,
    curFlowID,
    route,
    routeStack,
  } = useContext(WorkspaceContext);
  const docked = useLibraryDocked();
  const jump = useLibraryJump();
  const { dock } = useLibraryDocking();
  // Embedded mode: live in ComfyUI's top menu next to other add-ons. First
  // choice is the public extension hook app.menu.settingsGroup (the way
  // Crystools and ComfyUI-Manager dock, kept stable across frontend
  // releases); second the action-bar row of older frontends; last the saved,
  // draggable floating bar.
  const [host, setHost] = useState<HTMLElement | null>(null);
  useEffect(() => {
    const makeHost = () => {
      const el = document.createElement("div");
      el.className = "workspaceManagerHost";
      el.style.display = "flex";
      el.style.alignItems = "center";
      return el;
    };
    const ensure = () => {
      setHost((cur) => {
        if (cur && cur.isConnected) return cur;
        const settingsGroup: HTMLElement | undefined =
          app?.menu?.settingsGroup?.element;
        if (settingsGroup?.isConnected && settingsGroup.parentElement) {
          const el = makeHost();
          settingsGroup.before(el);
          return el;
        }
        const row = document.querySelector(
          ".actionbar .p-panel-content > div",
        );
        if (!row) return cur ? null : cur;
        const el = makeHost();
        el.style.display = "contents";
        row.insertBefore(el, row.firstChild);
        return el;
      });
    };
    ensure();
    const id = window.setInterval(ensure, 500);
    return () => {
      window.clearInterval(id);
      setHost((cur) => {
        cur?.remove();
        return null;
      });
    };
  }, []);
  const openSection = [...routeStack].reverse().find(isLibrarySection);
  const libraryOpen = openSection != null;
  // Closed: opens docked at once, on the bar's last area.
  const dockLibrary = () => {
    dock(openSection ?? null);
    if (!libraryOpen) openRoute(getLastLibrarySection());
  };
  const [positionStyle, setPositionStyle] = useState<PanelPosition>();
  const updatePanelPosition: (
    position?: PanelPosition,
    needUpdateDB?: boolean,
  ) => void = useCallback(
    (position?: PanelPosition, needUpdateDB: boolean = false) => {
      const { top: curTop = 0, left: curLeft = 0 } = positionStyle || {};
      let { top = 0, left = 0 } = position ?? {};
      top += curTop;
      left += curLeft;
      const clientWidth = document.documentElement.clientWidth;
      const clientHeight = document.documentElement.clientHeight;
      const panelElement = document.getElementById("workspaceManagerPanel");
      const offsetWidth = panelElement?.offsetWidth || 392;

      if (top + 36 > clientHeight) top = clientHeight - 36;
      if (left + offsetWidth >= clientWidth) left = clientWidth - offsetWidth;

      setPositionStyle({ top: Math.max(0, top), left: Math.max(0, left) });

      needUpdateDB &&
        userSettingsTable?.upsert({
          topBarStyle: { top, left },
        });
    },
    [positionStyle],
  );
  useEffect(() => {
    userSettingsTable?.getSetting("topBarStyle").then((res) => {
      updatePanelPosition(res, false);
    });
  }, []);
  // A longer name must not push the floating bar off the screen.
  useEffect(() => {
    if (!positionStyle) return;
    const id = requestAnimationFrame(() => updatePanelPosition());
    return () => cancelAnimationFrame(id);
  }, [curFlowName]);
  if (!positionStyle) {
    return null;
  }
  const groups = (
    <>
        {/* Group 1: the current workflow */}
        <HStack gap={1} role="group" aria-label={t("library.workflowGroup")}>
          {/* always here, with or without a workflow, changed or not */}
          <Tooltip
            label={
              <>
                {t("topbar.saveWorkflowTooltip")}
                {curFlowID && !isDirty && ` (${t("topbar.noChanges")})`}
              </>
            }
          >
            <IconButton
              onClick={requestSave}
              icon={<IconDeviceFloppy size={18} />}
              {...BAR_BTN}
              bg={curFlowID && isDirty ? "rgba(199,122,18,0.4)" : undefined}
              aria-label={t("topbar.saveWorkflowTooltip")}
            />
          </Tooltip>
          <EditFlowName displayName={curFlowName ?? ""} />
          {workflowsTable?.curWorkflow?.saveLock && (
            <Tooltip label={t("topbar.workflowLockedTooltip")}>
              <IconLock size={18} color="var(--fg-color, #fff)" />
            </Tooltip>
          )}
          <AppIsDirtyEventListener />
          <FileMenu />
          {curFlowID && (
            <Tooltip label={t("library.galleryOfWorkflow")}>
              <Button
                onClick={() => leaveLibrarySection(() => jump("gallery"))}
                leftIcon={<IconPhoto size={18} />}
                {...BAR_BTN}
                aria-label={t("topbar.openGalleryAria")}
                px={3}
                fontWeight={500}
              >
                {t("library.nav.gallery")}
              </Button>
            </Tooltip>
          )}
        </HStack>
        <div
          aria-hidden
          style={{
            width: 1,
            alignSelf: "stretch",
            background: "rgba(128,128,128,0.35)",
          }}
        />
        {/* Group 2: the library */}
        <HStack gap={1} role="group" aria-label={t("library.title")}>
          <Tooltip label={t("library.openTooltip")}>
            <Button
              onClick={() =>
                libraryOpen
                  ? leaveLibrarySection(resetRoutes)
                  : openRoute(getLastLibrarySection())
              }
              leftIcon={<IconBooks size={18} />}
              {...BAR_BTN}
              px={3}
              fontWeight={600}
              bg={libraryOpen ? "var(--lib-amber, #c77a12)" : "rgba(128,128,128,0.18)"}
              color={libraryOpen ? "var(--lib-on-amber, #1d1a17)" : "var(--fg-color, #fff)"}
              _hover={{ bg: libraryOpen ? "#d98a1c" : "rgba(128,128,128,0.32)" }}
              aria-pressed={libraryOpen}
            >
              {t("library.openButton")}
            </Button>
          </Tooltip>
          <Suspense fallback={<div style={{ width: "28px" }} />}>
            <ModelManagerTopbar />
          </Suspense>
          {/* docked and open, this bar is hidden: undocking is in the dock */}
          <Tooltip label={t("library.dock")}>
            <IconButton
              onClick={() => leaveLibrarySection(dockLibrary)}
              icon={<IconLayoutSidebarRight size={18} />}
              {...BAR_BTN}
              aria-label={t("library.dock")}
            />
          </Tooltip>
          <Tooltip label={t("topbar.settingsTooltip")}>
            <IconButton
              onClick={() => leaveLibrarySection(() => jump("settings"))}
              icon={<IconSettings size={18} />}
              {...BAR_BTN}
              aria-label={t("topbar.settingsAria")}
            />
          </Tooltip>
          {!host && (
            <Tooltip label={t("topbar.dragToolbarTooltip")}>
              <IconGripVertical
                id="dragPanelIcon"
                className="dragPanelIcon"
                cursor="move"
                size={15}
                color="white"
              />
            </Tooltip>
          )}
        </HStack>
        {route === "spotlightSearch" && <SpotlightSearch />}
        <WorkflowDialogs />
    </>
  );
  if (host) {
    return createPortal(
      <HStack
        gap={3}
        alignItems="center"
        id="workspaceManagerPanel"
        // "workspace_manager" brings the scoped CSS reset along: this subtree
        // lives in ComfyUI's DOM, outside the app root that normally carries it.
        className="workspace_manager workspaceManagerPanel"
        // docked library is already open: the bar steps aside (kept mounted,
        // it hosts the dirty-state listener) and returns when it closes
        style={{ display: docked && libraryOpen ? "none" : undefined }}
      >
        {groups}
      </HStack>,
      host,
    );
  }
  return (
    <Draggable
      onDragEnd={(position: { x: number; y: number }) => {
        updatePanelPosition({ top: position.y, left: position.x }, true);
      }}
      dragIconId="dragPanelIcon"
    >
      <HStack
        style={{
          // 5px vertical padding lands the bar at 42px, ComfyUI's toolbar height.
          padding: "5px 8px",
          position: "fixed",
          // above the library's dimmed canvas, so the bar stays usable
          zIndex: 3,
          // Docked library is already open: the bar steps aside (kept mounted,
          // it hosts the dirty-state listener) and returns when the library closes.
          display: docked && libraryOpen ? "none" : undefined,
          ...positionStyle,
        }}
        // Warm-tinted ComfyUI menu colour: same family as the library.
        backgroundColor="color-mix(in srgb, var(--comfy-menu-bg, #262729) 92%, #b07a3a 8%)"
        borderRadius="2px"
        justifyContent={"space-between"}
        alignItems={"center"}
        gap={3}
        draggable={false}
        id="workspaceManagerPanel"
        className="workspaceManagerPanel"
      >
        {groups}
      </HStack>
    </Draggable>
  );
}
