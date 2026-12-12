-- =============================================================================
-- Acting Course LMS — initial schema (Phase 3)
--
-- Apply once, either:
--   * Supabase SQL Editor -> New query -> paste and run, or
--   * supabase db push (after `supabase link`)
--
-- Security model:
--   * The browser only ever uses the anon key.
--   * RLS enforces access. Paid videos are invisible at the row level until
--     the student has an enrollment; no UI flag is trusted.
--   * Privileged writes (purchases, enrollments) are performed by Edge
--     Functions using the service-role key, which bypasses RLS.
--
-- NOTE: Tables are created BEFORE helper functions, because SQL-language
-- functions are validated against referenced tables at creation time.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Enums (idempotent so a partially applied run can be retried)
-- -----------------------------------------------------------------------------
do $$ begin
  create type public.user_role as enum ('student', 'admin');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.course_status as enum ('draft', 'published', 'archived');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.payment_status as enum ('pending', 'captured', 'failed', 'refunded');
exception when duplicate_object then null; end $$;

-- -----------------------------------------------------------------------------
-- 2. Tables
-- -----------------------------------------------------------------------------

-- Extends auth.users. One row per registered user.
create table public.profiles (
  id         uuid primary key references auth.users(id) on delete cascade,
  full_name  text,
  avatar_url text,
  phone      text,
  role       public.user_role not null default 'student',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Course instructors (managed by admins).
create table public.teachers (
  id         uuid primary key default gen_random_uuid(),
  full_name  text not null,
  headline   text,
  bio        text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Courses. price_cents is an integer to avoid floating point money errors.
create table public.courses (
  id                uuid primary key default gen_random_uuid(),
  teacher_id        uuid references public.teachers(id) on delete set null,
  title             text not null,
  slug              text not null unique,
  thumbnail_url     text,
  summary           text,
  description       text,
  requirements      text[] not null default '{}',
  price_cents       integer not null default 0 check (price_cents >= 0),
  currency          text not null default 'INR',
  duration_minutes  integer not null default 0 check (duration_minutes >= 0),
  level             text,
  status            public.course_status not null default 'draft',
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

-- "Topics covered" shown on the course detail page.
create table public.course_topics (
  id         uuid primary key default gen_random_uuid(),
  course_id  uuid not null references public.courses(id) on delete cascade,
  name       text not null,
  created_at timestamptz not null default now(),
  unique (course_id, name)
);

-- Chapters / curriculum sections.
create table public.playlists (
  id              uuid primary key default gen_random_uuid(),
  course_id       uuid not null references public.courses(id) on delete cascade,
  title           text not null,
  description     text,
  sequence_number integer not null default 1 check (sequence_number > 0),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  unique (course_id, sequence_number)
);

-- Lessons. storage_path is a PRIVATE Storage object path — never a public URL.
create table public.videos (
  id               uuid primary key default gen_random_uuid(),
  course_id        uuid not null references public.courses(id) on delete cascade,
  playlist_id      uuid not null references public.playlists(id) on delete cascade,
  title            text not null,
  description      text,
  sequence_number  integer not null default 1 check (sequence_number > 0),
  is_preview       boolean not null default false,
  duration_seconds integer,
  storage_path     text,
  thumbnail_url    text,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  unique (playlist_id, sequence_number)
);

-- Payment records created by the server-side webhook, never by the browser.
create table public.purchases (
  id                  uuid primary key default gen_random_uuid(),
  user_id             uuid not null references auth.users(id) on delete cascade,
  course_id           uuid not null references public.courses(id) on delete restrict,
  razorpay_order_id   text unique,
  razorpay_payment_id text unique,
  amount_cents        integer not null check (amount_cents >= 0),
  currency            text not null default 'INR',
  status              public.payment_status not null default 'pending',
  payment_method      text,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

-- Entitlement records. Enrollment is the ONLY thing that unlocks paid videos.
create table public.enrollments (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  course_id   uuid not null references public.courses(id) on delete cascade,
  purchase_id uuid references public.purchases(id) on delete set null,
  enrolled_at timestamptz not null default now(),
  unique (user_id, course_id)
);

-- Per-lesson watch progress, scoped to the owner.
create table public.lesson_progress (
  id                    uuid primary key default gen_random_uuid(),
  user_id               uuid not null references auth.users(id) on delete cascade,
  video_id              uuid not null references public.videos(id) on delete cascade,
  completed             boolean not null default false,
  last_position_seconds integer not null default 0 check (last_position_seconds >= 0),
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now(),
  unique (user_id, video_id)
);

create table public.announcements (
  id           uuid primary key default gen_random_uuid(),
  title        text not null,
  body         text not null,
  author_id    uuid references public.profiles(id) on delete set null,
  is_published boolean not null default false,
  published_at timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create table public.notifications (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references auth.users(id) on delete cascade,
  announcement_id uuid references public.announcements(id) on delete cascade,
  title           text not null,
  body            text not null,
  is_read         boolean not null default false,
  created_at      timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 3. Indexes
-- -----------------------------------------------------------------------------
create index profiles_role_idx              on public.profiles (role);
create index teachers_name_idx              on public.teachers (lower(full_name));
create index courses_teacher_idx            on public.courses (teacher_id);
create index courses_status_created_idx     on public.courses (status, created_at desc);
create index courses_title_idx              on public.courses (lower(title));
create index course_topics_course_idx       on public.course_topics (course_id);
create index playlists_course_idx           on public.playlists (course_id, sequence_number);
create index videos_course_idx              on public.videos (course_id);
create index videos_playlist_idx            on public.videos (playlist_id, sequence_number);
create index videos_preview_idx             on public.videos (course_id) where is_preview;
create index purchases_user_idx             on public.purchases (user_id, created_at desc);
create index purchases_course_idx           on public.purchases (course_id);
create index purchases_status_idx           on public.purchases (status);
create index enrollments_user_idx           on public.enrollments (user_id);
create index enrollments_course_idx         on public.enrollments (course_id);
create index lesson_progress_user_idx       on public.lesson_progress (user_id);
create index lesson_progress_video_idx      on public.lesson_progress (video_id);
create index announcements_published_idx    on public.announcements (is_published, published_at desc);
create index notifications_user_idx         on public.notifications (user_id, created_at desc);
create index notifications_unread_idx       on public.notifications (user_id) where not is_read;

-- Idempotency guard: a student can never have two captured purchases for one course.
create unique index purchases_one_capture_per_user_course
  on public.purchases (user_id, course_id)
  where status = 'captured';

-- -----------------------------------------------------------------------------
-- 4. Helper functions (SECURITY DEFINER so RLS policies cannot recurse)
--    Defined after tables so their bodies validate successfully.
--    search_path is pinned to prevent search_path hijacking.
-- -----------------------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

create or replace function public.is_enrolled(p_course_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select auth.uid() is not null
     and exists (
       select 1
       from public.enrollments
       where user_id = auth.uid() and course_id = p_course_id
     );
$$;

-- Single source of truth for "may this caller see this lesson?"
create or replace function public.can_access_video(p_video_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.videos v
    join public.courses c on c.id = v.course_id
    where v.id = p_video_id
      and (
        public.is_admin()
        or (v.is_preview and c.status = 'published')
        or public.is_enrolled(v.course_id)
      )
  );
$$;

grant execute on function public.is_admin() to anon, authenticated;
grant execute on function public.is_enrolled(uuid) to anon, authenticated;
grant execute on function public.can_access_video(uuid) to anon, authenticated;

-- -----------------------------------------------------------------------------
-- 5. Triggers
-- -----------------------------------------------------------------------------

-- Keep updated_at accurate.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger profiles_set_updated_at      before update on public.profiles      for each row execute function public.set_updated_at();
create trigger teachers_set_updated_at      before update on public.teachers      for each row execute function public.set_updated_at();
create trigger courses_set_updated_at       before update on public.courses       for each row execute function public.set_updated_at();
create trigger playlists_set_updated_at     before update on public.playlists     for each row execute function public.set_updated_at();
create trigger videos_set_updated_at        before update on public.videos        for each row execute function public.set_updated_at();
create trigger purchases_set_updated_at     before update on public.purchases     for each row execute function public.set_updated_at();
create trigger lesson_progress_set_updated_at before update on public.lesson_progress for each row execute function public.set_updated_at();
create trigger announcements_set_updated_at before update on public.announcements for each row execute function public.set_updated_at();

-- Create a profile for every new auth user.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  insert into public.profiles (id, full_name, avatar_url, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)),
    new.raw_user_meta_data ->> 'avatar_url',
    'student'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Prevent a student from granting themselves the admin role.
-- Bootstrap the FIRST admin with:
--   begin;
--   set local app.bootstrap_admin = 'on';
--   update public.profiles set role = 'admin' where id = '<user-uuid>';
--   commit;
create or replace function public.prevent_role_escalation()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if current_setting('app.bootstrap_admin', true) is distinct from 'on'
     and not public.is_admin() then
    if tg_op = 'INSERT' then
      new.role := 'student';
    else
      new.role := old.role;
    end if;
  end if;
  return new;
end;
$$;

create trigger profiles_prevent_role_escalation
  before insert or update of role on public.profiles
  for each row execute function public.prevent_role_escalation();

-- A video's course_id must match the course of its playlist.
create or replace function public.validate_video_course()
returns trigger
language plpgsql
as $$
declare
  v_course_id uuid;
begin
  select course_id into v_course_id from public.playlists where id = new.playlist_id;
  if v_course_id is null then
    raise exception 'Playlist % does not exist', new.playlist_id;
  end if;
  if v_course_id <> new.course_id then
    raise exception 'Video course_id must match the playlist course_id';
  end if;
  return new;
end;
$$;

create trigger videos_validate_course
  before insert or update of playlist_id, course_id on public.videos
  for each row execute function public.validate_video_course();

-- A student may only flip is_read on their own notifications.
create or replace function public.prevent_notification_tampering()
returns trigger
language plpgsql
as $$
begin
  if not public.is_admin() then
    new.user_id         := old.user_id;
    new.announcement_id := old.announcement_id;
    new.title           := old.title;
    new.body            := old.body;
    new.created_at      := old.created_at;
  end if;
  return new;
end;
$$;

create trigger notifications_prevent_tampering
  before update on public.notifications
  for each row execute function public.prevent_notification_tampering();

-- -----------------------------------------------------------------------------
-- 6. Row Level Security
-- -----------------------------------------------------------------------------
alter table public.profiles        enable row level security;
alter table public.teachers        enable row level security;
alter table public.courses         enable row level security;
alter table public.course_topics   enable row level security;
alter table public.playlists       enable row level security;
alter table public.videos          enable row level security;
alter table public.purchases       enable row level security;
alter table public.enrollments     enable row level security;
alter table public.lesson_progress enable row level security;
alter table public.announcements   enable row level security;
alter table public.notifications   enable row level security;

-- profiles ------------------------------------------------------------------
create policy "profiles_select_own_or_admin" on public.profiles
  for select to authenticated
  using (id = auth.uid() or public.is_admin());

create policy "profiles_insert_own" on public.profiles
  for insert to authenticated
  with check (id = auth.uid());

create policy "profiles_update_own_or_admin" on public.profiles
  for update to authenticated
  using (id = auth.uid() or public.is_admin())
  with check (id = auth.uid() or public.is_admin());

-- teachers ------------------------------------------------------------------
create policy "teachers_public_read" on public.teachers
  for select to anon, authenticated
  using (true);

create policy "teachers_admin_write" on public.teachers
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- courses -------------------------------------------------------------------
create policy "courses_public_read_published" on public.courses
  for select to anon, authenticated
  using (status = 'published' or public.is_admin());

create policy "courses_admin_write" on public.courses
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- course_topics -------------------------------------------------------------
create policy "course_topics_public_read" on public.course_topics
  for select to anon, authenticated
  using (
    exists (
      select 1 from public.courses c
      where c.id = course_id and (c.status = 'published' or public.is_admin())
    )
  );

create policy "course_topics_admin_write" on public.course_topics
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- playlists -----------------------------------------------------------------
create policy "playlists_public_read" on public.playlists
  for select to anon, authenticated
  using (
    exists (
      select 1 from public.courses c
      where c.id = course_id and (c.status = 'published' or public.is_admin())
    )
  );

create policy "playlists_admin_write" on public.playlists
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- videos: THE critical policy ------------------------------------------------
-- A row is visible only if it is a published preview, or the caller is
-- enrolled in the course, or the caller is an admin. Paid content is hidden
-- at the database level, not merely disabled in the UI.
create policy "videos_preview_or_enrolled_read" on public.videos
  for select to anon, authenticated
  using (
    public.is_admin()
    or (
      is_preview
      and exists (
        select 1 from public.courses c
        where c.id = course_id and c.status = 'published'
      )
    )
    or public.is_enrolled(course_id)
  );

create policy "videos_admin_write" on public.videos
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- purchases: owner-only reads, no client writes -----------------------------
create policy "purchases_select_own_or_admin" on public.purchases
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

create policy "purchases_admin_write" on public.purchases
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- enrollments: owner-only reads, no client writes ---------------------------
create policy "enrollments_select_own_or_admin" on public.enrollments
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

create policy "enrollments_admin_write" on public.enrollments
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- lesson_progress: owner-only, and only for lessons they can actually watch -
create policy "lesson_progress_select_own" on public.lesson_progress
  for select to authenticated
  using (user_id = auth.uid());

create policy "lesson_progress_insert_own" on public.lesson_progress
  for insert to authenticated
  with check (user_id = auth.uid() and public.can_access_video(video_id));

create policy "lesson_progress_update_own" on public.lesson_progress
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid() and public.can_access_video(video_id));

create policy "lesson_progress_delete_own" on public.lesson_progress
  for delete to authenticated
  using (user_id = auth.uid());

-- announcements -------------------------------------------------------------
create policy "announcements_public_read_published" on public.announcements
  for select to anon, authenticated
  using (is_published or public.is_admin());

create policy "announcements_admin_write" on public.announcements
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- notifications -------------------------------------------------------------
create policy "notifications_select_own_or_admin" on public.notifications
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

create policy "notifications_insert_admin" on public.notifications
  for insert to authenticated
  with check (public.is_admin());

create policy "notifications_update_own_or_admin" on public.notifications
  for update to authenticated
  using (user_id = auth.uid() or public.is_admin())
  with check (user_id = auth.uid() or public.is_admin());

create policy "notifications_delete_admin" on public.notifications
  for delete to authenticated
  using (public.is_admin());

-- -----------------------------------------------------------------------------
-- 7. Grants (RLS still applies after these)
-- -----------------------------------------------------------------------------
grant usage on schema public to anon, authenticated;

grant select on public.teachers, public.courses, public.course_topics,
  public.playlists, public.videos, public.announcements to anon;

grant select, insert, update, delete on all tables in schema public to authenticated;

-- -----------------------------------------------------------------------------
-- 8. Storage buckets
--    course-videos is PRIVATE: no public read policy. Signed URLs will be
--    generated by an Edge Function only after an access check (Phase 7/8).
-- -----------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('course-videos', 'course-videos', false)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('course-thumbnails', 'course-thumbnails', true)
on conflict (id) do nothing;

-- -----------------------------------------------------------------------------
-- 9. Documentation comments
-- -----------------------------------------------------------------------------
comment on table public.videos is 'Lessons. Paid rows are RLS-hidden until enrollment; storage_path is a private Storage object path.';
comment on table public.enrollments is 'The only entitlement source for unlocking paid course content.';
comment on table public.purchases is 'Server-verified payment records. Browser clients cannot write here.';
comment on column public.profiles.role is 'Admin is granted only via a server-side bootstrap or by an existing admin.';
