/**
 * modules/auth — barrel export
 * All auth-related hooks, components, and pages.
 */
export { AuthProvider, useAuth } from "./hooks/useAuth";
export {
  useStaffAuth,
  getDefaultRouteForRole,
  setStaffSession,
  clearStaffSession,
  type StaffSession,
  type StaffRole,
} from "./hooks/useStaffAuth";
export { useCustomerSession, useIsCustomerLoggedIn } from "./hooks/useCustomerSession";
export { default as LoginModal } from "./components/LoginModal";
export { default as SignupModal } from "./components/SignupModal";
