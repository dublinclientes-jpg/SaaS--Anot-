import { useNavigate } from "react-router-dom";
import { useCallback } from "react";

/**
 * Safe navigation hook that prevents 404 errors when using navigate(-1)
 * If there's no history, it navigates to a fallback route instead
 */
export function useSafeNavigate() {
  const navigate = useNavigate();

  const safeGoBack = useCallback((fallback: string = "/") => {
    // Check if we have navigation history
    if (window.history.length > 2) {
      navigate(-1);
    } else {
      navigate(fallback);
    }
  }, [navigate]);

  return { navigate, safeGoBack };
}
