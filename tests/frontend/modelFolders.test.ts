/**
 * Der Filter "Checkpoints" muss auch die Ordner zeigen, in denen ComfyUI
 * Checkpoints ohne Text-Encoder/VAE fuehrt - auf RunPod lagen alle Krea-2-
 * Checkpoints in diffusion_models und die Startansicht blieb leer.
 */
import { test } from "node:test";
import assert from "node:assert/strict";

import {
  countByCategory,
  folderInCategory,
} from "../../ui/src/model-manager/modelFolders.ts";

const ordner = ["diffusion_models", "diffusion_models", "unet_gguf", "loras", "vae"];

test("Checkpoints umfasst diffusion_models, unet und GGUF", () => {
  for (const f of ["checkpoints", "diffusion_models", "unet", "unet_gguf"]) {
    assert.equal(folderInCategory(f, "checkpoints"), true, f);
  }
  assert.equal(folderInCategory("loras", "checkpoints"), false);
  assert.equal(folderInCategory("vae", "checkpoints"), false);
});

test("andere Filter bleiben woertlich, leer heisst alle", () => {
  assert.equal(folderInCategory("checkpoints", "diffusion_models"), false);
  assert.equal(folderInCategory("diffusion_models", "diffusion_models"), true);
  assert.equal(folderInCategory("irgendwas", ""), true);
});

test("Zaehler stimmen mit dem Filter ueberein", () => {
  const counts = countByCategory([...ordner, "checkpoints"]);
  for (const [k, n] of Object.entries(counts)) {
    const erwartet = [...ordner, "checkpoints"].filter((f) => folderInCategory(f, k)).length;
    assert.equal(n, erwartet, k);
  }
  assert.equal(countByCategory(["loras"]).checkpoints, 0);
});
