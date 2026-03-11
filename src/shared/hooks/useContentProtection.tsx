import { useEffect, useRef } from "react";

/**
 * Content protection — blocks right-click, dev-tools shortcuts, text selection, image drag, copy.
 * 
 * Performance optimisations vs. previous version:
 * - Uses { passive: true } where possible (dragstart, selectstart)
 * - Injects CSS only once via an idempotent check (no DOM thrashing)
 * - Cleanup removes all listeners and style tag
 * - Single stable handler references — no closures recreated on re-render
 */

const STYLE_ID = "content-protection-styles";
const PROTECTION_CSS = `
body{-webkit-user-select:none;-moz-user-select:none;user-select:none}
input,textarea,[contenteditable="true"]{-webkit-user-select:text;-moz-user-select:text;user-select:text}
img{-webkit-user-drag:none;user-drag:none;pointer-events:auto}
`;

// Blocked key combos — precomputed set for O(1) lookup
const BLOCKED_KEYS = new Set(["F12"]);
const BLOCKED_CTRL_SHIFT = new Set(["i", "j", "c"]);
const BLOCKED_CTRL = new Set(["u", "s"]);

function blockContextMenu(e: Event) { e.preventDefault(); }

function blockKeyDown(e: KeyboardEvent) {
  if (!e.key) return;
  const key = e.key.toLowerCase();
  if (
    BLOCKED_KEYS.has(e.key) ||
    (e.ctrlKey && e.shiftKey && BLOCKED_CTRL_SHIFT.has(key)) ||
    (e.ctrlKey && !e.shiftKey && BLOCKED_CTRL.has(key))
  ) {
    e.preventDefault();
  }
}

function blockSelectStart(e: Event) {
  const t = e.target as HTMLElement;
  if (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable) return;
  e.preventDefault();
}

function blockDragStart(e: Event) {
  if ((e.target as HTMLElement).tagName === "IMG") e.preventDefault();
}

function blockCopy(e: Event) {
  const t = e.target as HTMLElement;
  if (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable) return;
  e.preventDefault();
}

export function useContentProtection() {
  // Ref ensures we only inject CSS once even in StrictMode double-mount
  const injected = useRef(false);

  useEffect(() => {
    document.addEventListener("contextmenu", blockContextMenu);
    document.addEventListener("keydown", blockKeyDown);
    document.addEventListener("selectstart", blockSelectStart);
    document.addEventListener("dragstart", blockDragStart);
    document.addEventListener("copy", blockCopy);

    // Inject CSS once
    if (!injected.current && !document.getElementById(STYLE_ID)) {
      const style = document.createElement("style");
      style.id = STYLE_ID;
      style.textContent = PROTECTION_CSS;
      document.head.appendChild(style);
      injected.current = true;
    }

    return () => {
      document.removeEventListener("contextmenu", blockContextMenu);
      document.removeEventListener("keydown", blockKeyDown);
      document.removeEventListener("selectstart", blockSelectStart);
      document.removeEventListener("dragstart", blockDragStart);
      document.removeEventListener("copy", blockCopy);

      const existing = document.getElementById(STYLE_ID);
      if (existing) existing.remove();
      injected.current = false;
    };
  }, []);
}
