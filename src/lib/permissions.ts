import type { AppRole } from '../types/auth';

const roleRank: Record<AppRole, number> = {
  attendance_encoder: 1,
  admin: 2,
  super_admin: 3,
};

export function hasRoleAtLeast(currentRole: AppRole | null | undefined, requiredRole: AppRole) {
  if (!currentRole) return false;
  return roleRank[currentRole] >= roleRank[requiredRole];
}

export function canAccessAdminModule(role: AppRole | null | undefined) {
  return role === 'admin' || role === 'super_admin';
}
