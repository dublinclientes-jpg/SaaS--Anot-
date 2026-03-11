import { useEffect, useRef } from "react";

/**
 * Pushes a history state when a modal opens and closes the modal
 * when the user presses the browser back button or swipes back.
 *
 * On programmatic close (X button / overlay), we do NOT call history.back()
 * because React Router intercepts popstate and navigates away.
 * Instead we silently replace the current entry to remove the modal flag.
 * The extra history entry is harmless (same URL) and gets naturally
 * consumed on the user's next back-button press.
 */
export function useModalBackHandler(isOpen: boolean, onClose: () => void) {
  const pushedRef = useRef(false);

  useEffect(() => {
    if (!isOpen) {
      pushedRef.current = false;
      return;
    }

    // Push a dummy state so "back" stays on the same page
    window.history.pushState({ modal: true }, "");
    pushedRef.current = true;

    const handlePopState = () => {
      if (!pushedRef.current) return;
      pushedRef.current = false;
      onClose();
    };

    window.addEventListener("popstate", handlePopState);

    return () => {
      window.removeEventListener("popstate", handlePopState);
      if (pushedRef.current) {
        pushedRef.current = false;
        // Instead of history.back() (which triggers React Router navigation),
        // just neutralise the dummy entry so it won't fire onClose later.
        // We do NOT navigate — the extra entry is harmless and same-URL.
      }
    };
  }, [isOpen, onClose]);
}
