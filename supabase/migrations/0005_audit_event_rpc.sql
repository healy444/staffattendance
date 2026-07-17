create or replace function public.log_audit_event(
  p_action text,
  p_entity_type text,
  p_entity_id uuid default null,
  p_old_values jsonb default null,
  p_new_values jsonb default null,
  p_reason text default null,
  p_user_agent text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_profile public.profiles;
  v_audit_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Authentication is required for audit logging.';
  end if;

  select * into v_profile
  from public.profiles
  where id = auth.uid()
    and is_active = true;

  if not found then
    raise exception 'Active profile is required for audit logging.';
  end if;

  insert into public.audit_logs (
    user_id,
    user_name,
    action,
    entity_type,
    entity_id,
    old_values,
    new_values,
    reason,
    user_agent
  )
  values (
    v_profile.id,
    v_profile.full_name,
    p_action,
    p_entity_type,
    p_entity_id,
    p_old_values,
    p_new_values,
    p_reason,
    p_user_agent
  )
  returning id into v_audit_id;

  return v_audit_id;
end;
$$;

grant execute on function public.log_audit_event(text, text, uuid, jsonb, jsonb, text, text) to authenticated;
