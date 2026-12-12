-- =============================================================================
-- Remove the "teacher" concept.
--
-- Admins create and manage courses directly; instructor records are not used.
-- Safe to run on a database where 0001..0005 have already been applied.
-- Fresh installs can run every migration in order: 0001 creates the teacher
-- table and this migration removes it again.
-- =============================================================================

-- Drop the reference first so the table can be removed without CASCADE.
-- This also drops courses_teacher_idx automatically.
alter table public.courses drop column if exists teacher_id;

drop trigger if exists teachers_set_updated_at on public.teachers;
drop policy if exists "teachers_public_read" on public.teachers;
drop policy if exists "teachers_admin_write" on public.teachers;

drop table if exists public.teachers;
