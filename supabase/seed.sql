-- Development seed data.
-- Create matching Supabase Auth users first, then replace the UUID values below with their auth.users IDs.

insert into public.profiles (id, full_name, email, role, is_active, must_change_password)
values
  ('00000000-0000-0000-0000-000000000001', 'Development Super Admin', 'superadmin@example.test', 'super_admin', true, true),
  ('00000000-0000-0000-0000-000000000002', 'Development Admin', 'admin@example.test', 'admin', true, true),
  ('00000000-0000-0000-0000-000000000003', 'Encoder One', 'encoder1@example.test', 'attendance_encoder', true, true),
  ('00000000-0000-0000-0000-000000000004', 'Encoder Two', 'encoder2@example.test', 'attendance_encoder', true, true)
on conflict (id) do nothing;

insert into public.employees (id_number, name, position, bu_branch, employment_status)
select
  'EMP-' || lpad(i::text, 4, '0'),
  'Sample Employee ' || i,
  case when i % 3 = 0 then 'Cashier' when i % 3 = 1 then 'Loan Officer' else 'Admin Staff' end,
  case when i % 4 = 0 then 'Main' when i % 4 = 1 then 'Barbaza' when i % 4 = 2 then 'Operations' else 'Support' end,
  'regular'
from generate_series(1, 30) as i
on conflict (id_number) do nothing;
