-- =============================================================================
-- Phase 6b — Super admin, STEP 1 of 2
--
-- Run this query FIRST and let it commit. Then run
-- 0003_super_admin_functions.sql as a SEPARATE query.
--
-- PostgreSQL will not allow referencing a new enum value in the same
-- transaction that adds it, so the two steps must be separate queries.
-- =============================================================================

-- The role-change trigger depends on the role column; remove it first.
drop trigger if exists profiles_prevent_role_escalation on public.profiles;

-- Add the new value (no-op if a previous attempt already added it).
alter type public.user_role add value if not exists 'super_admin';

-- If a half-finished earlier run left the column on user_role_old, convert it.
do $$
declare
  current_type text;
begin
  select t.typname
    into current_type
    from pg_attribute a
    join pg_class c on c.oid = a.attrelid
    join pg_type t on t.oid = a.atttypid
   where c.oid = 'public.profiles'::regclass
     and a.attname = 'role';

  if current_type = 'user_role_old' then
    execute 'alter table public.profiles alter column role type public.user_role using role::text::public.user_role';
  end if;
end $$;

alter table public.profiles alter column role set default 'student';
drop type if exists public.user_role_old;
