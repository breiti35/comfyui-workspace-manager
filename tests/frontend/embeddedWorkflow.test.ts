/** Bilder ohne eingebetteten Workflow werden vor dem Öffnen erkannt. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { mayContainWorkflow } from "../../ui/src/gallery/embeddedWorkflow.ts";

const bytes = (s: string) => new TextEncoder().encode(s);

test("mayContainWorkflow findet die Schlüssel, auch groß geschrieben", () => {
  assert.equal(mayContainWorkflow(bytes('\x89PNG tEXtworkflow\0{"nodes":[]}')), true);
  assert.equal(mayContainWorkflow(bytes("tEXtprompt\0{}")), true);
  assert.equal(mayContainWorkflow(bytes("tEXtparameters\0a cat")), true);
  assert.equal(mayContainWorkflow(bytes("\x1aE\xdf WORKFLOW")), true);
});

test("mayContainWorkflow: Datei ohne Workflow", () => {
  assert.equal(mayContainWorkflow(bytes("\x89PNG IHDR IDAT pppp workflo")), false);
  assert.equal(mayContainWorkflow(new Uint8Array()), false);
});
