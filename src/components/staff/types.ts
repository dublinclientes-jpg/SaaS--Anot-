export interface StaffMember {
  id: string;
  name: string;
  cpf: string;
  role: "admin" | "garcom";
  is_active: boolean;
  is_deleted: boolean;
  created_at: string;
  last_login_at: string | null;
  created_by: string | null;
  permissions?: StaffPermissions;
}

export interface StaffPermissions {
  id: string;
  can_open_cashier: boolean;
  can_close_cashier: boolean;
  can_cancel_orders: boolean;
  can_apply_discounts: boolean;
  can_view_reports: boolean;
  can_finalize_sales: boolean;
}
