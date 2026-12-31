import { useEffect } from "react";
import { app } from "../../utils/comfyapp";
import { insertModel, MODEL_DRAG_EVENT } from "../insertModel";

function handleModelDrop(e: any) {
  if (e.dataTransfer.getData("eventName") !== MODEL_DRAG_EVENT) return;
  e.preventDefault();
  e.stopPropagation();
  // Sets canvasX/canvasY - ComfyUI itself only does that in its later
  // document-level drop handler.
  app.canvas?.adjustMouseEvent?.(e);
  insertModel(
    e.dataTransfer.getData("modelFolder"),
    e.dataTransfer.getData("modelRelativePath"),
    [e.canvasX, e.canvasY],
  );
}

// The window list and the docked list can both be mounted: one listener only.
let mounted = 0;

export default function ModelDropEventListener() {
  useEffect(() => {
    if (mounted++ === 0)
      app.canvasEl.addEventListener("drop", handleModelDrop);
    return () => {
      if (--mounted === 0)
        app.canvasEl.removeEventListener("drop", handleModelDrop);
    };
  }, []);

  return null;
}
