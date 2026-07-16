create extension if not exists "pgcrypto";

create type public.app_role as enum ('super_admin', 'admin', 'attendance_encoder');
create type public.employee_status as enum ('active', 'inactive', 'archived');
create type public.event_status as enum ('draft', 'scheduled', 'attendance_open', 'attendance_closed', 'voting_open', 'voting_closed', 'completed', 'cancelled', 'archived');
create type public.attendance_session_status as enum ('draft', 'scheduled', 'open', 'closed', 'cancelled');
create type public.attendance_status as enum ('present', 'late', 'excused', 'absent');
create type public.voting_category_type as enum ('single_choice', 'multiple_choice', 'nomination', 'team_choice');
create type public.voting_category_status as enum ('draft', 'scheduled', 'open', 'closed', 'cancelled');
create type public.tie_breaking_rule as enum ('declare_multiple_winners', 'tie_break_vote', 'runoff_category', 'manual_decision');

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  employee_id uuid null,
  full_name text not null,
  email text not null unique,
  role public.app_role not null default 'attendance_encoder',
  assigned_branch text null,
  is_active boolean not null default true,
  must_change_password boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.employees (
  id uuid primary key default gen_random_uuid(),
  id_number text not null unique,
  name text not null,
  position text not null,
  bu_branch text not null,
  employment_status text not null default 'regular',
  status public.employee_status not null default 'active',
  imported_at timestamptz null,
  import_batch_id uuid null,
  archived_at timestamptz null,
  archived_by uuid null references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles
  add constraint profiles_employee_id_fkey foreign key (employee_id) references public.employees(id);

create table public.employee_import_batches (
  id uuid primary key default gen_random_uuid(),
  file_name text not null,
  file_size_bytes bigint not null default 0,
  imported_by uuid not null references public.profiles(id),
  total_rows integer not null default 0,
  imported_rows integer not null default 0,
  updated_rows integer not null default 0,
  skipped_rows integer not null default 0,
  invalid_rows integer not null default 0,
  failed_rows integer not null default 0,
  import_mode text not null check (import_mode in ('skip_duplicates', 'update_existing', 'new_only')),
  created_at timestamptz not null default now()
);

alter table public.employees
  add constraint employees_import_batch_id_fkey foreign key (import_batch_id) references public.employee_import_batches(id);

create table public.employee_import_errors (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid not null references public.employee_import_batches(id) on delete cascade,
  row_number integer not null,
  raw_data jsonb not null default '{}'::jsonb,
  errors jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create table public.events (
  id uuid primary key default gen_random_uuid(),
  event_code text not null unique,
  title text not null,
  description text null,
  event_type text not null,
  venue text not null,
  event_date date not null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  attendance_opens_at timestamptz null,
  attendance_closes_at timestamptz null,
  voting_opens_at timestamptz null,
  voting_closes_at timestamptz null,
  status public.event_status not null default 'draft',
  presence_rule text not null default 'any_eligibility_session'
    check (presence_rule in ('primary_session', 'any_eligibility_session', 'all_mandatory_sessions')),
  created_by uuid not null references public.profiles(id),
  archived_at timestamptz null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint events_time_check check (ends_at > starts_at),
  constraint events_attendance_window_check check (
    attendance_opens_at is null or attendance_closes_at is null or attendance_closes_at > attendance_opens_at
  ),
  constraint events_voting_window_check check (
    voting_opens_at is null or voting_closes_at is null or voting_closes_at > voting_opens_at
  )
);

create table public.event_eligible_branches (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  bu_branch text not null,
  created_at timestamptz not null default now(),
  unique (event_id, bu_branch)
);

create table public.event_user_assignments (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  assigned_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now(),
  unique (event_id, user_id)
);

create table public.attendance_sessions (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  session_name text not null,
  session_type text not null default 'general_attendance',
  opens_at timestamptz not null,
  closes_at timestamptz not null,
  status public.attendance_session_status not null default 'draft',
  allows_multiple_entries boolean not null default false,
  is_primary boolean not null default false,
  is_eligibility_session boolean not null default true,
  is_mandatory_for_presence boolean not null default false,
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint attendance_sessions_window_check check (closes_at > opens_at)
);

create table public.attendance_session_user_assignments (
  id uuid primary key default gen_random_uuid(),
  attendance_session_id uuid not null references public.attendance_sessions(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  assigned_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now(),
  unique (attendance_session_id, user_id)
);

create table public.attendance_records (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  attendance_session_id uuid not null references public.attendance_sessions(id) on delete cascade,
  employee_id uuid not null references public.employees(id),
  attendance_status public.attendance_status not null default 'present',
  logged_by uuid not null references public.profiles(id),
  logged_at timestamptz not null default now(),
  source_device text null,
  remarks text null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  voided_at timestamptz null,
  voided_by uuid null references public.profiles(id),
  void_reason text null
);

create unique index attendance_records_one_active_record
on public.attendance_records (employee_id, event_id, attendance_session_id)
where voided_at is null;

create table public.attendance_record_history (
  id uuid primary key default gen_random_uuid(),
  attendance_record_id uuid not null references public.attendance_records(id) on delete cascade,
  changed_by uuid not null references public.profiles(id),
  action text not null check (action in ('created', 'updated', 'voided', 'restored')),
  old_values jsonb null,
  new_values jsonb null,
  reason text null,
  created_at timestamptz not null default now()
);

create table public.voting_categories (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  category_name text not null,
  description text null,
  category_type public.voting_category_type not null default 'single_choice',
  min_selections integer not null default 1 check (min_selections >= 0),
  max_selections integer not null default 1 check (max_selections >= 1),
  allow_self_voting boolean not null default false,
  results_visible_while_open boolean not null default false,
  opens_at timestamptz not null,
  closes_at timestamptz not null,
  status public.voting_category_status not null default 'draft',
  tie_breaking_rule public.tie_breaking_rule not null default 'declare_multiple_winners',
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint voting_categories_window_check check (closes_at > opens_at),
  constraint voting_categories_selection_check check (max_selections >= min_selections),
  unique (event_id, category_name)
);

create table public.voting_category_candidates (
  id uuid primary key default gen_random_uuid(),
  voting_category_id uuid not null references public.voting_categories(id) on delete cascade,
  employee_id uuid not null references public.employees(id),
  display_name text null,
  candidate_number text null,
  description text null,
  photo_path text null,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  excluded_reason text null,
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (voting_category_id, employee_id),
  unique (voting_category_id, candidate_number)
);

create table public.voter_credentials (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  employee_id uuid not null references public.employees(id),
  pin_hash text not null,
  access_token_hash text null,
  is_one_time boolean not null default false,
  used_at timestamptz null,
  generated_by uuid not null references public.profiles(id),
  regenerated_at timestamptz null,
  expires_at timestamptz null,
  created_at timestamptz not null default now(),
  unique (event_id, employee_id)
);

create table public.voting_participation (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  voting_category_id uuid not null references public.voting_categories(id) on delete cascade,
  employee_id uuid not null references public.employees(id),
  voting_token uuid not null default gen_random_uuid(),
  completed_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (employee_id, voting_category_id),
  unique (voting_token)
);

create table public.votes (
  id uuid primary key default gen_random_uuid(),
  voting_category_id uuid not null references public.voting_categories(id) on delete cascade,
  voting_participation_id uuid not null references public.voting_participation(id) on delete cascade,
  voting_token uuid not null references public.voting_participation(voting_token),
  candidate_id uuid not null references public.voting_category_candidates(id),
  is_valid boolean not null default true,
  invalidated_at timestamptz null,
  invalidated_by uuid null references public.profiles(id),
  invalidation_reason text null,
  created_at timestamptz not null default now(),
  unique (voting_participation_id, candidate_id)
);

create table public.voting_result_overrides (
  id uuid primary key default gen_random_uuid(),
  voting_category_id uuid not null references public.voting_categories(id) on delete cascade,
  winner_candidate_id uuid null references public.voting_category_candidates(id),
  reason text not null,
  authorized_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now()
);

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid null references public.profiles(id),
  user_name text null,
  action text not null,
  entity_type text not null,
  entity_id uuid null,
  old_values jsonb null,
  new_values jsonb null,
  reason text null,
  ip_address inet null,
  user_agent text null,
  created_at timestamptz not null default now()
);

create table public.system_settings (
  key text primary key,
  value jsonb not null,
  description text null,
  updated_by uuid null references public.profiles(id),
  updated_at timestamptz not null default now()
);

create index employees_name_idx on public.employees using gin (to_tsvector('simple', name));
create index employees_branch_idx on public.employees (bu_branch);
create index events_status_date_idx on public.events (status, event_date);
create index attendance_records_event_session_idx on public.attendance_records (event_id, attendance_session_id);
create index attendance_records_employee_idx on public.attendance_records (employee_id);
create index voting_categories_event_idx on public.voting_categories (event_id);
create index votes_category_idx on public.votes (voting_category_id);
create index audit_logs_entity_idx on public.audit_logs (entity_type, entity_id, created_at desc);

create trigger profiles_set_updated_at before update on public.profiles for each row execute function public.set_updated_at();
create trigger employees_set_updated_at before update on public.employees for each row execute function public.set_updated_at();
create trigger events_set_updated_at before update on public.events for each row execute function public.set_updated_at();
create trigger attendance_sessions_set_updated_at before update on public.attendance_sessions for each row execute function public.set_updated_at();
create trigger attendance_records_set_updated_at before update on public.attendance_records for each row execute function public.set_updated_at();
create trigger voting_categories_set_updated_at before update on public.voting_categories for each row execute function public.set_updated_at();
create trigger voting_category_candidates_set_updated_at before update on public.voting_category_candidates for each row execute function public.set_updated_at();

create or replace function public.current_profile_role()
returns public.app_role
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid() and is_active = true
$$;

create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.current_profile_role() = 'super_admin'
$$;

create or replace function public.is_admin_or_super_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.current_profile_role() in ('admin', 'super_admin')
$$;

create or replace function public.is_active_profile()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.profiles where id = auth.uid() and is_active = true)
$$;

create or replace function public.user_assigned_to_attendance_session(session_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.attendance_session_user_assignments
    where attendance_session_id = session_id
      and user_id = auth.uid()
  )
  or exists (
    select 1
    from public.attendance_sessions s
    join public.event_user_assignments a on a.event_id = s.event_id
    where s.id = session_id
      and a.user_id = auth.uid()
  )
$$;

create or replace function public.employee_counted_present(p_event_id uuid, p_employee_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.attendance_records ar
    join public.attendance_sessions s on s.id = ar.attendance_session_id
    where ar.event_id = p_event_id
      and ar.employee_id = p_employee_id
      and ar.voided_at is null
      and ar.attendance_status in ('present', 'late')
      and s.is_eligibility_session = true
  )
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

create or replace function public.void_attendance_record(
  p_attendance_record_id uuid,
  p_reason text
)
returns public.attendance_records
language plpgsql
security definer
set search_path = public
as $$
declare
  v_old public.attendance_records;
  v_new public.attendance_records;
  v_session public.attendance_sessions;
begin
  if p_reason is null or length(trim(p_reason)) = 0 then
    raise exception 'Void reason is required.';
  end if;

  select * into v_old from public.attendance_records where id = p_attendance_record_id and voided_at is null;
  if not found then
    raise exception 'Active attendance record not found.';
  end if;

  select * into v_session from public.attendance_sessions where id = v_old.attendance_session_id;
  if v_session.status <> 'open' or now() > v_session.closes_at then
    raise exception 'Attendance corrections are allowed only while the session is open.';
  end if;

  if not public.is_admin_or_super_admin() and not public.user_assigned_to_attendance_session(v_session.id) then
    raise exception 'User is not authorized to void this record.';
  end if;

  update public.attendance_records
  set voided_at = now(), voided_by = auth.uid(), void_reason = p_reason
  where id = p_attendance_record_id
  returning * into v_new;

  insert into public.attendance_record_history (
    attendance_record_id,
    changed_by,
    action,
    old_values,
    new_values,
    reason
  )
  values (v_new.id, auth.uid(), 'voided', to_jsonb(v_old), to_jsonb(v_new), p_reason);

  return v_new;
end;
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

  select * into v_category from public.voting_categories where id = p_voting_category_id;
  v_selection_count := coalesce(array_length(p_candidate_ids, 1), 0);

  if v_selection_count < v_category.min_selections or v_selection_count > v_category.max_selections then
    raise exception 'Invalid number of selected candidates.';
  end if;

  insert into public.voting_participation (event_id, voting_category_id, employee_id)
  values (p_event_id, p_voting_category_id, p_employee_id)
  returning * into v_participation;

  foreach v_candidate_id in array p_candidate_ids loop
    if not exists (
      select 1
      from public.voting_category_candidates c
      where c.id = v_candidate_id
        and c.voting_category_id = p_voting_category_id
        and c.is_active = true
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

create view public.event_attendance_summary as
select
  e.id as event_id,
  e.title as event_title,
  count(distinct emp.id) filter (where emp.status = 'active') as total_active_employees,
  count(distinct ar.employee_id) filter (where ar.voided_at is null and ar.attendance_status in ('present', 'late')) as counted_present,
  count(distinct ar.employee_id) filter (where ar.voided_at is null and ar.attendance_status = 'late') as late_count,
  count(distinct ar.employee_id) filter (where ar.voided_at is null and ar.attendance_status = 'excused') as excused_count
from public.events e
cross join public.employees emp
left join public.attendance_records ar on ar.event_id = e.id and ar.employee_id = emp.id
group by e.id, e.title;

alter table public.profiles enable row level security;
alter table public.employees enable row level security;
alter table public.employee_import_batches enable row level security;
alter table public.employee_import_errors enable row level security;
alter table public.events enable row level security;
alter table public.event_eligible_branches enable row level security;
alter table public.event_user_assignments enable row level security;
alter table public.attendance_sessions enable row level security;
alter table public.attendance_session_user_assignments enable row level security;
alter table public.attendance_records enable row level security;
alter table public.attendance_record_history enable row level security;
alter table public.voting_categories enable row level security;
alter table public.voting_category_candidates enable row level security;
alter table public.voter_credentials enable row level security;
alter table public.voting_participation enable row level security;
alter table public.votes enable row level security;
alter table public.voting_result_overrides enable row level security;
alter table public.audit_logs enable row level security;
alter table public.system_settings enable row level security;

create policy "profiles can read own profile"
on public.profiles for select
using (id = auth.uid() or public.is_admin_or_super_admin());

create policy "super admins manage profiles"
on public.profiles for all
using (public.is_super_admin())
with check (public.is_super_admin());

create policy "admins read employees"
on public.employees for select
using (public.is_active_profile());

create policy "admins manage employees"
on public.employees for all
using (public.is_admin_or_super_admin())
with check (public.is_admin_or_super_admin());

create policy "admins manage import batches"
on public.employee_import_batches for all
using (public.is_admin_or_super_admin())
with check (public.is_admin_or_super_admin());

create policy "admins manage import errors"
on public.employee_import_errors for all
using (public.is_admin_or_super_admin())
with check (public.is_admin_or_super_admin());

create policy "active users read assigned or managed events"
on public.events for select
using (
  public.is_admin_or_super_admin()
  or exists (select 1 from public.event_user_assignments a where a.event_id = id and a.user_id = auth.uid())
);

create policy "admins manage events"
on public.events for all
using (public.is_admin_or_super_admin())
with check (public.is_admin_or_super_admin());

create policy "admins manage event branches"
on public.event_eligible_branches for all
using (public.is_admin_or_super_admin())
with check (public.is_admin_or_super_admin());

create policy "admins manage event assignments"
on public.event_user_assignments for all
using (public.is_admin_or_super_admin())
with check (public.is_admin_or_super_admin());

create policy "active users read assigned attendance sessions"
on public.attendance_sessions for select
using (
  public.is_admin_or_super_admin()
  or public.user_assigned_to_attendance_session(id)
);

create policy "admins manage attendance sessions"
on public.attendance_sessions for all
using (public.is_admin_or_super_admin())
with check (public.is_admin_or_super_admin());

create policy "admins manage session assignments"
on public.attendance_session_user_assignments for all
using (public.is_admin_or_super_admin())
with check (public.is_admin_or_super_admin());

create policy "active users read relevant attendance records"
on public.attendance_records for select
using (
  public.is_admin_or_super_admin()
  or public.user_assigned_to_attendance_session(attendance_session_id)
);

create policy "attendance records inserted through rpc"
on public.attendance_records for insert
with check (
  public.is_admin_or_super_admin()
  or public.user_assigned_to_attendance_session(attendance_session_id)
);

create policy "attendance records updated by authorized users"
on public.attendance_records for update
using (
  public.is_admin_or_super_admin()
  or public.user_assigned_to_attendance_session(attendance_session_id)
)
with check (
  public.is_admin_or_super_admin()
  or public.user_assigned_to_attendance_session(attendance_session_id)
);

create policy "attendance history read by admins and assigned encoders"
on public.attendance_record_history for select
using (
  public.is_admin_or_super_admin()
  or exists (
    select 1 from public.attendance_records ar
    where ar.id = attendance_record_id
      and public.user_assigned_to_attendance_session(ar.attendance_session_id)
  )
);

create policy "admins manage voting setup"
on public.voting_categories for all
using (public.is_admin_or_super_admin())
with check (public.is_admin_or_super_admin());

create policy "admins manage candidates"
on public.voting_category_candidates for all
using (public.is_admin_or_super_admin())
with check (public.is_admin_or_super_admin());

create policy "admins manage voter credentials"
on public.voter_credentials for all
using (public.is_admin_or_super_admin())
with check (public.is_admin_or_super_admin());

create policy "admins read participation"
on public.voting_participation for select
using (public.is_admin_or_super_admin());

create policy "admins read aggregated vote records"
on public.votes for select
using (public.is_admin_or_super_admin());

create policy "super admins manage result overrides"
on public.voting_result_overrides for all
using (public.is_super_admin())
with check (public.is_super_admin());

create policy "admins read audit logs"
on public.audit_logs for select
using (public.is_admin_or_super_admin());

create policy "system settings readable by admins"
on public.system_settings for select
using (public.is_admin_or_super_admin());

create policy "super admins manage system settings"
on public.system_settings for all
using (public.is_super_admin())
with check (public.is_super_admin());

insert into public.system_settings (key, value, description)
values
  ('attendance.late_counts_as_present', 'true'::jsonb, 'Whether late attendance counts as present in dashboard metrics.'),
  ('business.timezone', '"Asia/Manila"'::jsonb, 'Business timezone used for display and operating rules.');
