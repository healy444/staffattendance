create or replace function public.get_event_attendance_summary(p_event_id uuid)
returns table (
  event_id uuid,
  total_employees bigint,
  total_eligible_employees bigint,
  total_present bigint,
  total_late bigint,
  total_excused bigint,
  total_absent bigint,
  attendance_rate numeric,
  attendance_sessions_count bigint,
  attendance_encoders_count bigint,
  last_attendance_recorded timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  with active_employees as (
    select id
    from public.employees
    where status = 'active'
  ),
  current_records as (
    select distinct on (ar.employee_id)
      ar.employee_id,
      ar.attendance_status,
      ar.logged_by,
      ar.logged_at
    from public.attendance_records ar
    join public.attendance_sessions s on s.id = ar.attendance_session_id
    where ar.event_id = p_event_id
      and ar.voided_at is null
      and s.is_eligibility_session = true
    order by ar.employee_id, ar.logged_at desc
  ),
  counts as (
    select
      count(ae.id)::bigint as total_eligible,
      count(cr.employee_id) filter (where cr.attendance_status in ('present', 'late'))::bigint as present_count,
      count(cr.employee_id) filter (where cr.attendance_status = 'late')::bigint as late_count,
      count(cr.employee_id) filter (where cr.attendance_status = 'excused')::bigint as excused_count,
      count(distinct cr.logged_by)::bigint as encoder_count,
      max(cr.logged_at) as last_recorded
    from active_employees ae
    left join current_records cr on cr.employee_id = ae.id
  )
  select
    p_event_id,
    (select count(*)::bigint from public.employees),
    counts.total_eligible,
    counts.present_count,
    counts.late_count,
    counts.excused_count,
    greatest(counts.total_eligible - counts.present_count, 0)::bigint,
    case
      when counts.total_eligible = 0 then 0
      else round((counts.present_count::numeric / counts.total_eligible::numeric) * 100, 2)
    end,
    (select count(*)::bigint from public.attendance_sessions where attendance_sessions.event_id = p_event_id),
    counts.encoder_count,
    counts.last_recorded
  from counts
$$;

create or replace function public.get_event_attendance_by_branch(p_event_id uuid)
returns table (
  bu_branch text,
  total_eligible bigint,
  present_count bigint,
  late_count bigint,
  excused_count bigint,
  absent_count bigint,
  attendance_rate numeric
)
language sql
stable
security definer
set search_path = public
as $$
  with active_employees as (
    select id, bu_branch
    from public.employees
    where status = 'active'
  ),
  current_records as (
    select distinct on (ar.employee_id)
      ar.employee_id,
      ar.attendance_status
    from public.attendance_records ar
    join public.attendance_sessions s on s.id = ar.attendance_session_id
    where ar.event_id = p_event_id
      and ar.voided_at is null
      and s.is_eligibility_session = true
    order by ar.employee_id, ar.logged_at desc
  ),
  branch_counts as (
    select
      ae.bu_branch,
      count(ae.id)::bigint as total_eligible,
      count(cr.employee_id) filter (where cr.attendance_status in ('present', 'late'))::bigint as present_count,
      count(cr.employee_id) filter (where cr.attendance_status = 'late')::bigint as late_count,
      count(cr.employee_id) filter (where cr.attendance_status = 'excused')::bigint as excused_count
    from active_employees ae
    left join current_records cr on cr.employee_id = ae.id
    group by ae.bu_branch
  )
  select
    branch_counts.bu_branch,
    branch_counts.total_eligible,
    branch_counts.present_count,
    branch_counts.late_count,
    branch_counts.excused_count,
    greatest(branch_counts.total_eligible - branch_counts.present_count, 0)::bigint,
    case
      when branch_counts.total_eligible = 0 then 0
      else round((branch_counts.present_count::numeric / branch_counts.total_eligible::numeric) * 100, 2)
    end
  from branch_counts
  order by branch_counts.bu_branch
$$;

grant execute on function public.get_event_attendance_summary(uuid) to authenticated;
grant execute on function public.get_event_attendance_by_branch(uuid) to authenticated;
