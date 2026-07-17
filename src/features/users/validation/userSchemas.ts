import { z } from 'zod';
import type { Profile } from '../../../types/auth';

const requiredText = (field: string) => z.string().trim().min(1, `${field} is required.`);
const optionalUuid = z.string().trim().uuid('Enter a valid UUID.').or(z.literal('')).nullable();

export const profileFormSchema = z.object({
  id: z.string().trim().uuid('Auth user ID must be a valid UUID.').or(z.literal('')),
  employee_id: optionalUuid,
  full_name: requiredText('Full name').max(180, 'Full name is too long.'),
  email: z.string().trim().email('Enter a valid email address.').max(220, 'Email is too long.'),
  role: z.enum(['super_admin', 'admin', 'attendance_encoder']),
  assigned_branch: z.string().trim().max(140, 'Assigned branch is too long.').nullable(),
  is_active: z.boolean(),
  must_change_password: z.boolean(),
});

export type ProfileFormValues = z.infer<typeof profileFormSchema>;

export const defaultProfileValues: ProfileFormValues = {
  id: '',
  employee_id: null,
  full_name: '',
  email: '',
  role: 'attendance_encoder',
  assigned_branch: null,
  is_active: true,
  must_change_password: true,
};

export function profileToFormValues(profile: Profile): ProfileFormValues {
  return {
    id: profile.id,
    employee_id: profile.employee_id,
    full_name: profile.full_name,
    email: profile.email,
    role: profile.role,
    assigned_branch: profile.assigned_branch,
    is_active: profile.is_active,
    must_change_password: profile.must_change_password,
  };
}
