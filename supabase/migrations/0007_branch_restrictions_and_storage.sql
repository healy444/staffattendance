create or replace function public.event_employee_branch_allowed(
  p_event_id uuid,
  p_employee_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    not exists (
      select 1 from public.event_eligible_branches b where b.event_id = p_event_id
    )
    or exists (
      select 1
      from public.event_eligible_branches b
      join public.employees e on e.id = p_employee_id
      where b.event_id = p_event_id
        and b.bu_branch = e.bu_branch
    )
$$;

create or replace function public.check_voting_eligibility(
  p_event_id uuid,
  p_voting_category_id uuid,
  p_employee_id uuid
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_category public.voting_categories;
begin
  select * into v_category
  from public.voting_categories
  where id = p_voting_category_id and event_id = p_event_id;

  if not found then
    return false;
  end if;

  if v_category.status <> 'open' or now() < v_category.opens_at or now() > v_category.closes_at then
    return false;
  end if;

  if not exists (select 1 from public.employees where id = p_employee_id and status = 'active') then
    return false;
  end if;

  if not public.event_employee_branch_allowed(p_event_id, p_employee_id) then
    return false;
  end if;

  if not public.employee_counted_present(p_event_id, p_employee_id) then
    return false;
  end if;

  if exists (
    select 1 from public.voting_participation
    where voting_category_id = p_voting_category_id and employee_id = p_employee_id
  ) then
    return false;
  end if;

  return true;
end;
$$;

create or replace function public.mark_employee_attendance(
  p_attendance_session_id uuid,
  p_employee_id uuid,
  p_status public.attendance_status default 'present',
  p_remarks text default null,
  p_source_device text default null
)
returns public.attendance_records
language plpgsql
security definer
set search_path = public
as $$
declare
  v_session public.attendance_sessions;
  v_event public.events;
  v_employee public.employees;
  v_record public.attendance_records;
begin
  if not public.is_active_profile() then
    raise exception 'Inactive or unauthenticated user.';
  end if;

  select * into v_session from public.attendance_sessions where id = p_attendance_session_id;
  if not found then
    raise exception 'Attendance session not found.';
  end if;

  select * into v_event from public.events where id = v_session.event_id;
  if v_event.status in ('cancelled', 'archived') then
    raise exception 'Event is not available for attendance.';
  end if;

  if v_session.status <> 'open' or now() < v_session.opens_at or now() > v_session.closes_at then
    raise exception 'Attendance session is not open.';
  end if;

  if not public.is_admin_or_super_admin() and not public.user_assigned_to_attendance_session(p_attendance_session_id) then
    raise exception 'User is not assigned to this attendance session.';
  end if;

  select * into v_employee from public.employees where id = p_employee_id and status = 'active';
  if not found then
    raise exception 'Employee is not active or does not exist.';
  end if;

  if not public.event_employee_branch_allowed(v_session.event_id, p_employee_id) then
    raise exception 'Employee branch is not eligible for this event.';
  end if;

  insert into public.attendance_records (
    event_id,
    attendance_session_id,
    employee_id,
    attendance_status,
    logged_by,
    source_device,
    remarks
  )
  values (
    v_session.event_id,
    p_attendance_session_id,
    p_employee_id,
    p_status,
    auth.uid(),
    p_source_device,
    p_remarks
  )
  returning * into v_record;

  insert into public.attendance_record_history (
    attendance_record_id,
    changed_by,
    action,
    new_values
  )
  values (v_record.id, auth.uid(), 'created', to_jsonb(v_record));

  return v_record;
exception
  when unique_violation then
    raise exception 'Employee already has an active attendance record for this session.';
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
        and public.event_employee_branch_allowed(p_event_id, c.employee_id)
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

  if not public.event_employee_branch_allowed(v_event.id, v_employee.id) then
    perform public.record_voter_verification_attempt(p_event_code, p_id_number, false, null);
    raise exception 'Employee branch is not eligible for this event.';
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
            'photo_path', c.photo_path,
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
          and public.event_employee_branch_allowed(v_event.id, c.employee_id)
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

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'candidate-photos',
  'candidate-photos',
  true,
  5242880,
  array['image/png', 'image/jpeg', 'image/webp']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy "admins manage candidate photos"
on storage.objects for all
using (
  bucket_id = 'candidate-photos'
  and public.is_admin_or_super_admin()
)
with check (
  bucket_id = 'candidate-photos'
  and public.is_admin_or_super_admin()
);

create policy "public reads candidate photos"
on storage.objects for select
using (bucket_id = 'candidate-photos');

grant execute on function public.event_employee_branch_allowed(uuid, uuid) to authenticated, anon;
