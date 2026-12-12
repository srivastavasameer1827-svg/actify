-- =============================================================================
-- Phase 6b — Super admin, STEP 2 of 2
--
-- Run this ONLY after 0002_super_admin.sql has committed successfully.
-- =============================================================================

create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'super_admin'
  );
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('admin', 'super_admin')
  );
$$;

grant execute on function public.is_super_admin() to authenticated;
grant execute on function public.is_admin() to anon, authenticated;

create or replace function public.prevent_role_escalation()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if current_setting('app.bootstrap_admin', true) is distinct from 'on' then
    if not public.is_super_admin() then
      if tg_op = 'INSERT' then
        new.role := 'student';
      else
        new.role := old.role;
      end if;
    elsif tg_op = 'UPDATE'
      and old.role = 'super_admin'
      and new.role <> 'super_admin' then
      if (select count(*) from public.profiles where role = 'super_admin') <= 1 then
        raise exception 'Cannot demote the last super admin';
      end if;
    end if;
  end if;
  return new;
end;
$$;

create trigger profiles_prevent_role_escalation
  before insert or update of role on public.profiles
  for each row execute function public.prevent_role_escalation();

comment on column public.profiles.role is 'student | admin | super_admin. Only super admins may change roles; the last super admin cannot be demoted.';
