import { supabase } from '../../../lib/supabase';
import type { ProfileFilters, ProfileListResult } from '../../../types/auth';
import type { ProfileFormValues } from '../validation/userSchemas';

function profilePayload(values: ProfileFormValues) {
  return {
    employee_id: values.employee_id || null,
    full_name: values.full_name,
    email: values.email,
    role: values.role,
    assigned_branch: values.assigned_branch || null,
    is_active: values.is_active,
    must_change_password: values.must_change_password,
  };
}

export async function listProfiles(filters: ProfileFilters): Promise<ProfileListResult> {
  const page = filters.page ?? 1;
  const pageSize = filters.pageSize ?? 10;
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let query = supabase.from('profiles').select('*', { count: 'exact' });

  if (filters.search?.trim()) {
    const search = filters.search.trim().replaceAll('%', '\\%').replaceAll('_', '\\_');
    query = query.or(`full_name.ilike.%${search}%,email.ilike.%${search}%,assigned_branch.ilike.%${search}%`);
  }

  if (filters.role && filters.role !== 'all') {
    query = query.eq('role', filters.role);
  }

  if (filters.active === 'active') {
    query = query.eq('is_active', true);
  }

  if (filters.active === 'inactive') {
    query = query.eq('is_active', false);
  }

  const { data, error, count } = await query.order('full_name', { ascending: true }).range(from, to);

  if (error) {
    throw new Error(error.message);
  }

  return { data: data ?? [], count: count ?? 0 };
}

export async function createProfile(values: ProfileFormValues) {
  if (!values.id) {
    const { data, error } = await supabase.functions.invoke('invite-user', {
      body: profilePayload(values),
    });

    if (error) {
      throw new Error(error.message);
    }

    return data?.profile;
  }

  const { data, error } = await supabase
    .from('profiles')
    .insert({ id: values.id, ...profilePayload(values) })
    .select('*')
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return data;
}

export async function updateProfile(id: string, values: ProfileFormValues) {
  const { data, error } = await supabase.from('profiles').update(profilePayload(values)).eq('id', id).select('*').single();

  if (error) {
    throw new Error(error.message);
  }

  return data;
}
