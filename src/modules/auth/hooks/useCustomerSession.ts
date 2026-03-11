import { create } from "zustand";

const PHONE_KEY = "anoto_customer_phone";
const NAME_KEY = "anoto_customer_name";

interface CustomerSessionState {
  customerName: string;
  customerPhone: string;
  isLoggedIn: boolean;
  login: (name: string, phone: string) => void;
  logout: () => void;
}

export const useCustomerSession = create<CustomerSessionState>((set) => ({
  customerName: localStorage.getItem(NAME_KEY) || "",
  customerPhone: localStorage.getItem(PHONE_KEY) || "",
  get isLoggedIn() {
    // This getter won't work in zustand; we compute it via a selector below
    return false;
  },
  login: (name: string, phone: string) => {
    localStorage.setItem(NAME_KEY, name);
    localStorage.setItem(PHONE_KEY, phone);
    set({ customerName: name, customerPhone: phone });
  },
  logout: () => {
    localStorage.removeItem(NAME_KEY);
    localStorage.removeItem(PHONE_KEY);
    set({ customerName: "", customerPhone: "" });
  },
}));

// Derived selector — use: const isLoggedIn = useIsCustomerLoggedIn();
export const useIsCustomerLoggedIn = () =>
  useCustomerSession((s) => !!s.customerName && !!s.customerPhone);
