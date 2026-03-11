/**
 * Hook that periodically verifies the staff session server-side.
 * 
 * Prevents role tampering by checking the database via Edge Function.
 * If the session is invalid or the role was changed, forces logout.
 */
import { useEffect, useRef } from "react";
import { useStaffAuth, clearStaffSession, setStaffSession } from "./useStaffAuth";
import { toast } from "sonner";
import { staffAuthApi } from "@/shared/lib/api/staffAuthApi";

// Verify every 5 minutes
const VERIFY_INTERVAL_MS = 5 * 60 * 1000;

export function useStaffSessionVerifier() {
  const { staffSession, isStaffLoggedIn } = useStaffAuth();
  const lastVerifiedRef = useRef<number>(0);

  useEffect(() => {
    if (!isStaffLoggedIn || !staffSession) return;

    const verify = async () => {
      try {
        const result = await staffAuthApi.verifySession({
          staff_id: staffSession.staffId,
          store_id: staffSession.storeId,
        });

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
