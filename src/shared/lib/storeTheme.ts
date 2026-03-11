// Store theme utilities for storefront
import React from "react";

// Font loading cache to avoid duplicate requests
const loadedFonts = new Set<string>();

// Map of font families to their Google Fonts URL parameter
const GOOGLE_FONT_MAP: Record<string, string> = {
  'Inter': 'Inter:wght@400;500;600;700',
  'Poppins': 'Poppins:wght@400;500;600;700',
  'Roboto': 'Roboto:wght@400;500;700',
  'Open Sans': 'Open+Sans:wght@400;500;600;700',
  'Lato': 'Lato:wght@400;700;900',
  'Montserrat': 'Montserrat:wght@400;500;600;700',
  'Nunito': 'Nunito:wght@400;500;600;700',
  'Raleway': 'Raleway:wght@400;500;600;700',
  'Playfair Display': 'Playfair+Display:wght@400;500;600;700',
  'Libre Baskerville': 'Libre+Baskerville:wght@400;700',
  'Cormorant Garamond': 'Cormorant+Garamond:wght@400;500;600;700',
  'Cinzel': 'Cinzel:wght@400;500;600;700',
  'Dancing Script': 'Dancing+Script:wght@400;500;600;700',
  'Great Vibes': 'Great+Vibes',
  'Pacifico': 'Pacifico',
  'Lobster': 'Lobster',
  'Caveat': 'Caveat:wght@400;500;600;700',
  'Kaushan Script': 'Kaushan+Script',
  'Satisfy': 'Satisfy',
  'Noto Serif JP': 'Noto+Serif+JP:wght@400;500;600;700',
  'Shippori Mincho': 'Shippori+Mincho:wght@400;500;600;700',
  'M PLUS Rounded 1c': 'M+PLUS+Rounded+1c:wght@400;500;700',
  'Berkshire Swash': 'Berkshire+Swash',
  'Abril Fatface': 'Abril+Fatface',
  'Permanent Marker': 'Permanent+Marker',
  'Shadows Into Light': 'Shadows+Into+Light',
};

/**
 * Dynamically load a Google Font on demand.
 * Only loads each font once per session.
 */
export function loadGoogleFont(fontFamily: string): void {
  if (!fontFamily || loadedFonts.has(fontFamily)) return;
  
  // Plus Jakarta Sans is already loaded in index.html
  if (fontFamily === 'Plus Jakarta Sans') return;
  
  const fontParam = GOOGLE_FONT_MAP[fontFamily];
  if (!fontParam) return;
  
  loadedFonts.add(fontFamily);
  
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = `https://fonts.googleapis.com/css2?family=${fontParam}&display=swap`;
  document.head.appendChild(link);
}

// Helper to convert HEX color to HSL values
export function hexToHsl(hex: string): { h: number; s: number; l: number } | null {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!result) return null;

  let r = parseInt(result[1], 16) / 255;
  let g = parseInt(result[2], 16) / 255;
  let b = parseInt(result[3], 16) / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
      case g: h = ((b - r) / d + 2) / 6; break;
      case b: h = ((r - g) / d + 4) / 6; break;
    }
  }

  return { h: Math.round(h * 360), s: Math.round(s * 100), l: Math.round(l * 100) };
}

// Generate CSS variables and font from store's colors and font
export function getStoreThemeStyles(
  primaryColor: string | null, 
  secondaryColor: string | null,
  fontFamily: string | null
): React.CSSProperties {
  const styles: React.CSSProperties = {};
  
  // Apply font family (and load it dynamically if needed)
  if (fontFamily) {
    loadGoogleFont(fontFamily);
    styles.fontFamily = `'${fontFamily}', system-ui, sans-serif`;
  }
  
  // Apply primary color
  if (primaryColor) {
    const primaryHsl = hexToHsl(primaryColor);
    if (primaryHsl) {
      const { h, s, l } = primaryHsl;
      const foregroundL = l > 50 ? 10 : 98;
      
      Object.assign(styles, {
        '--primary': `${h} ${s}% ${l}%`,
        '--primary-foreground': `0 0% ${foregroundL}%`,
        '--ring': `${h} ${s}% ${l}%`,
      });
    }
  }
  
  // Apply secondary color
  if (secondaryColor) {
    const secondaryHsl = hexToHsl(secondaryColor);
    if (secondaryHsl) {
      const { h, s, l } = secondaryHsl;
      const foregroundL = l > 50 ? 10 : 98;
      
      Object.assign(styles, {
        '--secondary': `${h} ${s}% ${l}%`,
        '--secondary-foreground': `0 0% ${foregroundL}%`,
        '--accent': `${h} ${s}% ${l}%`,
        '--accent-foreground': `0 0% ${foregroundL}%`,
      });
    }
  }
  
  return styles;
}

// Check if morph animation is enabled (stored in localStorage per store)
export function getMorphAnimationEnabled(storeId: string): boolean {
  try {
    const stored = localStorage.getItem(`morph_animation_${storeId}`);
    return stored !== "false"; // Default to true
  } catch {
    return true;
  }
}
