export type AppRole = 'super_admin' | 'admin' | 'attendance_encoder';

export interface Profile {
  [key: string]: unknown;
  id: string;
  employee_id: string | null;
  full_name: string;
  email: string;
  role: AppRole;
  assigned_branch: string | null;
  is_active: boolean;
  must_change_password: boolean;
  created_at: string;
  updated_at: string;
}

export interface ProfileFilters {
  search?: string;
  role?: AppRole | 'all';
  active?: 'all' | 'active' | 'inactive';
  page?: number;
  pageSize?: number;
}

export interface ProfileListResult {
  data: Profile[];
  count: number;
}
