import { useEffect, DragEvent } from "react";
import { app } from "../../utils/comfyapp";

export default function ModelDropEventListener() {
  const handleModelDrop = async (
    e: DragEvent<HTMLCanvasElement> & { canvasX: number; canvasY: number },
  ) => {
    const eventName = e.dataTransfer.getData("eventName");
    if (eventName !== "WorkspaceManagerAddNode") {
      return;
    }
    const modelRelativePath = e.dataTransfer.getData("modelRelativePath");
    const nodeType = e.dataTransfer.getData("nodeType");
    // @ts-ignore
    const node = LiteGraph.createNode(nodeType);
    e.preventDefault();
    e.stopPropagation();
    if (!node) return; // loader comes from a custom node that isn't installed
    // Sets canvasX/canvasY - ComfyUI itself only does that in its later
    // document-level drop handler.
    app.canvas?.adjustMouseEvent?.(e);
    node.pos = [e.canvasX, e.canvasY];
    // Only the file name (first widget) - configure() with a one-element
    // widgets_values wiped the defaults of the others (LoRA strength,
    // weight_dtype) on some frontend versions.
    if (node.widgets?.[0]) node.widgets[0].value = modelRelativePath;
    app.graph.add(node);
  };

  useEffect(() => {
    app.canvasEl.addEventListener("drop", handleModelDrop);
    return () => {
      app.canvasEl.removeEventListener("drop", handleModelDrop);
    };
  }, []);

  return null;
}
