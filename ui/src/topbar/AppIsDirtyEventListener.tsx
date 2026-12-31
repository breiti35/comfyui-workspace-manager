import { useContext, useEffect, useRef } from "react";
import { WorkspaceContext } from "../WorkspaceContext";
import { workflowsTable } from "../db-tables/WorkspaceDB";
import { matchShortcut } from "../utils";
import { EShortcutKeys } from "../types/dbTypes";
import useDebounceFn from "../customHooks/useDebounceFn";
import {
  COMFYSPACE_TRACKING_FIELD_NAME,
  SHORTCUT_TRIGGER_EVENT,
} from "../const";
import { app } from "../utils/comfyapp";
import { hasUnsavedChanges } from "../utils/unsavedChanges";

const EDIT_EVENTS = ["pointerup", "keyup", "drop"] as const;

const isTextField = (el: EventTarget | undefined) =>
  el instanceof HTMLElement &&
  (el.matches("input, textarea, select") || el.isContentEditable);

export default function AppIsDirtyEventListener() {
  const {
    setIsDirty,
    openRoute,
    requestSave,
    setCurFlowIDAndName,
  } = useContext(WorkspaceContext);
  // The listeners below are registered once; always call the current one.
  const requestSaveRef = useRef(requestSave);
  requestSaveRef.current = requestSave;

  useEffect(() => {
    const keydownListener = (event: KeyboardEvent) => {
      if (document.visibilityState === "hidden") return;
      // "Shift+S" while typing is a capital S, not a shortcut.
      const typing =
        isTextField(event.composedPath()[0]) &&
        !event.ctrlKey &&
        !event.altKey &&
        !event.metaKey;
      const matchResult = !typing && matchShortcut(event);
      if (matchResult) {
        if (matchResult === EShortcutKeys.openSpotlightSearch) {
          event.preventDefault();
        }
        window.dispatchEvent(
          new CustomEvent(SHORTCUT_TRIGGER_EVENT, {
            detail: {
              shortcutType: matchResult,
            },
          }),
        );
        switch (matchResult) {
          case EShortcutKeys.SAVE:
            requestSaveRef.current();
            break;
          case EShortcutKeys.SAVE_AS:
            openRoute("saveAsModal");
            break;
          case EShortcutKeys.openSpotlightSearch:
            openRoute("spotlightSearch");
            break;
        }
      }
    };

    const restoreCurWorkflow = async () => {
      if (!app?.graph) {
        console.error(
          "🦄 Error in workspace manager! app.graph is not available in restoreCurWorkflow()",
        );
        return;
      }
      const id = app.graph.extra?.[COMFYSPACE_TRACKING_FIELD_NAME]?.id;
      if (id) {
        const flow = await workflowsTable?.get(id);
        flow && setCurFlowIDAndName(flow);

        flow && setIsDirty(hasUnsavedChanges(flow, app.graph.serialize()));
      }
    };

    const originalOnConfigure = app.graph.onConfigure;
    app.graph.onConfigure = function () {
      originalOnConfigure?.apply(this, arguments);
      // delay check diff json cuz it takes time for graph.serialize() to settle up and return the correct json
      setTimeout(() => {
        const id = app.graph.extra?.[COMFYSPACE_TRACKING_FIELD_NAME]?.id;
        if (id == null || id != workflowsTable?.curWorkflow?.id) {
          setCurFlowIDAndName(null);
        }
      }, 500);
    };

    // Every edit ends with one of these (delete key, undo, menu, dragging a
    // model in ...). Capture: the canvas keeps some of them to itself.
    const onEdit = () => debounceOnIsDirty();
    EDIT_EVENTS.forEach((e) => window.addEventListener(e, onEdit, true));
    document.addEventListener("keydown", keydownListener);

    restoreCurWorkflow();
    return () => {
      document.removeEventListener("keydown", keydownListener);
      EDIT_EVENTS.forEach((e) => window.removeEventListener(e, onEdit, true));
    };
  }, []);

  const onIsDirty = () => {
    const cur = workflowsTable?.curWorkflow;
    if (cur) setIsDirty(hasUnsavedChanges(cur, app.graph.serialize()));
  };
  const [debounceOnIsDirty] = useDebounceFn(onIsDirty, 900);

  return null;
}
