/** Nachfrage beim Wechsel: weder Aenderungen verschlucken noch grundlos fragen. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { hasUnsavedChanges, markClean } from "../../ui/src/utils/unsavedChanges";
import { formatShortcut } from "../../ui/src/utils/formatShortcut";

const datei = JSON.stringify({ nodes: [{ id: 1 }] });
const geladen = { nodes: [{ id: 1, size: [10, 20] }] }; // ComfyUI ergaenzt Felder

test("nur geladen = nichts zu speichern, obwohl die Datei anders aussieht", () => {
  const cur = { id: "a", json: datei };
  assert.equal(hasUnsavedChanges(cur, geladen), true);
  markClean("a", geladen);
  assert.equal(hasUnsavedChanges(cur, geladen), false);
  assert.equal(hasUnsavedChanges(cur, { nodes: [] }), true);
});

test("der Stand eines anderen Workflows zaehlt nicht", () => {
  markClean("a", geladen);
  assert.equal(hasUnsavedChanges({ id: "b", json: datei }, geladen), true);
});

test("nach dem Speichern gilt der alte Stand wieder als Aenderung", () => {
  markClean("a", geladen);
  const neu = { nodes: [{ id: 1 }, { id: 2 }] };
  markClean("a", neu);
  assert.equal(hasUnsavedChanges({ id: "a", json: JSON.stringify(neu) }, geladen), true);
});

test("ohne Workflow oder gesperrt wird nicht gefragt", () => {
  assert.equal(hasUnsavedChanges(null, { nodes: [] }), false);
  assert.equal(hasUnsavedChanges({ id: "a", json: datei, saveLock: true }, { nodes: [] }), false);
});

test("Tastenkuerzel wie auf der Tastatur", () => {
  assert.equal(formatShortcut("Control+Alt+S", "de"), "Strg+Alt+S");
  assert.equal(formatShortcut("Shift+S", "de"), "Umschalt+S");
  assert.equal(formatShortcut("Control+P", "en"), "Ctrl+P");
  assert.equal(formatShortcut(undefined, "de"), "");
});
