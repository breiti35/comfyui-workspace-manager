import type { useToast } from "@chakra-ui/react";

/** Writes text to the clipboard; resolves false when unavailable or rejected. */
export async function copyText(text: string): Promise<boolean> {
  try {
    // Missing on plain http (ComfyUI opened via a LAN address).
    if (!navigator.clipboard?.writeText) return copyViaTextarea(text);
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

function copyViaTextarea(text: string): boolean {
  const previous = document.activeElement as HTMLElement | null;
  const area = document.createElement("textarea");
  area.value = text;
  area.style.cssText = "position:fixed;top:0;left:0;opacity:0";
  document.body.appendChild(area);
  try {
    area.select();
    return document.execCommand("copy");
  } finally {
    area.remove();
    previous?.focus?.();
  }
}

/** Copies and shows a success toast, or an error toast when copying failed. */
export async function copyWithToast(
  toast: ReturnType<typeof useToast>,
  text: string,
  successTitle: string,
  failTitle: string,
): Promise<boolean> {
  const ok = await copyText(text);
  toast(
    ok
      ? { title: successTitle, status: "success", duration: 1400 }
      : { title: failTitle, status: "error", duration: 2500 },
  );
  return ok;
}
