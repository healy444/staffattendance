insert into public.system_settings (key, value, description)
values
  ('security.voter_verification_window_minutes', '15'::jsonb, 'Rolling window, in minutes, used by voter verification rate limiting.'),
  ('security.voter_verification_max_failures', '8'::jsonb, 'Maximum failed voter verification attempts allowed in the rolling window.'),
  ('security.session_timeout_minutes', '480'::jsonb, 'Administrative session timeout target in minutes for deployment policy.'),
  ('reports.signature_lines_enabled', 'true'::jsonb, 'Whether exported and print-ready reports should include signature lines.')
on conflict (key) do nothing;

create table if not exists public.voter_verification_attempts (
  id uuid primary key default gen_random_uuid(),
  event_code text not null,
  id_number text not null,
  was_successful boolean not null default false,
  user_agent text null,
  attempted_at timestamptz not null default now()
);

create index if not exists voter_verification_attempts_lookup_idx
on public.voter_verification_attempts (event_code, id_number, attempted_at desc);

alter table public.voter_verification_attempts enable row level security;

create or replace function public.get_numeric_setting(p_key text, p_default numeric)
returns numeric
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (
      select case
        when jsonb_typeof(value) = 'number' then (value #>> '{}')::numeric
        when jsonb_typeof(value) = 'string' and (value #>> '{}') ~ '^[0-9]+(\.[0-9]+)?$' then (value #>> '{}')::numeric
        else null
      end
      from public.system_settings
      where key = p_key
    ),
    p_default
  )
$$;

create or replace function public.record_voter_verification_attempt(
  p_event_code text,
  p_id_number text,
  p_success boolean,
  p_user_agent text default null
)
returns void
language sql
security definer
set search_path = public
as $$
  insert into public.voter_verification_attempts (event_code, id_number, was_successful, user_agent)
  values (upper(trim(p_event_code)), upper(trim(p_id_number)), p_success, p_user_agent)
$$;

create or replace function public.voter_verification_is_rate_limited(
  p_event_code text,
  p_id_number text
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select (
    select count(*)
    from public.voter_verification_attempts
    where event_code = upper(trim(p_event_code))
      and id_number = upper(trim(p_id_number))
      and was_successful = false
      and attempted_at >= now() - make_interval(mins => public.get_numeric_setting('security.voter_verification_window_minutes', 15)::integer)
  ) >= public.get_numeric_setting('security.voter_verification_max_failures', 8)
$$;

grant execute on function public.get_numeric_setting(text, numeric) to authenticated, anon;
grant execute on function public.record_voter_verification_attempt(text, text, boolean, text) to authenticated, anon;
grant execute on function public.voter_verification_is_rate_limited(text, text) to authenticated, anon;

create or replace function public.verify_voter_access(
  p_event_code text,
  p_id_number text,
  p_pin text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_event public.events;
  v_employee public.employees;
  v_credential public.voter_credentials;
  v_categories jsonb;
begin
  if public.voter_verification_is_rate_limited(p_event_code, p_id_number) then
    raise exception 'Too many failed verification attempts. Please try again later.';
  end if;

  select * into v_event
  from public.events
  where event_code = trim(p_event_code)
    and status not in ('cancelled', 'archived');

  if not found then
    perform public.record_voter_verification_attempt(p_event_code, p_id_number, false, null);
    raise exception 'Event is not available for voting.';
  end if;

  select * into v_employee
  from public.employees
  where id_number = trim(p_id_number)
    and status = 'active';

  if not found then
    perform public.record_voter_verification_attempt(p_event_code, p_id_number, false, null);
    raise exception 'Employee is not active or does not exist.';
  end if;

  select * into v_credential
  from public.voter_credentials
  where event_id = v_event.id
    and employee_id = v_employee.id;

  if not found or crypt(p_pin, v_credential.pin_hash) <> v_credential.pin_hash then
    perform public.record_voter_verification_attempt(p_event_code, p_id_number, false, null);
    raise exception 'Invalid voting credentials.';
  end if;

  if v_credential.expires_at is not null and now() > v_credential.expires_at then
    perform public.record_voter_verification_attempt(p_event_code, p_id_number, false, null);
    raise exception 'Voting credential has expired.';
  end if;

  if v_credential.is_one_time and v_credential.used_at is not null then
    perform public.record_voter_verification_attempt(p_event_code, p_id_number, false, null);
    raise exception 'Voting credential has already been used.';
  end if;

  if not public.employee_counted_present(v_event.id, v_employee.id) then
    perform public.record_voter_verification_attempt(p_event_code, p_id_number, false, null);
    raise exception 'Employee is not eligible to vote because event attendance was not recorded.';
  end if;

  select coalesce(jsonb_agg(category_payload order by category_payload->>'category_name'), '[]'::jsonb)
  into v_categories
  from (
    select jsonb_build_object(
      'id', vc.id,
      'category_name', vc.category_name,
      'description', vc.description,
      'category_type', vc.category_type,
      'min_selections', vc.min_selections,
      'max_selections', vc.max_selections,
      'allow_self_voting', vc.allow_self_voting,
      'candidates', coalesce((
        select jsonb_agg(
          jsonb_build_object(
            'id', c.id,
            'display_name', coalesce(c.display_name, e.name),
            'candidate_number', c.candidate_number,
            'description', c.description,
            'employee_name', e.name,
            'position', e.position,
            'bu_branch', e.bu_branch
          )
          order by c.sort_order, coalesce(c.candidate_number, ''), e.name
        )
        from public.voting_category_candidates c
        join public.employees e on e.id = c.employee_id
        where c.voting_category_id = vc.id
          and c.is_active = true
          and e.status = 'active'
          and (vc.allow_self_voting or c.employee_id <> v_employee.id)
          and public.employee_counted_present(v_event.id, c.employee_id)
      ), '[]'::jsonb)
    ) as category_payload
    from public.voting_categories vc
    where vc.event_id = v_event.id
      and vc.status = 'open'
      and now() between vc.opens_at and vc.closes_at
      and not exists (
        select 1
        from public.voting_participation vp
        where vp.voting_category_id = vc.id
          and vp.employee_id = v_employee.id
      )
  ) categories;

  perform public.record_voter_verification_attempt(p_event_code, p_id_number, true, null);

  return jsonb_build_object(
    'event', jsonb_build_object(
      'id', v_event.id,
      'event_code', v_event.event_code,
      'title', v_event.title,
      'venue', v_event.venue,
      'voting_closes_at', v_event.voting_closes_at
    ),
    'employee', jsonb_build_object(
      'id', v_employee.id,
      'id_number', v_employee.id_number,
      'name', v_employee.name,
      'bu_branch', v_employee.bu_branch
    ),
    'categories', v_categories
  );
end;
$$;

grant execute on function public.verify_voter_access(text, text, text) to authenticated, anon;
