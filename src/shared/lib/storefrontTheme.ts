// Converts a sidebar_color value (theme name or hex) to CSS custom properties
// for the storefront. Reuses the same color map as sidebarTheme.ts.

const THEME_COLORS: Record<string, string> = {
  amber: "#FDB02B",
  purple: "#9333ea",
  red: "#dc2626",
  orange: "#ea580c",
  emerald: "#10b981",
  sky: "#0284c7",
  rose: "#e11d48",
  slate: "#475569",
};

const DEFAULT_HEX = "#FDB02B";

type Hsl = { h: number; s: number; l: number };

const normalizeHex = (value: string): string | null => {
  const hex = value.trim();
  if (!/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(hex)) return null;
  if (hex.length === 4) {
    return `#${hex[1]}${hex[1]}${hex[2]}${hex[2]}${hex[3]}${hex[3]}`.toLowerCase();
  }
  return hex.toLowerCase();
};

const hexToHsl = (hex: string): Hsl => {
  const normalized = normalizeHex(hex) ?? DEFAULT_HEX;
  const v = normalized.replace("#", "");
  const r = parseInt(v.slice(0, 2), 16) / 255;
  const g = parseInt(v.slice(2, 4), 16) / 255;
  const b = parseInt(v.slice(4, 6), 16) / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;

  let h = 0;
  if (delta !== 0) {
    if (max === r) h = ((g - b) / delta) % 6;
    else if (max === g) h = (b - r) / delta + 2;
    else h = (r - g) / delta + 4;
  }

  h = Math.round(h * 60);
  if (h < 0) h += 360;

  const l = (max + min) / 2;
  const s = delta === 0 ? 0 : delta / (1 - Math.abs(2 * l - 1));

  return { h, s: Math.round(s * 100), l: Math.round(l * 100) };
};

const toToken = (hsl: Hsl) => `${hsl.h} ${hsl.s}% ${hsl.l}%`;

/**
 * Returns CSS custom property overrides for --primary and --primary-foreground
 * based on the store's sidebar_color setting.
 */
export function getStorefrontThemeVars(sidebarColor?: string | null): Record<string, string> {
  if (!sidebarColor) return {};

  const customHex = sidebarColor.startsWith("#") ? normalizeHex(sidebarColor) : null;
  const themeHex = THEME_COLORS[sidebarColor];
  const hex = customHex ?? themeHex;

  // If it resolves to the default amber, no override needed (already in CSS)
  if (!hex || hex === DEFAULT_HEX) return {};

  const hsl = hexToHsl(hex);

  // Determine foreground contrast — white text for dark/vivid backgrounds
  // Threshold at 60% ensures saturated colors like purple (#9333ea, L=56%) get white text
  const needsWhiteText = hsl.l < 60;
  const foreground = needsWhiteText ? "0 0% 100%" : "0 0% 5%";

  return {
    "--primary": toToken(hsl),
    "--primary-foreground": foreground,
  };
}
