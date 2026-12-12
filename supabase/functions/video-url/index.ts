// Edge Function: video-url
//
// Returns a short-lived signed URL for a lesson ONLY when the caller is allowed
// to watch it. Paid video paths never leave the server.
//
// Deploy: Supabase Dashboard -> Edge Functions -> Create function -> name
// "video-url" -> paste this file -> Deploy.
// (Or: supabase functions deploy video-url)

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const SIGNED_URL_SECONDS = 60 * 60

function json(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

    const body = await req.json()
    const videoId = body?.videoId
    if (typeof videoId !== 'string' || !videoId) {
      return json({ error: 'videoId is required' }, 400)
    }

    // Server-only client: used for signing private objects and for the
    // anonymous free-preview path. It bypasses RLS, so access is checked manually.
    const adminClient = createClient(supabaseUrl, serviceKey, {
      auth: { persistSession: false },
    })

    const authHeader = req.headers.get('Authorization')
    let isAllowed = false

    if (authHeader) {
      // Client scoped to the caller's JWT: RLS enforces
      // preview-or-enrolled-or-admin access for us.
      const userClient = createClient(supabaseUrl, anonKey, {
        global: { headers: { Authorization: authHeader } },
        auth: { persistSession: false },
      })

      const { data: { user }, error: userError } = await userClient.auth.getUser()
      if (userError || !user) return json({ error: 'Unauthorized' }, 401)

      const { data: video, error: videoError } = await userClient
        .from('videos')
        .select('id, storage_path')
        .eq('id', videoId)
        .maybeSingle()

      if (videoError) throw videoError
      isAllowed = Boolean(video?.storage_path)
    } else {
      // Anonymous callers may watch only published free previews.
      const { data: video, error: videoError } = await adminClient
        .from('videos')
        .select('id, storage_path, is_preview, courses!inner(status)')
        .eq('id', videoId)
        .maybeSingle()

      if (videoError) throw videoError
      isAllowed = Boolean(
        video?.storage_path &&
        video.is_preview &&
        (video as unknown as { courses: { status: string } }).courses?.status === 'published',
      )
    }

    if (!isAllowed) {
      return json({ error: 'This lesson is locked. Enroll in the course to unlock it.' }, 403)
    }

    // Retrieve the private path with the service role (RLS-safe because the
    // access decision above has already been made), then sign it.
    const { data: target, error: targetError } = await adminClient
      .from('videos')
      .select('storage_path')
      .eq('id', videoId)
      .maybeSingle()

    if (targetError) throw targetError
    if (!target?.storage_path) {
      return json({ error: 'This lesson has no video uploaded yet.' }, 404)
    }

    const { data: signed, error: signError } = await adminClient.storage
      .from('course-videos')
      .createSignedUrl(target.storage_path, SIGNED_URL_SECONDS)

    if (signError) throw signError

    return json({
      url: signed.signedUrl,
      expiresIn: SIGNED_URL_SECONDS,
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to load this lesson.'
    return json({ error: message }, 400)
  }
})
