import { appEnv, buildEdgeFunctionUrl } from "@/shared/config/env";

type StaffRole = "admin" | "garcom";

interface StaffPayload {
  id: string;
  name: string;
  role: StaffRole;
  store_id: string;
}

interface StaffAuthResponse {
  success?: boolean;
  valid?: boolean;
  reason?: string;
  error?: string;
  staff?: StaffPayload;
}

async function callStaffAuth<TBody extends object>(action: string, body: TBody): Promise<StaffAuthResponse> {
  const response = await fetch(buildEdgeFunctionUrl("staff-auth", action), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: appEnv.supabaseAnonKey,
    },
    body: JSON.stringify(body),
  });

  const data = (await response.json()) as StaffAuthResponse;

  if (!response.ok) {
    throw new Error(data?.error || "Erro de comunicação com autenticação de funcionário");
  }

  return data;
}

export const staffAuthApi = {
  login: (input: { cpf: string; password: string }) => callStaffAuth("login", input),
  verifySession: (input: { staff_id: string; store_id: string }) => callStaffAuth("verify-session", input),
  createStaff: (input: { store_id: string; name: string; cpf: string; role: StaffRole; password: string }) =>
    callStaffAuth("create-staff", input),
  updatePassword: (input: { staff_id: string; password: string }) => callStaffAuth("update-password", input),
};
