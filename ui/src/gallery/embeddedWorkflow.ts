const KEYS = ["workflow", "prompt", "parameters"];

/**
 * Whether ComfyUI can get a graph out of this image or video. It reads the
 * keys workflow, prompt or parameters (A1111), and PNG, WebP, MP4 and WebM all
 * store them as plain text: a file without any of them certainly has none.
 */
export function mayContainWorkflow(bytes: Uint8Array): boolean {
  for (let i = 0; i < bytes.length; i++) {
    // | 32 lowercases ASCII letters (WebM writes the keys in capitals).
    const first = bytes[i] | 32;
    if (first !== 119 /* w */ && first !== 112 /* p */) continue;
    const found = KEYS.some((key) => {
      for (let j = 0; j < key.length; j++) {
        if ((bytes[i + j] | 32) !== key.charCodeAt(j)) return false;
      }
      return true;
    });
    if (found) return true;
  }
  return false;
}
