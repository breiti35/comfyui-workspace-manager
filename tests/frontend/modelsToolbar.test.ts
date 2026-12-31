/**
 * Insert a model into the workflow, type filter groups and the split between
 * the chosen type and the hits it hides.
 */
import { test } from "node:test";
import assert from "node:assert/strict";

import { insertModel } from "../../ui/src/model-manager/insertModel.ts";
import { splitByCategory } from "../../ui/src/model-manager/modelFolders.ts";
import { civitModelsQuery } from "../../ui/src/model-manager/install-models/util/modelTypes.ts";

function fakeComfy(selected: any[] = []) {
  const calls: any[] = [];
  const graph = {
    added: [] as any[],
    add(n: any) {
      this.added.push(n);
    },
    beforeChange: () => calls.push("before"),
    afterChange: () => calls.push("after"),
  };
  const comfy = {
    graph: { add: () => assert.fail("must use the graph on screen") },
    canvasEl: { clientWidth: 800, clientHeight: 600 },
    canvas: {
      graph,
      ds: { scale: 2, offset: [10, 20] },
      selected_nodes: Object.fromEntries(selected.map((n, i) => [i, n])),
      selectNode: (n: any) => calls.push(["select", n]),
    },
  };
  return { comfy, graph, calls };
}

const loader = (type: string) => ({
  type,
  size: [100, 40],
  widgets: [{ value: "old" }, { value: 1 }],
});

(globalThis as any).LiteGraph = {
  createNode: (type: string) =>
    type === "UnetLoaderGGUF" ? null : loader(type),
};

test("one selected loader of the type only gets the model swapped", () => {
  const node = loader("LoraLoaderModelOnly");
  const { comfy, graph, calls } = fakeComfy([node, loader("VAELoader")]);
  assert.equal(insertModel("loras", "a.safetensors", undefined, comfy), "replaced");
  assert.equal(node.widgets[0].value, "a.safetensors");
  assert.equal(node.widgets[1].value, 1);
  assert.equal(graph.added.length, 0);
  assert.deepEqual(calls, ["before", "after"]);
});

test("otherwise a new node goes to the middle and gets selected", () => {
  const two = [loader("LoraLoader"), loader("LoraLoader")];
  const { comfy, graph, calls } = fakeComfy(two);
  assert.equal(insertModel("loras", "a.safetensors", undefined, comfy), "added");
  const [node] = graph.added;
  assert.deepEqual(node.pos, [800 / 4 - 10 - 50, 600 / 4 - 20 - 20]);
  assert.equal(node.widgets[0].value, "a.safetensors");
  assert.equal(two[0].widgets[0].value, "old");
  assert.deepEqual(calls.at(-1), ["select", node]);
});

test("a drop always adds a node where it was dropped", () => {
  const node = loader("VAELoader");
  const { comfy, graph } = fakeComfy([node]);
  insertModel("vae", "v.pt", [5, 6], comfy);
  assert.deepEqual(graph.added[0].pos, [5, 6]);
  assert.equal(node.widgets[0].value, "old");
});

test("missing loader node or unmapped folder changes nothing", () => {
  const { comfy, graph, calls } = fakeComfy();
  assert.equal(insertModel("unet_gguf", "m.gguf", undefined, comfy), "missing");
  assert.equal(insertModel("embeddings", "e.pt", undefined, comfy), "missing");
  assert.equal(graph.added.length, 0);
  assert.deepEqual(calls, []);
});

test("LoRAs asks Civitai for all three kinds at once", () => {
  const types = (q: string) => new URLSearchParams(q).getAll("types");
  assert.deepEqual(types(civitModelsQuery("LORA", { limit: "5" })), [
    "LORA",
    "LoCon",
    "DoRA",
  ]);
  assert.deepEqual(types(civitModelsQuery("VAE", {})), ["VAE"]);
  assert.deepEqual(types(civitModelsQuery(undefined, {})), []);
});

test("splitByCategory counts the hits the chosen type hides", () => {
  const items = [
    { model_type: "loras" },
    { model_type: "diffusion_models" },
    { model_type: "vae" },
  ];
  assert.equal(splitByCategory(items, "checkpoints").others, 2);
  assert.equal(splitByCategory(items, "").others, 0);
});
