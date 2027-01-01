/**
 * Menus and popovers in the library look (flat, 2px, warm tones, amber focus).
 * In the theme instead of per menu, so a new one cannot fall back to Chakra's
 * grey default. The --lib-* tokens come from library.css.
 */
const surface = {
  bg: "var(--lib-card)",
  color: "var(--lib-text)",
  border: "1px solid var(--lib-line)",
  borderRadius: "2px",
  boxShadow: "none",
  // as .lib-root; the portals would inherit Chakra's own font
  fontFamily:
    'var(--font-inter, -apple-system, "Segoe UI", Helvetica, Arial, sans-serif)',
};
const active = { bg: "var(--lib-ochre)" };

export const Menu = {
  baseStyle: {
    list: { ...surface, py: "4px", minW: "180px", zIndex: "popover" },
    item: {
      bg: "transparent",
      color: "var(--lib-text)",
      fontSize: "13px",
      lineHeight: 1.3,
      py: "7px",
      px: "12px",
      _hover: active,
      _focus: active,
      _active: active,
      _expanded: active,
      "&[aria-checked=true]": {
        color: "var(--lib-amber-text)",
        fontWeight: 600,
      },
      "& svg.chakra-menu__icon": { width: "16px", height: "16px" },
    },
    groupTitle: {
      mx: "12px",
      my: "6px",
      fontSize: "11px",
      fontWeight: 600,
      letterSpacing: "0.06em",
      textTransform: "uppercase",
      color: "var(--lib-text-2)",
    },
    command: {
      opacity: 1,
      fontSize: "11px",
      fontFamily: "var(--lib-mono)",
      color: "var(--lib-text-2)",
    },
    divider: {
      my: "4px",
      borderColor: "var(--lib-line-soft)",
      opacity: 1,
    },
  },
};

export const Popover = {
  baseStyle: {
    popper: { zIndex: "popover" }, // above the library, as the menus
    content: {
      ...surface,
      "--popper-bg": "var(--lib-card)",
      "--popper-arrow-bg": "var(--lib-card)",
      "--popper-arrow-shadow-color": "var(--lib-line)",
      _focusVisible: { boxShadow: "none", outline: "none" },
    },
    header: { borderColor: "var(--lib-line-soft)" },
    footer: { borderColor: "var(--lib-line-soft)" },
  },
};
