/**
 * Hook that periodically verifies the staff session server-side.
 * 
 * Prevents role tampering by checking the database via Edge Function.
 * If the session is invalid or the role was changed, forces logout.
 */
import { useEffect, useRef } from "react";
import { useStaffAuth, clearStaffSession, setStaffSession } from "./useStaffAuth";
import { toast } from "sonner";

// Verify every 5 minutes
const VERIFY_INTERVAL_MS = 5 * 60 * 1000;

export function useStaffSessionVerifier() {
  const { staffSession, isStaffLoggedIn } = useStaffAuth();
  const lastVerifiedRef = useRef<number>(0);

  useEffect(() => {
    if (!isStaffLoggedIn || !staffSession) return;

    const verify = async () => {
      try {
        const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
        const anonKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

        if (!supabaseUrl || !anonKey) return;

        const response = await fetch(
          `${supabaseUrl}/functions/v1/staff-auth?action=verify-session`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "apikey": anonKey,
            },
            body: JSON.stringify({
              staff_id: staffSession.staffId,
              store_id: staffSession.storeId,
            }),
          }
        );

        if (!response.ok) return; // Network/server error — don't logout

        const result = await response.json();

        if (!result.valid) {
          console.warn("Staff session invalidated server-side:", result.reason);
          clearStaffSession();
          toast.error("Sua sessão foi encerrada. Faça login novamente.");
          window.location.href = "/funcionario";
          return;
        }

        // If server reports a different role than stored locally,
        // update local session to match server (prevents tampering)
        if (result.staff && result.staff.role !== staffSession.role) {
          console.warn(
            `Role mismatch: local=${staffSession.role}, server=${result.staff.role}. Correcting.`
          );
          setStaffSession({
            staffId: staffSession.staffId,
            storeId: staffSession.storeId,
            name: result.staff.name,
            role: result.staff.role,
          });
          toast.info("Suas permissões foram atualizadas.");
        }

        lastVerifiedRef.current = Date.now();
      } catch (err) {
        // Network error — don't logout, just skip this check
        console.warn("Staff session verification failed (network):", err);
      }
    };

    // Verify immediately on mount (only if not recently verified)
    const timeSinceLastVerify = Date.now() - lastVerifiedRef.current;
    if (timeSinceLastVerify > VERIFY_INTERVAL_MS) {
      verify();
    }

    // Then verify periodically
    const interval = setInterval(verify, VERIFY_INTERVAL_MS);

    return () => clearInterval(interval);
  }, [isStaffLoggedIn, staffSession?.staffId, staffSession?.storeId]);
}
