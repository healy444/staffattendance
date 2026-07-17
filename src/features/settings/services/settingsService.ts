import { supabase } from '../../../lib/supabase';
import type { SystemSetting } from '../../../types/settings';

export async function listSystemSettings(): Promise<SystemSetting[]> {
  const { data, error } = await supabase.from('system_settings').select('*').order('key', { ascending: true });

  if (error) {
    throw new Error(error.message);
  }

  return data ?? [];
}

export async function updateSystemSetting(input: {
  key: string;
  value: unknown;
  description: string;
  userId: string;
}) {
  const { data, error } = await supabase
    .from('system_settings')
    .upsert({
      key: input.key,
      value: input.value,
      description: input.description,
      updated_by: input.userId,
      updated_at: new Date().toISOString(),
    })
    .select('*')
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return data;
}
