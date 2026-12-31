import { useCallback, useEffect, useRef, useState } from "react";
import { Box, Portal, useToast } from "@chakra-ui/react";
import {
  loadDBs,
  workflowsTable,
  userSettingsTable,
  changelogsTable,
  mediaTable,
} from "./db-tables/WorkspaceDB";
import { defaultGraph } from "./defaultGraph";
import { WorkspaceContext } from "./WorkspaceContext";
import {
  getFileUrl,
  getWorkflowIdInUrlHash,
  generateUrlHashWithFlowId,
  openWorkflowInNewTab,
} from "./utils";
import { Topbar } from "./topbar/Topbar";
import { Workflow } from "./types/dbTypes";
import { useDialog } from "./components/AlertDialogProvider";
import LibraryHost from "./library/LibraryHost";
import { IconExternalLink } from "@tabler/icons-react";
import {
  COMFYSPACE_TRACKING_FIELD_NAME,
  DRAWER_Z_INDEX,
  UPGRADE_TO_2WAY_SYNC_KEY,
} from "./const";
import { WorkspaceRoute } from "./types/types";
import {
  currentRoute,
  initialRouteStack,
  pushRoute,
  popRoute,
  resetRouteStack,
} from "./routeStack";
import { indexdb } from "./db-tables/indexdb";
import EnableTwowaySyncConfirm from "./settings/EnableTwowaySyncConfirm";
import { api, app } from "./utils/comfyapp";
import {
  cachePrompt,
  findPromptInQueue,
  getCachedPrompt,
} from "./gallery/promptCapture";
import { loadCivitApiKey } from "./utils/civitUtils";
import { fetchApi } from "./Api";
import { serverInfo } from "./utils/OsPathUtils";
import {
  notifyMediaSaved,
  startPreviewImageCapture,
} from "./gallery/previewImageStore";
import { startDownloadTracking } from "./model-manager/install-models/downloadStore";
import { useT } from "./i18n/LanguageContext";
import type { TransKey } from "./i18n/translations";
import {
  forgetClean,
  hasUnsavedChanges,
  markClean,
} from "./utils/unsavedChanges";
import { browserLang, setCurrentLang, tr } from "./i18n/currentLang";
import { mayContainWorkflow } from "./gallery/embeddedWorkflow";
import { nanoid } from "nanoid";

export default function App() {
  const [curFlowName, setCurFlowName] = useState<string | null>(null);
  const [routeStack, setRouteStack] = useState<WorkspaceRoute[]>(
    initialRouteStack,
  );
  const route = currentRoute(routeStack);
  const openRoute = useCallback((r: WorkspaceRoute) => {
    setRouteStack((s) => pushRoute(s, r));
  }, []);
  const closeRoute = useCallback(() => {
    setRouteStack((s) => popRoute(s));
  }, []);
  const resetRoutes = useCallback(() => {
    setRouteStack((s) => resetRouteStack(s));
  }, []);
  // Deprecated: narrow compatibility shim for call sites that were missed
  // during the routeStack migration, or added later without noticing it.
  // Prefer openRoute/closeRoute/resetRoutes directly.
  const setRoute = useCallback(
    (r: WorkspaceRoute) => (r === "root" ? closeRoute() : openRoute(r)),
    [closeRoute, openRoute],
  );
  const [loadingDB, setLoadingDB] = useState(true);
  const [flowID, setFlowID] = useState<string | null>(null);
  const curFlowID = useRef<string | null>(null);
  const [isDirty, setIsDirty] = useState(false);
  const workspaceContainerRef = useRef(null);
  const { showDialog } = useDialog();
  const [loadChild, setLoadChild] = useState(false);
  const developmentEnvLoadFirst = useRef(false);
  const toast = useToast();
  const { t } = useT();
  // Raised when a workflow was added, renamed or locked: an open list reloads
  // and the bar redraws (the lock lives in workflowsTable.curWorkflow).
  const [workflowsStamp, setWorkflowsStamp] = useState(0);
  const workflowsChanged = () => setWorkflowsStamp((n) => n + 1);
  const unsavedNow = () =>
    hasUnsavedChanges(workflowsTable?.curWorkflow, app.graph.serialize());
  /** Resolves to true when the workflow was written, throws when that failed. */
  const saveCurWorkflow = async (force = false): Promise<boolean> => {
    const curWorkflow = workflowsTable?.curWorkflow;
    if (curWorkflow) {
      if (!force && workflowsTable?.curWorkflow?.saveLock) {
        toast({
          title: t("app.locked.cannotSave"),
          status: "warning",
          duration: 4000,
        });
        return false;
      }
      const graph = app.graph.serialize();
      const graphJson = JSON.stringify(graph);
      await Promise.all([
        workflowsTable?.updateFlow(curWorkflow.id, {
          json: graphJson,
        }),
        changelogsTable?.create({
          workflowID: curWorkflow.id,
          json: graphJson,
          isAutoSave: false,
        }),
      ]);
      markClean(curWorkflow.id, JSON.parse(graphJson));
      setIsDirty(false);
      return true;
    }
    return false;
  };

  /** What the save button, menu entry and shortcut do. */
  const requestSave = async () => {
    if (!workflowsTable?.curWorkflow) {
      openRoute("saveAsModal"); // first save: ask for a name
      return;
    }
    // A failed save already told the user why.
    if (await saveCurWorkflow().catch(() => false)) savedToast();
  };
  const savedToast = () => {
    toast.close("workspace-saved");
    toast({
      id: "workspace-saved",
      title: t("app.saved"),
      status: "success",
      duration: 1500,
    });
  };

  /**
   * Stores the canvas as a new workflow and continues in it. Returns the text
   * to show in the name dialog when that is not possible.
   */
  const saveAsNewWorkflow = async (
    input: string,
  ): Promise<TransKey | null> => {
    const name = input.trim().replace(/[\\/]/g, "_");
    const parentFolderID =
      workflowsTable?.curWorkflow?.parentFolderID ?? undefined;
    const free = await workflowsTable?.generateUniqueName(name, parentFolderID);
    if (free !== name) return "app.name.taken";
    const id = nanoid();
    const graph = JSON.parse(JSON.stringify(app.graph.serialize()));
    // Lock and cover of the old workflow stay with the old workflow.
    graph.extra = {
      ...graph.extra,
      [COMFYSPACE_TRACKING_FIELD_NAME]: { id },
    };
    const flow = await workflowsTable?.createFlow({
      id,
      json: JSON.stringify(graph),
      name,
      parentFolderID,
    });
    if (!flow) return "app.name.saveFailed";
    // Load it instead of changing the id on the live graph: ComfyUI's undo
    // history would bring the old id back, and saving would then overwrite the
    // old workflow.
    await loadWorkflowIDImpl(id, true);
    workflowsChanged();
    savedToast();
    return null;
  };

  const renameWorkflow = async (
    workflow: Pick<Workflow, "id" | "name" | "parentFolderID">,
    input: string,
  ): Promise<TransKey | null> => {
    const name = input.trim().replace(/[\\/]/g, "_");
    if (name === workflow.name) return null;
    const free = await workflowsTable?.generateUniqueName(
      name,
      workflow.parentFolderID ?? "",
    );
    if (free !== name) return "app.name.taken";
    if (!(await workflowsTable?.updateName(workflow.id, { name }))) {
      return "app.name.renameFailed";
    }
    if (curFlowID.current === workflow.id) {
      setCurFlowName(name);
      document.title = getWorkflowIdInUrlHash()
        ? name + " - ComfyUI"
        : "ComfyUI - " + name;
    }
    workflowsChanged();
    return null;
  };

  /** Returns whether the lock was changed. */
  const setWorkflowLock = async (id: string, locked: boolean) => {
    const isCurrent = workflowsTable?.curWorkflow?.id === id;
    if (locked && isCurrent && unsavedNow()) {
      // A locked workflow can't be saved, the changes would have no way out.
      toast({
        title: t("app.locked.saveFirst"),
        status: "warning",
        duration: 5000,
      });
      return false;
    }
    await workflowsTable?.updateMetaInfo(id, { saveLock: locked });
    if (isCurrent) setIsDirty(unsavedNow());
    workflowsChanged();
    toast({
      title: locked ? t("drawer.lockedSuccess") : t("drawer.unlockedSuccess"),
      status: "success",
      duration: 2000,
    });
    return true;
  };

  /** Puts an earlier state of the current workflow on the canvas. */
  const loadEarlierState = async (json: string) => {
    const cur = workflowsTable?.curWorkflow;
    if (!cur || !(await leaveCurrent())) return;
    const graph = JSON.parse(json);
    graph.extra = {
      ...graph.extra,
      [COMFYSPACE_TRACKING_FIELD_NAME]: {
        ...graph.extra?.[COMFYSPACE_TRACKING_FIELD_NAME],
        id: cur.id,
      },
    };
    loadSeq.current++; // not a clean state, see watchLoad()
    await app.loadGraphData(graph);
    const unsaved = unsavedNow();
    setIsDirty(unsaved);
    resetRoutes();
    (unsaved || cur.saveLock) &&
      toast({
        title: t("history.loaded"),
        status: "info",
        duration: 5000,
        isClosable: true,
      });
  };

  const discardUnsavedChanges = async () => {
    showDialog(t("app.discardConfirm.text"), [
      { label: t("app.leave.cancel"), onClick: () => {} },
      {
        label: t("app.discardConfirm.confirm"),
        colorScheme: "red",
        onClick: async () => {
          const curID = workflowsTable?.curWorkflow?.id;
          if (curID == null) return;
          const lastSavedJson = (await workflowsTable?.get(curID))?.json;
          if (lastSavedJson) {
            workflowsTable?.updateCurWorkflow({
              ...workflowsTable.curWorkflow!,
              json: lastSavedJson,
            });
            const settle = watchLoad(curID);
            await app.loadGraphData(JSON.parse(lastSavedJson));
            settle();
          } else {
            toast({
              title: t("app.discardConfirm.noSavedVersion"),
              status: "error",
              duration: 3000,
            });
          }
        },
      },
    ]);
  };

  const setCurFlowIDAndName = (workflow: Workflow | null) => {
    // curID null is when you deleted current workflow
    const id = workflow?.id ?? null;
    workflowsTable?.updateCurWorkflow(workflow);
    curFlowID.current = id;
    setFlowID(id);
    setCurFlowName(workflow?.name ?? "");
    if (id == null) {
      document.title = "ComfyUI";
      window.location.hash = "";
      localStorage.removeItem("curFlowID");
      return;
    }
    if (getWorkflowIdInUrlHash()) {
      const newUrlHash = generateUrlHashWithFlowId(id);
      window.location.hash = newUrlHash;
      document.title = workflow!.name + " - ComfyUI";
    } else {
      localStorage.setItem("curFlowID", id);
      document.title = "ComfyUI - " + workflow!.name;
    }
    if (workflow) {
      workflowsTable?.updateLastOpenedTime(workflow.id);
    }
  };

  const graphAppSetup = async () => {
    localStorage.removeItem("workspace");
    localStorage.removeItem("comfyspace");
    try {
      await loadDBs();
      // Hydrate the Civitai API key from server-side settings (and migrate any
      // legacy localStorage key) now that userSettings is loaded.
      await loadCivitApiKey();
      const lang = await userSettingsTable?.getSetting("language");
      setCurrentLang(lang === "de" || lang === "en" ? lang : browserLang());
      // LanguageProvider mounted before the settings existed - without this
      // the UI fell back to English after every reload.
      window.dispatchEvent(new Event("language"));
    } catch (error) {
      console.error("🦄Workspace Manager - Error loading db", error);
    }
    setLoadingDB(false);

    const urlWorkflowID = getWorkflowIdInUrlHash();
    if (urlWorkflowID != null) {
      loadWorkflowIDImpl(urlWorkflowID);
    }
    fetchApi("/workspace/deduplicate_workflow_ids");
    fetchApi("/workspace/get_os")
      .then((resp) => resp.json())
      .then((data) => {
        if (data.os) {
          serverInfo.os = data.os;
        }
      });
    const twoway = await userSettingsTable?.getSetting("twoWaySync");

    if (!twoway) {
      const workflowsCount = await indexdb.workflows.count();
      if (workflowsCount == 0) {
        // empty workflows, enable 2way sync
        await userSettingsTable?.upsert({ twoWaySync: true });
        await indexdb.cache.put({
          id: UPGRADE_TO_2WAY_SYNC_KEY,
          value: "true",
        });
        return;
      }
      const myWorkflowsDir =
        await userSettingsTable?.getSetting("myWorkflowsDir");
      showDialog(
        <EnableTwowaySyncConfirm
          myWorkflowsDir={myWorkflowsDir ?? "undefined"}
        />,
        [
          {
            label: tr("sync.confirmButton"),
            onClick: async () => {
              await userSettingsTable?.upsert({ twoWaySync: true });
              if (await userSettingsTable?.getSetting("twoWaySync")) {
                indexdb.cache.put({
                  id: UPGRADE_TO_2WAY_SYNC_KEY,
                  value: "true",
                });
                location.reload();
              }
            },
            colorScheme: "red",
          },
        ],
        {
          closeOnOverlayClick: false,
        },
      );
    }
  };

  /**
   * Call right before a graph is loaded, and the returned function right after.
   * That state then counts as unchanged. ComfyUI finishes some details (node
   * sizes ...) only when drawing, so it is taken once more a moment later -
   * unless the user has done something or another graph came in between.
   */
  const loadSeq = useRef(0);
  const watchLoad = (id: string) => {
    const seq = ++loadSeq.current;
    let touched = false;
    const touch = () => (touched = true);
    const events = ["pointerdown", "keydown", "drop"];
    events.forEach((e) => window.addEventListener(e, touch, true));
    forgetClean();
    const take = () => {
      if (seq !== loadSeq.current || workflowsTable?.curWorkflow?.id !== id) {
        return;
      }
      if (!touched) markClean(id, app.graph.serialize());
      setIsDirty(unsavedNow());
    };
    return () => {
      take();
      window.setTimeout(() => {
        events.forEach((e) => window.removeEventListener(e, touch, true));
        take();
      }, 1200);
    };
  };

  const loadWorkflowIDImpl = async (id: string, keepLibrary = false) => {
    if (app.graph == null) {
      return;
    }
    const flow = await workflowsTable?.get(id);
    // If the currently loaded flow does not exist, you need to clear the URL hash and localStorage to avoid popping up another prompt that the flow does not exist when refreshing the page.
    if (flow == null) {
      alert(tr("app.notFound"));
      setCurFlowIDAndName(null);
      return;
    }
    app.ui.dialog.close();
    setCurFlowIDAndName(flow);
    const settle = watchLoad(id);
    const graphLoaded: unknown = app.loadGraphData(JSON.parse(flow.json));
    // A workflow just landed on the canvas - the surface should be free,
    // not one level back into whatever was open before.
    if (!keepLibrary) resetRoutes();
    await graphLoaded;
    settle();
  };

  const loadWorkflowID = async (id: string | null) => {
    // No current workflow, id is null when you deleted current workflow
    if (id === null) {
      setCurFlowIDAndName(null);
      app.graph.clear();
      return;
    }
    if (!(await leaveCurrent(id))) return;
    await loadWorkflowIDImpl(id);
  };

  /**
   * Call before anything replaces the canvas. Compares the graph itself:
   * isDirty follows a moment later and misses some edits. Resolves to false
   * when the user wants to stay (or saving failed).
   */
  const leaveCurrent = (idForNewTab?: string): Promise<boolean> => {
    if (
      userSettingsTable?.settings?.disableUnsavedWarning ||
      !unsavedNow()
    ) {
      return Promise.resolve(true);
    }
    return new Promise((resolve) => {
      showDialog(
        t("app.leave.text").replace(
          "{name}",
          () => workflowsTable?.curWorkflow?.name ?? "",
        ),
        [
          { label: t("app.leave.cancel"), onClick: () => resolve(false) },
          idForNewTab
            ? {
                label: t("drawer.openInNewTab"),
                icon: <IconExternalLink />,
                onClick: () => {
                  openWorkflowInNewTab(idForNewTab);
                  resolve(false);
                },
              }
            : null,
          {
            label: t("app.leave.discard"),
            colorScheme: "red",
            onClick: () => resolve(true),
          },
          {
            label: t("app.leave.save"),
            colorScheme: "blue",
            onClick: () => {
              saveCurWorkflow().then(resolve, () => resolve(false));
            },
          },
        ],
        { onDismiss: () => resolve(false) },
      );
    });
  };

  const loadNewWorkflow = async (
    input?: { json?: string; name?: string; parentFolderID?: string },
    // Runs once the workflow is on the canvas.
    onLoaded?: () => Promise<void>,
  ) => {
    // Ask first: cancelling must not leave an empty workflow behind.
    if (!(await leaveCurrent())) return;
    const flow = await workflowsTable?.createFlow({
      json: input?.json ?? JSON.stringify(defaultGraph),
      name: input?.name ?? t("topbar.newWorkflow.defaultName"),
      parentFolderID: input?.parentFolderID,
    });
    if (!flow) return;
    await loadWorkflowIDImpl(flow.id);
    await onLoaded?.();
  };

  const loadFilePath = async (
    relativePath: string,
    overwriteCurrent: boolean = false,
  ) => {
    const fileName = relativePath.split("/").pop() ?? relativePath;
    // A locked workflow cannot be saved first, what is on it would be lost.
    if (overwriteCurrent && workflowsTable?.curWorkflow?.saveLock) {
      toast({
        title: t("app.locked.cannotReplace"),
        status: "warning",
        duration: 6000,
        isClosable: true,
      });
      return;
    }
    // Fetch first: a deleted/moved file must not leave an empty new workflow.
    let res: Response;
    try {
      res = await fetch(getFileUrl(relativePath));
    } catch {
      res = new Response(null, { status: 0 });
    }
    if (!res.ok) {
      toast({
        title: t("app.openFailed").replace("{name}", () => fileName),
        status: "error",
        duration: 4000,
      });
      return;
    }
    const blob = await res.blob();
    // handleFile only complains about a file without workflow: the new workflow
    // would stay behind as the default graph.
    if (!mayContainWorkflow(new Uint8Array(await blob.arrayBuffer()))) {
      toast({
        title: t("app.openNoWorkflow").replace("{name}", () => fileName),
        status: "warning",
        duration: 5000,
      });
      return;
    }
    const fileObj = new File([blob], fileName, {
      type: res.headers.get("Content-Type") || "",
    });
    // Only after the target workflow is on the canvas: run in parallel, the
    // default graph could overwrite the file's graph, and with unsaved changes
    // the file's graph ended up in the OLD workflow.
    const openFile = async () => {
      const target = workflowsTable?.curWorkflow;
      loadSeq.current++; // see watchLoad()
      await app.handleFile(fileObj);
      if (target) {
        // The file carries the id of the workflow it was made with (or none).
        // Load the graph once more with the right id instead of changing the
        // live one: ComfyUI's undo history and its draft for the next page
        // load would keep the other id, and saving would hit that workflow.
        const graph = JSON.parse(JSON.stringify(app.graph.serialize()));
        graph.extra = {
          ...graph.extra,
          [COMFYSPACE_TRACKING_FIELD_NAME]: { id: target.id },
        };
        setCurFlowIDAndName(target);
        const settle = watchLoad(target.id);
        await app.loadGraphData(graph);
        if (overwriteCurrent) {
          loadSeq.current++; // stays unsaved until the user saves it
          setIsDirty(true);
        } else await saveCurWorkflow(true);
        settle();
      }
      resetRoutes();
    };
    if (!overwriteCurrent) {
      await loadNewWorkflow(
        { name: fileName.replace(/\.(json|png|webp|jpe?g|mp4|webm)$/i, "") },
        openFile,
      );
    } else {
      try {
        await saveCurWorkflow();
      } catch (e) {
        console.error("Error saving before replacing the workflow", e);
        toast({
          title: t("app.replaceSaveFailed"),
          status: "error",
          duration: 5000,
        });
        return;
      }
      await openFile();
    }
  };

  const onDuplicateWorkflow = async (
    workflowID: string,
    newFlowName?: string,
  ) => {
    const workflow = await workflowsTable?.get(workflowID);
    if (workflow == null || !(await leaveCurrent())) {
      return;
    }
    const flow = await workflowsTable?.createFlow({
      json: workflow.json,
      name: newFlowName || workflow.name,
      parentFolderID: workflow.parentFolderID,
    });
    if (!flow) return;
    await loadWorkflowIDImpl(flow.id);
  };

  /** API-format prompt (JSON string) of a run; never throws. */
  const resolvePromptJSON = async (
    promptId?: string,
  ): Promise<string | undefined> => {
    try {
      if (promptId) {
        const hit = getCachedPrompt(promptId);
        if (hit) return hit;
        const res = await api.fetchApi("/queue");
        const p = findPromptInQueue(await res.json(), promptId);
        if (p) {
          const json = JSON.stringify(p);
          cachePrompt(promptId, json);
          return json;
        }
      }
    } catch (e) {
      console.warn("Could not fetch prompt from queue:", e);
    }
    try {
      const out = (await app?.graphToPrompt(app.graph))?.output;
      if (out) {
        const json = JSON.stringify(out);
        if (promptId) cachePrompt(promptId, json);
        return json;
      }
    } catch (e) {
      console.warn("Could not build prompt from graph:", e);
    }
    return undefined;
  };

  const onExecutedCreateMedia = useCallback(async (image: any, promptId?: string) => {
    // Take the workflow id before awaiting: switching workflows while the
    // prompt is fetched must not file the image under the new one.
    const workflowID = curFlowID.current;
    if (workflowID == null) return;
    const workflowJSON = await resolvePromptJSON(promptId);
    let path = image.filename;
    if (image.subfolder != null && image.subfolder !== "") {
      path = image.subfolder + "/" + path;
    }
    mediaTable
      ?.create({
        workflowID,
        localPath: path,
        workflowJSON,
      })
      .then((media) => {
        // Only now is the record in indexdb - tell the gallery to refresh.
        if (media) notifyMediaSaved();
      })
      .catch((e) => console.error("Error creating media record:", e));
  }, []);

  useEffect(() => {
    /**
     * because we have turned on strict mode, useEffect will be executed twice in strict mode in the development environment.
     * and graphAppSetup contains DB related operations, repeated execution will bring some bad results.
     * so in development environment mode, the first execution is skipped.
     */
    if (
      // @ts-ignore
      process.env.NODE_ENV === "development" &&
      !developmentEnvLoadFirst.current
    ) {
      developmentEnvLoadFirst.current = true;
      return;
    }
    graphAppSetup();
    setLoadChild(true);

    // Capture "Preview Image" node outputs at app level so they're kept even
    // while the gallery modal is closed (the gallery only reads the store).
    startPreviewImageCapture();

    // Same reasoning for model downloads: tracking has to outlive the install
    // panel, otherwise closing it loses the progress (and the cancel button)
    // while the backend keeps downloading.
    startDownloadTracking();

    const handleExecuted = (e: any) => {
      e.detail?.output?.images?.forEach(
        (im: { filename: string; subfolder: string; type: string }) => {
          if (im.type === "output") {
            onExecutedCreateMedia(im, e.detail?.prompt_id);
          }
        },
      );
      e.detail?.output?.gifs?.forEach(
        (im: { filename: string; subfolder: string; type: string }) => {
          if (im.type === "output") {
            onExecutedCreateMedia(im, e.detail?.prompt_id);
          }
        },
      );
    };
    api.addEventListener("executed", handleExecuted);

    return () => {
      // Registered on ComfyUI's api (not window), so it must be removed there.
      api.removeEventListener("executed", handleExecuted);
    };
  }, []);

  if (loadingDB) {
    return null;
  }

  return (
    <WorkspaceContext.Provider
      value={{
        curFlowID: flowID,
        onDuplicateWorkflow: onDuplicateWorkflow,
        loadWorkflowID: loadWorkflowID,
        discardUnsavedChanges: discardUnsavedChanges,
        saveCurWorkflow: saveCurWorkflow,
        requestSave: requestSave,
        workflowsStamp: workflowsStamp,
        saveAsNewWorkflow: saveAsNewWorkflow,
        renameWorkflow: renameWorkflow,
        setWorkflowLock: setWorkflowLock,
        loadEarlierState: loadEarlierState,
        isDirty: isDirty,
        setIsDirty: setIsDirty,
        loadNewWorkflow: loadNewWorkflow,
        loadFilePath: loadFilePath,
        setRoute: setRoute,
        route: route,
        routeStack: routeStack,
        openRoute: openRoute,
        closeRoute: closeRoute,
        resetRoutes: resetRoutes,
        setCurFlowIDAndName: setCurFlowIDAndName,
      }}
    >
      <div ref={workspaceContainerRef} className="workspace_manager">
        <Portal containerRef={workspaceContainerRef}>
          <Box
            style={{
              position: "absolute",
              top: 0,
              right: 0,
              left: 0,
            }}
            zIndex={DRAWER_Z_INDEX}
            draggable={false}
          >
            {/* before the Topbar in DOM order, so the bar paints above the library */}
            <LibraryHost
              ready={loadChild}
            />
            <Topbar curFlowName={curFlowName} />
          </Box>
        </Portal>
      </div>
    </WorkspaceContext.Provider>
  );
}
