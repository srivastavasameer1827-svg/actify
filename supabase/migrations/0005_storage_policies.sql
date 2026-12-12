-- =============================================================================
-- Storage RLS policies for the buckets created in 0001_initial_schema.sql
--
-- Without these policies, uploading a thumbnail or lesson video from the admin
-- app fails with "new row violates row-level security policy".
--
-- Writes are admin-only (public.is_admin() covers admin + super_admin).
-- course-videos stays private: the app never reads it directly, it only gets
-- short-lived signed URLs from the video-url Edge Function (service role).
-- course-thumbnails is public, so anyone may read it.
-- =============================================================================

-- Private lesson videos -------------------------------------------------------
drop policy if exists "course_videos_admin_select" on storage.objects;
create policy "course_videos_admin_select" on storage.objects
  for select to authenticated
  using (bucket_id = 'course-videos' and public.is_admin());

drop policy if exists "course_videos_admin_insert" on storage.objects;
create policy "course_videos_admin_insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'course-videos' and public.is_admin());

drop policy if exists "course_videos_admin_update" on storage.objects;
create policy "course_videos_admin_update" on storage.objects
  for update to authenticated
  using (bucket_id = 'course-videos' and public.is_admin())
  with check (bucket_id = 'course-videos' and public.is_admin());

drop policy if exists "course_videos_admin_delete" on storage.objects;
create policy "course_videos_admin_delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'course-videos' and public.is_admin());

-- Public course thumbnails ----------------------------------------------------
drop policy if exists "course_thumbnails_public_read" on storage.objects;
create policy "course_thumbnails_public_read" on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'course-thumbnails');

drop policy if exists "course_thumbnails_admin_insert" on storage.objects;
create policy "course_thumbnails_admin_insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'course-thumbnails' and public.is_admin());

drop policy if exists "course_thumbnails_admin_update" on storage.objects;
create policy "course_thumbnails_admin_update" on storage.objects
  for update to authenticated
  using (bucket_id = 'course-thumbnails' and public.is_admin())
  with check (bucket_id = 'course-thumbnails' and public.is_admin());

drop policy if exists "course_thumbnails_admin_delete" on storage.objects;
create policy "course_thumbnails_admin_delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'course-thumbnails' and public.is_admin());
