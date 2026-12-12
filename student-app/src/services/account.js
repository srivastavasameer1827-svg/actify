import { isSupabaseConfigured, supabase } from '../lib/supabase'

export async function updateProfile(userId, values) {
  if (!isSupabaseConfigured) throw new Error('Backend is not configured.')
  const { data, error } = await supabase
    .from('profiles')
    .update({
      full_name: values.fullName.trim(),
      phone: values.phone.trim() || null,
      avatar_url: values.avatarUrl.trim() || null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', userId)
    .select('id, full_name, avatar_url, phone, role')
    .single()
  if (error) throw error
  return data
}

export async function listAnnouncements() {
  if (!isSupabaseConfigured) return []
  const { data, error } = await supabase
    .from('announcements')
    .select('id, title, body, published_at')
    .eq('is_published', true)
    .order('published_at', { ascending: false })
    .limit(10)
  if (error) throw error
  return data ?? []
}

export async function listNotifications() {
  if (!isSupabaseConfigured) return []
  const { data, error } = await supabase
    .from('notifications')
    .select('id, title, body, is_read, created_at')
    .order('created_at', { ascending: false })
    .limit(20)
  if (error) throw error
  return data ?? []
}

export async function markNotificationRead(id) {
  if (!isSupabaseConfigured) throw new Error('Backend is not configured.')
  const { error } = await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('id', id)
  if (error) throw error
}

// Previews may be served from an optional public CDN folder. Everything else
// is delivered through a server-side Edge Function that checks access and
// returns a short-lived signed URL. Private storage paths never reach the browser.
export async function getLessonUrl(video) {
  if (!video?.storage_path) return null

  const base = import.meta.env.VITE_PUBLIC_VIDEO_BASE_URL
  if (video.is_preview && base) {
    return `${base.replace(/\/$/, '')}/${video.storage_path.replace(/^\//, '')}`
  }

  if (!isSupabaseConfigured) return null

  const functionName = import.meta.env.VITE_VIDEO_FUNCTION_NAME || 'video-url'
  const { data, error } = await supabase.functions.invoke(functionName, {
    body: { videoId: video.id },
  })

  if (error) {
    let message = error.message || 'Unable to load this lesson.'
    try {
      if (error.context instanceof Response) {
        const details = await error.context.json()
        message = details.error || message
      }
    } catch {
      // Keep the original error message.
    }
    throw new Error(message)
  }

  if (data?.error) throw new Error(data.error)
  return data?.url ?? null
}
