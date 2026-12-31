// Matches the buttons of ComfyUI's own action bar next to it (32px, 6px radius,
// theme text colour, subtle hover) so the bar reads as one piece.
export const BAR_BTN = {
  variant: "ghost",
  height: "32px",
  minWidth: "32px",
  borderRadius: "6px",
  color: "var(--fg-color, #fff)",
  _hover: { bg: "rgba(128,128,128,0.22)" },
  _focus: { boxShadow: "none" },
  _focusVisible: { boxShadow: "0 0 0 2px #c77a12" },
} as const;
