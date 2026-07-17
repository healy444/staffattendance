create or replace function public.employee_counted_present(p_event_id uuid, p_employee_id uuid)
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_presence_rule text;
  v_mandatory_count integer;
  v_present_mandatory_count integer;
begin
  select presence_rule into v_presence_rule
  from public.events
  where id = p_event_id;

  if v_presence_rule = 'primary_session' then
    return exists (
      select 1
      from public.attendance_records ar
      join public.attendance_sessions s on s.id = ar.attendance_session_id
      where ar.event_id = p_event_id
        and ar.employee_id = p_employee_id
        and ar.voided_at is null
        and ar.attendance_status in ('present', 'late')
        and s.is_primary = true
    );
  end if;

  if v_presence_rule = 'all_mandatory_sessions' then
    select count(*) into v_mandatory_count
    from public.attendance_sessions
    where event_id = p_event_id
      and is_mandatory_for_presence = true
      and status <> 'cancelled';

    if v_mandatory_count = 0 then
      return exists (
        select 1
        from public.attendance_records ar
        join public.attendance_sessions s on s.id = ar.attendance_session_id
        where ar.event_id = p_event_id
          and ar.employee_id = p_employee_id
          and ar.voided_at is null
          and ar.attendance_status in ('present', 'late')
          and s.is_eligibility_session = true
      );
    end if;

    select count(distinct s.id) into v_present_mandatory_count
    from public.attendance_sessions s
    join public.attendance_records ar on ar.attendance_session_id = s.id
    where s.event_id = p_event_id
      and s.is_mandatory_for_presence = true
      and s.status <> 'cancelled'
      and ar.employee_id = p_employee_id
      and ar.voided_at is null
      and ar.attendance_status in ('present', 'late');

    return v_present_mandatory_count = v_mandatory_count;
  end if;

  return exists (
    select 1
    from public.attendance_records ar
    join public.attendance_sessions s on s.id = ar.attendance_session_id
    where ar.event_id = p_event_id
      and ar.employee_id = p_employee_id
      and ar.voided_at is null
      and ar.attendance_status in ('present', 'late')
      and s.is_eligibility_session = true
  );
end;
$$;

create or replace function public.generate_event_voting_pins(
  p_event_id uuid,
  p_one_time boolean default false
)
returns table (
  employee_id uuid,
  id_number text,
  employee_name text,
  voting_pin text
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_employee public.employees;
  v_pin text;
begin
  if not public.is_admin_or_super_admin() then
    raise exception 'Only administrators can generate voting PINs.';
  end if;

  for v_employee in
    select *
    from public.employees e
    where e.status = 'active'
      and public.employee_counted_present(p_event_id, e.id)
    order by e.name
  loop
    v_pin := lpad(floor(random() * 1000000)::integer::text, 6, '0');

    insert into public.voter_credentials (
      event_id,
      employee_id,
      pin_hash,
      is_one_time,
      used_at,
      generated_by,
      regenerated_at
    )
    values (
      p_event_id,
      v_employee.id,
      crypt(v_pin, gen_salt('bf')),
      p_one_time,
      null,
      auth.uid(),
      now()
    )
    on conflict (event_id, employee_id)
    do update set
      pin_hash = excluded.pin_hash,
      is_one_time = excluded.is_one_time,
      used_at = null,
      generated_by = excluded.generated_by,
      regenerated_at = now();

    employee_id := v_employee.id;
    id_number := v_employee.id_number;
    employee_name := v_employee.name;
    voting_pin := v_pin;
    return next;
  end loop;
end;
$$;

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
  select * into v_event
  from public.events
  where event_code = trim(p_event_code)
    and status not in ('cancelled', 'archived');

  if not found then
    raise exception 'Event is not available for voting.';
  end if;

  select * into v_employee
  from public.employees
  where id_number = trim(p_id_number)
    and status = 'active';

  if not found then
    raise exception 'Employee is not active or does not exist.';
  end if;

  select * into v_credential
  from public.voter_credentials
  where event_id = v_event.id
    and employee_id = v_employee.id;

  if not found or crypt(p_pin, v_credential.pin_hash) <> v_credential.pin_hash then
    raise exception 'Invalid voting credentials.';
  end if;

  if v_credential.expires_at is not null and now() > v_credential.expires_at then
    raise exception 'Voting credential has expired.';
  end if;

  if v_credential.is_one_time and v_credential.used_at is not null then
    raise exception 'Voting credential has already been used.';
  end if;

  if not public.employee_counted_present(v_event.id, v_employee.id) then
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

create or replace function public.submit_vote(
  p_event_id uuid,
  p_voting_category_id uuid,
  p_employee_id uuid,
  p_candidate_ids uuid[]
)
returns public.voting_participation
language plpgsql
security definer
set search_path = public
as $$
declare
  v_category public.voting_categories;
  v_participation public.voting_participation;
  v_candidate_id uuid;
  v_selection_count integer;
begin
  if not public.check_voting_eligibility(p_event_id, p_voting_category_id, p_employee_id) then
    raise exception 'Employee is not eligible to vote in this category.';
  end if;

  select * into v_category from public.voting_categories where id = p_voting_category_id and event_id = p_event_id;
  v_selection_count := coalesce(array_length(p_candidate_ids, 1), 0);

  if v_selection_count < v_category.min_selections or v_selection_count > v_category.max_selections then
    raise exception 'Invalid number of selected candidates.';
  end if;

  if v_selection_count <> (select count(distinct selected.candidate_id) from unnest(p_candidate_ids) as selected(candidate_id)) then
    raise exception 'Duplicate candidate selections are not allowed.';
  end if;

  insert into public.voting_participation (event_id, voting_category_id, employee_id)
  values (p_event_id, p_voting_category_id, p_employee_id)
  returning * into v_participation;

  foreach v_candidate_id in array p_candidate_ids loop
    if not exists (
      select 1
      from public.voting_category_candidates c
      join public.employees e on e.id = c.employee_id
      where c.id = v_candidate_id
        and c.voting_category_id = p_voting_category_id
        and c.is_active = true
        and e.status = 'active'
        and public.employee_counted_present(p_event_id, c.employee_id)
    ) then
      raise exception 'Selected candidate is not eligible.';
    end if;

    if not v_category.allow_self_voting and exists (
      select 1 from public.voting_category_candidates c
      where c.id = v_candidate_id and c.employee_id = p_employee_id
    ) then
      raise exception 'Self-voting is not allowed for this category.';
    end if;

    insert into public.votes (
      voting_category_id,
      voting_participation_id,
      voting_token,
      candidate_id
    )
    values (
      p_voting_category_id,
      v_participation.id,
      v_participation.voting_token,
      v_candidate_id
    );
  end loop;

  return v_participation;
end;
$$;

create or replace function public.submit_public_vote(
  p_event_code text,
  p_id_number text,
  p_pin text,
  p_voting_category_id uuid,
  p_candidate_ids uuid[]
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
  v_participation public.voting_participation;
begin
  select * into v_event
  from public.events
  where event_code = trim(p_event_code)
    and status not in ('cancelled', 'archived');

  if not found then
    raise exception 'Event is not available for voting.';
  end if;

  select * into v_employee
  from public.employees
  where id_number = trim(p_id_number)
    and status = 'active';

  if not found then
    raise exception 'Employee is not active or does not exist.';
  end if;

  select * into v_credential
  from public.voter_credentials
  where event_id = v_event.id
    and employee_id = v_employee.id;

  if not found or crypt(p_pin, v_credential.pin_hash) <> v_credential.pin_hash then
    raise exception 'Invalid voting credentials.';
  end if;

  if v_credential.expires_at is not null and now() > v_credential.expires_at then
    raise exception 'Voting credential has expired.';
  end if;

  if v_credential.is_one_time and v_credential.used_at is not null then
    raise exception 'Voting credential has already been used.';
  end if;

  if not exists (
    select 1
    from public.voting_categories vc
    where vc.id = p_voting_category_id
      and vc.event_id = v_event.id
  ) then
    raise exception 'Voting category does not belong to this event.';
  end if;

  v_participation := public.submit_vote(v_event.id, p_voting_category_id, v_employee.id, p_candidate_ids);

  if v_credential.is_one_time then
    update public.voter_credentials
    set used_at = now()
    where id = v_credential.id;
  end if;

  return jsonb_build_object(
    'participation_id', v_participation.id,
    'completed_at', v_participation.completed_at
  );
end;
$$;

grant execute on function public.employee_counted_present(uuid, uuid) to authenticated, anon;
grant execute on function public.generate_event_voting_pins(uuid, boolean) to authenticated;
grant execute on function public.verify_voter_access(text, text, text) to authenticated, anon;
grant execute on function public.submit_vote(uuid, uuid, uuid, uuid[]) to authenticated;
grant execute on function public.submit_public_vote(text, text, text, uuid, uuid[]) to authenticated, anon;
