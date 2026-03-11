import type { CSSProperties } from "react";

const SIDEBAR_THEME_COLORS: Record<string, string> = {
  amber: "#f59e0b",
  purple: "#9333ea",
  red: "#dc2626",
  orange: "#ea580c",
  emerald: "#10b981",
  sky: "#0284c7",
  rose: "#e11d48",
  slate: "#475569",
};

type Hsl = { h: number; s: number; l: number };

type SidebarThemeStyle = CSSProperties & Record<string, string>;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

const normalizeHex = (value: string) => {
  const hex = value.trim();
  if (!/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(hex)) return null;
  if (hex.length === 4) {
    return `#${hex[1]}${hex[1]}${hex[2]}${hex[2]}${hex[3]}${hex[3]}`.toLowerCase();
  }
  return hex.toLowerCase();
};

const hexToHsl = (hex: string): Hsl => {
  const normalized = normalizeHex(hex) ?? "#f59e0b";
  const value = normalized.replace("#", "");
  const r = parseInt(value.slice(0, 2), 16) / 255;
  const g = parseInt(value.slice(2, 4), 16) / 255;
  const b = parseInt(value.slice(4, 6), 16) / 255;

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

  return {
    h,
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
};

const toHslToken = (hsl: Hsl) => `${Math.round(hsl.h)} ${Math.round(hsl.s)}% ${Math.round(hsl.l)}%`;

const shiftLightness = (hsl: Hsl, delta: number): Hsl => ({
  ...hsl,
  l: clamp(hsl.l + delta, 8, 92),
});

/** Perceived luminance (ITU-R BT.601) – yellow reads brighter than purple at same HSL L */
const perceivedLuminance = (hex: string): number => {
  const n = normalizeHex(hex) ?? "#f59e0b";
  const v = n.replace("#", "");
  const r = parseInt(v.slice(0, 2), 16);
  const g = parseInt(v.slice(2, 4), 16);
  const b = parseInt(v.slice(4, 6), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
};

/** Theme colors that should always use dark text on sidebar despite low luminance */
const FORCE_DARK_TEXT: Set<string> = new Set(["#10b981", "#0284c7"]);

const themeFromColor = (color: string): SidebarThemeStyle => {
  const base = hexToHsl(color);
  const bg = shiftLightness({ ...base, s: clamp(base.s + 8, 25, 98) }, 8);
  const bgEnd = shiftLightness(bg, -5);
  const border = shiftLightness(bg, -13);
  const hover = shiftLightness(bg, -5);
  const active = shiftLightness(bg, -10);
  const accent = shiftLightness(bg, -8);
  const ring = shiftLightness(bg, -16);

  const normalizedColor = normalizeHex(color) ?? "#f59e0b";
  const darkText = FORCE_DARK_TEXT.has(normalizedColor) || perceivedLuminance(color) >= 0.55;
  const foreground = darkText ? "0 0% 8%" : "0 0% 98%";
  const foregroundMuted = darkText ? "0 0% 25%" : "0 0% 80%";
  const primary = darkText ? "0 0% 10%" : "0 0% 96%";
  const primaryForeground = toHslToken(bg);

  return {
    "--sidebar-bg": toHslToken(bg),
    "--sidebar-bg-end": toHslToken(bgEnd),
    "--sidebar-border": toHslToken(border),
    "--sidebar-hover": toHslToken(hover),
    "--sidebar-active": toHslToken(active),
    "--sidebar-accent": toHslToken(accent),
    "--sidebar-ring": toHslToken(ring),
    "--sidebar-foreground": foreground,
    "--sidebar-foreground-muted": foregroundMuted,
    "--sidebar-accent-foreground": foreground,
    "--sidebar-button-bg": primary,
    "--sidebar-button-hover": darkText ? "0 0% 16%" : "0 0% 90%",
    "--sidebar-indicator": foreground,
    "--sidebar-primary": primary,
    "--sidebar-primary-foreground": primaryForeground,
  };
};

export function getSidebarThemeStyle(sidebarColor?: string | null): SidebarThemeStyle {
  const customHex = sidebarColor?.startsWith("#") ? normalizeHex(sidebarColor) : null;
  const themeHex = sidebarColor ? SIDEBAR_THEME_COLORS[sidebarColor] : undefined;
  const base = customHex ?? themeHex ?? SIDEBAR_THEME_COLORS.amber;
  return themeFromColor(base);
}
