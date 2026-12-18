/** "Ungespeichert"-Erkennung: eigene Verwaltungsfelder zaehlen nicht. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { sameWorkflow } from "../../ui/src/utils/sameWorkflow";

const graph = { nodes: [{ id: 1, pos: [1, 2] }], extra: { ds: { scale: 1 }, workspace_info: { id: "a" } } };
const datei = JSON.stringify({
  ...graph,
  extra: { ds: { scale: 1 }, workspace_info: { id: "a", saveLock: false, cloudID: null } },
});

test("frisch gespeichert = unveraendert", () => {
  assert.equal(sameWorkflow(datei, graph), true);
});

test("verschobener Node = geaendert", () => {
  assert.equal(sameWorkflow(datei, { ...graph, nodes: [{ id: 1, pos: [9, 2] }] }), false);
});

test("ohne oder mit kaputtem Stand = geaendert", () => {
  assert.equal(sameWorkflow(undefined, graph), false);
  assert.equal(sameWorkflow("{kaputt", graph), false);
});
