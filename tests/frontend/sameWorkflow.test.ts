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

test("Ansicht, Reihenfolge und Zaehler sind keine Aenderung", () => {
  const a = {
    id: "x", revision: 0, last_node_id: 3,
    nodes: [{ id: 1, order: 0, pos: [1, 2] }, { id: 2, order: 1, pos: [3, 4] }],
    links: [[1, 1, 0, 2, 0, "MODEL"]],
    extra: { ds: { scale: 1, offset: [0, 0] } },
  };
  const b = {
    id: "y", revision: 4, last_node_id: 9,
    nodes: [{ pos: [3, 4], order: 0, id: 2 }, { id: 1, order: 1, pos: [1, 2] }],
    links: [[1, 1, 0, 2, 0, "MODEL"]],
    extra: { ds: { scale: 0.5, offset: [9, 9] }, frontendVersion: "1.2" },
  };
  assert.equal(sameWorkflow(JSON.stringify(a), b), true);
});

test("geloeschter Node oder geloeschte Verbindung = geaendert", () => {
  const a = { nodes: [{ id: 1 }, { id: 2 }], links: [[1, 1, 0, 2, 0, "X"]] };
  assert.equal(sameWorkflow(JSON.stringify(a), { ...a, nodes: [{ id: 1 }] }), false);
  assert.equal(sameWorkflow(JSON.stringify(a), { ...a, links: [] }), false);
});

test("gewuerfelter Seed zaehlt nicht, fester Seed schon", () => {
  const g = (seed: number, art: string, steps = 20) => ({
    nodes: [{ id: 1, widgets_values: [seed, art, steps] }],
  });
  assert.equal(sameWorkflow(JSON.stringify(g(1, "randomize")), g(2, "randomize")), true);
  assert.equal(sameWorkflow(JSON.stringify(g(1, "fixed")), g(2, "fixed")), false);
  assert.equal(sameWorkflow(JSON.stringify(g(1, "randomize")), g(1, "randomize", 30)), false);
});

test("Aenderung in einem Subgraph wird erkannt", () => {
  const g = (t: string) => ({
    nodes: [], definitions: { subgraphs: [{ id: "s", nodes: [{ id: 1, title: t }], links: [] }] },
  });
  assert.equal(sameWorkflow(JSON.stringify(g("a")), g("a")), true);
  assert.equal(sameWorkflow(JSON.stringify(g("a")), g("b")), false);
});
