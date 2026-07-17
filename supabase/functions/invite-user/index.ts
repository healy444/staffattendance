import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.53.0';

type AppRole = 'super_admin' | 'admin' | 'attendance_encoder';

interface InviteUserPayload {
  employee_id?: string | null;
  full_name: string;
  email: string;
  role: AppRole;
  assigned_branch?: string | null;
  is_active?: boolean;
  must_change_password?: boolean;
}

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (request.method !== 'POST') {
    return json({ error: 'Method not allowed.' }, 405);
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

  if (!supabaseUrl || !anonKey || !serviceRoleKey) {
    return json({ error: 'Supabase Edge Function secrets are not configured.' }, 500);
  }

  const authorization = request.headers.get('Authorization');
  if (!authorization) {
    return json({ error: 'Authorization is required.' }, 401);
  }

  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authorization } },
  });
  const adminClient = createClient(supabaseUrl, serviceRoleKey);

  const {
    data: { user },
    error: userError,
  } = await userClient.auth.getUser();

  if (userError || !user) {
    return json({ error: 'Invalid authenticated user.' }, 401);
  }

  const { data: callerProfile, error: callerError } = await userClient
    .from('profiles')
    .select('id, role, is_active')
    .eq('id', user.id)
    .single();

  if (callerError || callerProfile?.role !== 'super_admin' || callerProfile.is_active !== true) {
    return json({ error: 'Only active Super Admins can invite users.' }, 403);
  }

  const payload = (await request.json()) as InviteUserPayload;
  const validationError = validatePayload(payload);
  if (validationError) {
    return json({ error: validationError }, 400);
  }

  const { data: inviteData, error: inviteError } = await adminClient.auth.admin.inviteUserByEmail(payload.email, {
    data: { full_name: payload.full_name, role: payload.role },
  });

  if (inviteError || !inviteData.user) {
    return json({ error: inviteError?.message ?? 'Unable to invite user.' }, 400);
  }

  const { data: profile, error: profileError } = await adminClient
    .from('profiles')
    .upsert({
      id: inviteData.user.id,
      employee_id: payload.employee_id || null,
      full_name: payload.full_name,
      email: payload.email,
      role: payload.role,
      assigned_branch: payload.assigned_branch || null,
      is_active: payload.is_active ?? true,
      must_change_password: payload.must_change_password ?? true,
    })
    .select('*')
    .single();

  if (profileError) {
    return json({ error: profileError.message }, 400);
  }

  await adminClient.from('audit_logs').insert({
    user_id: callerProfile.id,
    action: 'user_creation',
    entity_type: 'profile',
    entity_id: profile.id,
    new_values: {
      email: profile.email,
      role: profile.role,
      is_active: profile.is_active,
      must_change_password: profile.must_change_password,
    },
    reason: 'User invited through invite-user Edge Function.',
  });

  return json({ profile });
});

function validatePayload(payload: InviteUserPayload) {
  if (!payload.full_name?.trim()) return 'Full name is required.';
  if (!payload.email?.trim() || !payload.email.includes('@')) return 'A valid email is required.';
  if (!['super_admin', 'admin', 'attendance_encoder'].includes(payload.role)) return 'A valid role is required.';
  return null;
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}
