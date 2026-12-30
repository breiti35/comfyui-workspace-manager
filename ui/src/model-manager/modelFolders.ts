/**
 * Folders whose files Civitai calls "Checkpoint". ComfyUI keeps checkpoints
 * without bundled text encoder/VAE (Krea 2, Flux, Z-Image, ...) under
 * "diffusion_models" ("unet" in older versions); ComfyUI-GGUF registers its
 * files as "unet_gguf".
 */
export const CHECKPOINT_FOLDERS: ReadonlySet<string> = new Set([
  "checkpoints",
  "diffusion_models",
  "unet",
  "unet_gguf",
]);

/**
 * Does a model from `folder` belong into the list filter `category`
 * ("" = all)? "checkpoints" covers every main-model folder: with only the
 * literal folder the default view stayed empty on installs that keep all
 * their checkpoints in diffusion_models. The other filters are literal.
 */
export function folderInCategory(folder: string, category: string): boolean {
  if (category === "") return true;
  if (category === "checkpoints") return CHECKPOINT_FOLDERS.has(folder);
  return folder === category;
}

/** Number of models per filter, consistent with folderInCategory. */
export function countByCategory(
  folders: readonly string[],
): Record<string, number> {
  const counts: Record<string, number> = { checkpoints: 0 };
  for (const folder of folders) {
    if (folder !== "checkpoints") counts[folder] = (counts[folder] ?? 0) + 1;
    if (CHECKPOINT_FOLDERS.has(folder)) counts.checkpoints += 1;
  }
  return counts;
}
