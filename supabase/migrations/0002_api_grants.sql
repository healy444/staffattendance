grant usage on schema public to authenticated;

grant select, insert, update, delete on table public.profiles to authenticated;
grant select, insert, update, delete on table public.employees to authenticated;
grant select, insert, update, delete on table public.employee_import_batches to authenticated;
grant select, insert, update, delete on table public.employee_import_errors to authenticated;
grant select, insert, update, delete on table public.events to authenticated;
grant select, insert, update, delete on table public.event_eligible_branches to authenticated;
grant select, insert, update, delete on table public.event_user_assignments to authenticated;
grant select, insert, update, delete on table public.attendance_sessions to authenticated;
grant select, insert, update, delete on table public.attendance_session_user_assignments to authenticated;
grant select, insert, update, delete on table public.attendance_records to authenticated;
grant select, insert, update, delete on table public.attendance_record_history to authenticated;
grant select, insert, update, delete on table public.voting_categories to authenticated;
grant select, insert, update, delete on table public.voting_category_candidates to authenticated;
grant select, insert, update, delete on table public.voter_credentials to authenticated;
grant select, insert, update, delete on table public.voting_participation to authenticated;
grant select, insert, update, delete on table public.votes to authenticated;
grant select, insert, update, delete on table public.voting_result_overrides to authenticated;
grant select, insert, update, delete on table public.audit_logs to authenticated;
grant select, insert, update, delete on table public.system_settings to authenticated;

grant select on table public.event_attendance_summary to authenticated;

grant execute on function public.current_profile_role() to authenticated;
grant execute on function public.is_super_admin() to authenticated;
grant execute on function public.is_admin_or_super_admin() to authenticated;
grant execute on function public.is_active_profile() to authenticated;
grant execute on function public.user_assigned_to_attendance_session(uuid) to authenticated;
grant execute on function public.employee_counted_present(uuid, uuid) to authenticated;
grant execute on function public.mark_employee_attendance(uuid, uuid, public.attendance_status, text, text) to authenticated;
grant execute on function public.void_attendance_record(uuid, text) to authenticated;
grant execute on function public.check_voting_eligibility(uuid, uuid, uuid) to authenticated;
grant execute on function public.submit_vote(uuid, uuid, uuid, uuid[]) to authenticated;
