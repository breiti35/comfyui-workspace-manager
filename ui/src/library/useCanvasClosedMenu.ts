import { useEffect, useState } from "react";
import { app } from "../utils/comfyapp";

/**
 * Open state for a Chakra menu, to spread onto <Menu>. Docked, the canvas
 * stays usable, and it swallows the mouse events Chakra closes menus with.
 */
export function useCanvasClosedMenu() {
  const [isOpen, setIsOpen] = useState(false);
  useEffect(() => {
    if (!isOpen) return;
    const close = (e: PointerEvent) => {
      if (e.target === app.canvasEl) setIsOpen(false);
    };
    window.addEventListener("pointerdown", close, true);
    return () => window.removeEventListener("pointerdown", close, true);
  }, [isOpen]);
  return {
    isOpen,
    onOpen: () => setIsOpen(true),
    onClose: () => setIsOpen(false),
  };
}
