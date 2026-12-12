# Supabase backend

Both apps connect to this one backend. Browser clients only ever receive the
**anon** key; the service-role key and Razorpay secrets stay server-side.

## Folders

| Path | Purpose |
|---|---|
| `migrations/0001_initial_schema.sql` | Full schema, indexes, triggers, RLS policies, storage buckets |
| `migrations/0002_super_admin.sql` | Step 1/2: add the `super_admin` enum value |
| `migrations/0003_super_admin_functions.sql` | Step 2/2: role helpers and role-change guard (run separately after 0002) |
| `migrations/0004_purchase_completion.sql` | Server-only atomic purchase + enrollment function |
| `migrations/0005_storage_policies.sql` | Storage RLS: admin-only uploads, public thumbnails, private videos |
| `migrations/0006_remove_teachers.sql` | Drops the unused teacher table and `courses.teacher_id` |
| `functions/` | Edge Functions (order creation, verification, webhook) — Phase 9 |
| `seed/` | Intentionally empty: no dummy data is shipped as a backend |

## Applying the schema

**Option A — cloud project (no CLI needed)**
1. Create a free project at https://supabase.com.
2. Open **SQL Editor → New query**, paste the contents of
   `migrations/0001_initial_schema.sql`, and run it.
3. Copy the Project URL and anon key into each app's `.env.local`.

**Option B — local stack (Docker + Supabase CLI)**
```bash
supabase start
supabase db reset        # applies all migrations in supabase/migrations
```

## Bootstrap the first admin

A normal signup always creates a `student`. To make the first admin, sign up
normally, then run this in the SQL Editor:

```sql
begin;
set local app.bootstrap_admin = 'on';
update public.profiles
set role = 'admin'
where id = (select id from auth.users where email = 'you@example.com');
commit;
```

The `prevent_role_escalation` trigger blocks all other self-service role changes.

## Promote one admin to super admin (one time only)

Run `migrations/0002_super_admin.sql` in the SQL Editor first, then:

```sql
begin;
set local app.bootstrap_admin = 'on';
update public.profiles
set role = 'super_admin'
where id = (select id from auth.users where email = 'you@example.com');
commit;
```

After that, **no more Supabase access is needed**: sign in to the admin app, open
**Admins & roles**, and promote or demote any account from the UI.
Regular admins cannot change roles; only super admins can.

## Deploying the video Edge Function

`functions/video-url/index.ts` returns a short-lived signed URL for a lesson
only after an access check. Private video paths never reach the browser.

1. Supabase Dashboard → **Edge Functions → Create a function**
2. Name it exactly `video-url`
3. Paste the contents of `functions/video-url/index.ts`
4. Click **Deploy**

Equivalent CLI command (if you later install the Supabase CLI):
```bash
supabase functions deploy video-url
```

If the function is deployed under a different name (for example
`dynamic-processor`), set `VITE_VIDEO_FUNCTION_NAME=<name>` in the student
app's `.env.local`. The default is `video-url`.

`verify_jwt` is intentionally `false` in `config.toml` because the function
handles both signed-in students and **anonymous free previews**. The function
validates the JWT itself via `auth.getUser()` whenever an Authorization header
is present, and only uses the service-role key for the final signing step.

After deploying:
- Upload a video to the private `course-videos` bucket via the admin app's
  Videos page and save its path on the lesson.
- Open a public course preview or an enrolled lesson in the student app — it
  should play from a signed URL valid for one hour.

> Uploads also need `0005_storage_policies.sql`. Without it, Storage rejects the
> admin app's upload with "new row violates row-level security policy".

## Deploying payments (Phase 9)

`functions/payment-api/index.ts` handles order creation, client verification and
the Razorpay webhook in one deployment.

1. Apply `migrations/0004_purchase_completion.sql` first (and
   `0005_storage_policies.sql` if you upload media from the admin app).
2. Edge Functions → **Create a function → Via browser** → name it exactly
   `payment-api` → paste the source → **Deploy** with **Verify JWT = off**
   (the function validates JWTs itself for create/verify, and verifies the
   Razorpay signature for webhooks).
   If it is deployed under a different name (as in this project, where it is
   `clever-service`), set `VITE_PAYMENT_FUNCTION_NAME=<name>` in the student
   app's `.env.local` and use that name in the webhook URL below.
3. Edge Functions → **Secrets** → add:
   - `RAZORPAY_KEY_ID`
   - `RAZORPAY_KEY_SECRET`
   - `RAZORPAY_WEBHOOK_SECRET`
4. Razorpay Dashboard → **Webhooks → Add endpoint**:
   `https://glmdkkgjamekxtksvcpb.supabase.co/functions/v1/clever-service`
   (this project's deployed payment function name; replace with `payment-api`
   if you deployed under the default name)
   - Select event: `payment.captured`
   - Set the webhook secret to the same value as `RAZORPAY_WEBHOOK_SECRET`
5. Start with **test mode** keys. In the student app, the function name can be
   overridden with `VITE_PAYMENT_FUNCTION_NAME`.

No browser ever receives the Razorpay secret or the service-role key.

## Security model (important)

- `profiles` — a user sees only their own row, or any row if they are an admin.
- `purchases`, `enrollments`, `lesson_progress` — owner-only reads. Browsers
  cannot INSERT into `purchases` or `enrollments`; only the server-side webhook
  can, after verifying Razorpay.
- `videos` — a row is visible only when **all** of these hold for the caller:
  the video is a published preview, **or** the caller is enrolled in the course,
  **or** the caller is an admin. Paid videos are hidden at the row level.
- `can_access_video()` is the single access-check helper used by both the video
  policy and progress writes.
- Storage bucket `course-videos` is **private**. Do not make it public. Signed
  URLs will be issued only after an access check in Phase 7/8.
- Storage bucket `course-thumbnails` is public (thumbnails are not sensitive).

## Verification checklist

After applying the migration, confirm in the SQL Editor:

```sql
select tablename, rowsecurity
from pg_tables
where schemaname = 'public'
order by tablename;
-- Every row should show rowsecurity = true
```

Then, as a signed-in student, try to select a paid video for a course you are
not enrolled in — it must return zero rows.
