# Acting Course LMS

A production-ready acting course selling and learning management platform with a
separate **student app** and **admin app**, both backed by a single Supabase project.

> Status: Phase 10 — code complete. Both frontends build cleanly, and the schema,
> RLS and Edge Function sources are finished. What remains is manual deployment
> work (migrations, function deploys, secrets, webhook) — see the checklist at
> the bottom of this file.

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React.js + Vite |
| Styling | Tailwind CSS |
| Routing | React Router |
| Backend | Supabase (Postgres, Auth, Edge Functions, Storage) |
| Authorization | Supabase Row Level Security (RLS) |
| Payments | Razorpay (via server-side Edge Functions) |
| Automation | n8n (optional, future workflows) |
| Version control | Git / GitHub |
| AI assistant | OpenCode |

## Repository layout

```
acting-platform/
├── student-app/   # student-facing site        (http://localhost:5173)
├── admin-app/     # admin dashboard             (http://localhost:5174)
└── supabase/      # migrations, edge functions, seed data
```

## Security principles

- The browser only ever receives the Supabase **anon** key. The **service-role**
  key and Razorpay **secret** live exclusively in Edge Function secrets.
- Course access is enforced by **database RLS**, not by hiding UI elements.
  A student can read a lesson only if it is a free preview or the student is
  enrolled in that course.
- Payment success is confirmed by a **server-verified signature/webhook**, never
  by a frontend redirect. Enrollment creation is idempotent.
- Admin endpoints are gated by a server-side role check (`profiles.role`).

## Environment variables

Each app will include a committed `.env.example`. Copy it to `.env.local` and
fill in real values:

```
VITE_SUPABASE_URL=...
VITE_SUPABASE_ANON_KEY=...
```

Edge Function secrets (set with `supabase secrets set`):

```
RAZORPAY_KEY_ID=...
RAZORPAY_KEY_SECRET=...
RAZORPAY_WEBHOOK_SECRET=...
SUPABASE_SERVICE_ROLE_KEY=...   # available automatically in Edge Functions
```

## Development roadmap

- [x] **Phase 1** — Inspect workspace and create folder structure
- [x] **Phase 2** — Scaffold both Vite apps and install dependencies
- [x] **Phase 3** — Supabase config and database schema (tables, indexes, RLS)
- [x] **Phase 4** — Authentication and role-based authorization
- [x] **Phase 5** — Student frontend: browsing, search/filter, course details
- [x] **Phase 6** — Admin dashboard and course management
- [x] **Phase 7** — Playlist and video management (secure video delivery)
- [x] **Phase 8** — Purchase, enrollment and course-locking logic
- [x] **Phase 9** — Secure Razorpay integration (Edge Functions + webhook)
- [x] **Phase 10** — End-to-end testing and bug fixes

Each phase is reviewed and approved before the next one begins.

## Running locally (available after Phase 2)

```bash
cd student-app && npm install && npm run dev   # :5173
cd admin-app   && npm install && npm run dev   # :5174
```

## Deploying to Vercel

Create **two** Vercel projects — one for `student-app`, one for `admin-app`.
Each `vercel.json` already contains the SPA rewrite so React Router deep links
(e.g. `/courses/slug`, `/learn/slug`) work after a refresh.

Without GitHub, deploy each folder from the CLI:

```bash
cd student-app && npx vercel       # first deploy prompts for login/settings
cd admin-app   && npx vercel
```

Set these Environment Variables in each Vercel project
(**Settings → Environment Variables**, or `npx vercel env add <NAME>`):

| Variable | Student app | Admin app |
|---|---|---|
| `VITE_SUPABASE_URL` | yes | yes |
| `VITE_SUPABASE_ANON_KEY` | yes | yes |
| `VITE_VIDEO_FUNCTION_NAME` = `dynamic-processor` | yes | — |
| `VITE_PAYMENT_FUNCTION_NAME` = `clever-service` | yes | — |

Use the same values as your local `.env.local` (never the service-role key).
Redeploy after adding variables.

Then update Supabase → **Authentication → URL Configuration**:

- Site URL: `https://<your-student-app>.vercel.app`
- Redirect URLs: add `https://<your-student-app>.vercel.app/**` and
  `https://<your-admin-app>.vercel.app/**`

The Edge Functions and Razorpay webhook stay on the Supabase domain — no change
needed there.

## Manual setup required from you

The code is complete. These steps happen in the Supabase and Razorpay
dashboards, not in this repository.

1. **Apply the migrations, in order**, in the Supabase SQL Editor:
   - `0001_initial_schema.sql`
   - `0002_super_admin.sql` — run and let it commit on its own
   - `0003_super_admin_functions.sql` — run as a **separate** query after 0002
   - `0004_purchase_completion.sql`
   - `0005_storage_policies.sql` — required for admin uploads to Storage
   - `0006_remove_teachers.sql` — removes the unused teacher concept

   Instructor/teacher records have been removed: **admins add and manage
   courses directly**, and no teacher data is required.

2. **Check the Storage buckets** exist and are configured correctly:
   - `course-videos` — **private** (lesson videos are served only via signed URLs)
   - `course-thumbnails` — **public**

3. **Bootstrap the first admin**, then sign in and promote one account to
   `super_admin` (see `supabase/README.md`). Public signup always creates a
   `student`; this one-time SQL is the only way in.

4. **Deploy both Edge Functions** with **Verify JWT = off** (each function
   validates the caller itself):
   - Video: `supabase/functions/video-url` — deployed in this project as
     **`dynamic-processor`**
   - Payments: `supabase/functions/payment-api` — deployed in this project as
     **`clever-service`**

   The deployed names are already set in `student-app/.env.local`
   (`VITE_VIDEO_FUNCTION_NAME`, `VITE_PAYMENT_FUNCTION_NAME`). If you redeploy
   under the default names (`video-url`, `payment-api`), update those two vars.

5. **Add Razorpay secrets** under Edge Functions → Secrets:
   `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`.

6. **Add the Razorpay webhook**:
   `https://glmdkkgjamekxtksvcpb.supabase.co/functions/v1/clever-service`
   with event `payment.captured` and the same secret value as
   `RAZORPAY_WEBHOOK_SECRET`. Start in **test mode**.

7. **Smoke-test with test-mode keys**: enroll in a free course, then buy a paid
   course with a Razorpay test card. Confirm a `captured` purchase and a new
   enrollment appear in the admin app.

8. **Version control**: a dedicated Git repo now exists inside `acting-platform/`
   with an initial commit. Add a GitHub remote and push when ready:
