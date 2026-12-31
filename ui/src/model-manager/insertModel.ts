/**
 * Putting an installed model into the workflow: drag & drop onto the canvas
 * and the "insert into workflow" buttons. No React here, so the test runner
 * can load it.
 */
import { app } from "../utils/comfyapp";

// folder -> loader node types: the first one gets created, a selected one of
// any of them gets the model swapped. The model is always their first widget.
const LOADERS: Record<string, string[]> = {
  checkpoints: ["CheckpointLoaderSimple"],
  vae: ["VAELoader"],
  loras: ["LoraLoader", "LoraLoaderModelOnly"],
  controlnet: ["ControlNetLoader"],
  upscale_models: ["UpscaleModelLoader"],
  diffusion_models: ["UNETLoader"],
  unet: ["UNETLoader"],
  unet_gguf: ["UnetLoaderGGUF"],
};

export const loaderNodeType = (folder: string): string | undefined =>
  LOADERS[folder]?.[0];

export const MODEL_DRAG_EVENT = "WorkspaceManagerAddNode";

export function setModelDragData(
  data: DataTransfer,
  folder: string,
  path: string,
) {
  data.setData("eventName", MODEL_DRAG_EVENT);
  data.setData("modelFolder", folder);
  data.setData("modelRelativePath", path);
}

/** Makes `change` one step for ComfyUI's undo. */
function asOneStep(comfy: any, graph: any, change: () => void) {
  graph.beforeChange?.();
  comfy.canvas?.emitBeforeChange?.();
  try {
    change();
  } finally {
    comfy.canvas?.emitAfterChange?.();
    graph.afterChange?.();
  }
}

/** Graph position that puts a node of `size` in the middle of the canvas. */
function centred(comfy: any, size: ArrayLike<number>): [number, number] {
  const { scale, offset } = comfy.canvas.ds;
  const el = comfy.canvasEl;
  return [
    el.clientWidth / 2 / scale - offset[0] - size[0] / 2,
    el.clientHeight / 2 / scale - offset[1] - size[1] / 2,
  ];
}

export type InsertResult = "replaced" | "added" | "missing";

/**
 * With `at` (a drop) a new node goes there. Without it, a single selected
 * loader of this kind only gets its model swapped, so the wiring stays;
 * otherwise a new node goes to the middle of the view and gets selected.
 * "missing": the loader node isn't installed, nothing happened.
 */
export function insertModel(
  folder: string,
  path: string,
  at?: [number, number],
  comfy: any = app,
): InsertResult {
  const types = LOADERS[folder];
  if (!types) return "missing";
  // the graph on screen - that may be a subgraph
  const graph = comfy.canvas?.graph ?? comfy.graph;

  if (!at) {
    const loaders = Object.values<any>(
      comfy.canvas?.selected_nodes ?? {},
    ).filter((n) => types.includes(n.type) && n.widgets?.[0]);
    if (loaders.length === 1) {
      const node = loaders[0];
      asOneStep(comfy, graph, () => {
        node.widgets[0].value = path;
        node.widgets[0].callback?.(path, comfy.canvas, node);
      });
      comfy.canvas.setDirty?.(true, true);
      return "replaced";
    }
  }

  const node = (globalThis as any).LiteGraph.createNode(types[0]);
  if (!node) return "missing"; // comes from a custom node that isn't installed
  asOneStep(comfy, graph, () => {
    // Only the file name (first widget) - configure() with a one-element
    // widgets_values wiped the defaults of the others (LoRA strength,
    // weight_dtype) on some frontend versions.
    if (node.widgets?.[0]) node.widgets[0].value = path;
    node.pos = at ?? centred(comfy, node.size);
    graph.add(node);
  });
  if (!at) comfy.canvas?.selectNode?.(node, false);
  return "added";
}
