/** Eingebettete Metadaten: String oder Objekt, NaN von ComfyUI, Unlesbares. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { parseMetaJson } from "../../ui/src/gallery/utils.ts";

test("parseMetaJson liest Strings, Objekte und ComfyUIs NaN", () => {
  assert.deepEqual(parseMetaJson('{"3":{"inputs":{}}}'), { "3": { inputs: {} } });
  assert.deepEqual(parseMetaJson({ a: 1 }), { a: 1 });
  assert.deepEqual(parseMetaJson('{"is_changed":[NaN]}'), { is_changed: [null] });
  assert.equal(parseMetaJson(undefined), undefined);
  assert.equal(parseMetaJson("kaputt"), undefined);
});
