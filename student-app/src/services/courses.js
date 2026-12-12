import { isSupabaseConfigured, supabase } from '../lib/supabase'

const COURSE_COLUMNS = `
  id, title, slug, summary, thumbnail_url, price_cents, currency,
  duration_minutes, level, created_at, teacher_id,
  teachers ( full_name, avatar_url )
`

// RLS already hides unpublished courses; the explicit filter keeps queries clear.
export async function listCourses({ search = '', level = '', sort = 'newest' } = {}) {
  if (!isSupabaseConfigured) return []

  let query = supabase.from('courses').select(COURSE_COLUMNS).eq('status', 'published')

  // Strip PostgREST filter syntax so user input cannot alter the query.
  const term = (search || '').replace(/[,()]/g, ' ').trim()
  if (term) query = query.or(`title.ilike.%${term}%,summary.ilike.%${term}%`)
  if (level) query = query.eq('level', level)

  if (sort === 'price_asc') query = query.order('price_cents', { ascending: true })
  else if (sort === 'price_desc') query = query.order('price_cents', { ascending: false })
  else query = query.order('created_at', { ascending: false })

  const { data, error } = await query
  if (error) throw error
  return data ?? []
}

export async function getCourseBySlug(slug) {
  if (!isSupabaseConfigured) return null
  const { data, error } = await supabase
    .from('courses')
    .select(`${COURSE_COLUMNS}, description, requirements, status`)
    .eq('slug', slug)
    .eq('status', 'published')
    .maybeSingle()
  if (error) throw error
  return data ?? null
}

export async function getCourseTopics(courseId) {
  if (!isSupabaseConfigured) return []
  const { data, error } = await supabase
    .from('course_topics')
    .select('id, name')
    .eq('course_id', courseId)
    .order('name', { ascending: true })
  if (error) throw error
  return data ?? []
}

export async function getPlaylists(courseId) {
  if (!isSupabaseConfigured) return []
  const { data, error } = await supabase
    .from('playlists')
    .select('id, title, description, sequence_number')
    .eq('course_id', courseId)
    .order('sequence_number', { ascending: true })
  if (error) throw error
  return data ?? []
}

// RLS returns preview rows to everyone and all rows only to enrolled students.
export async function getVideos(courseId) {
  if (!isSupabaseConfigured) return []
  const { data, error } = await supabase
    .from('videos')
    .select('id, course_id, playlist_id, title, description, sequence_number, is_preview, duration_seconds, storage_path')
    .eq('course_id', courseId)
    .order('sequence_number', { ascending: true })
  if (error) throw error
  return data ?? []
}

export async function getVideoById(videoId) {
  if (!isSupabaseConfigured) return null
  const { data, error } = await supabase
    .from('videos')
    .select('id, course_id, playlist_id, title, description, sequence_number, is_preview, duration_seconds, storage_path')
    .eq('id', videoId)
    .maybeSingle()
  if (error) throw error
  return data ?? null
}
