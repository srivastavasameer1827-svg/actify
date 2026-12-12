import { isSupabaseConfigured, supabase } from '../lib/supabase'

export async function listMyEnrollments() {
  if (!isSupabaseConfigured) return []
  const { data, error } = await supabase
    .from('enrollments')
    .select(`
      id, enrolled_at,
      courses ( id, slug, title, summary, thumbnail_url, duration_minutes,
                teachers ( full_name ) )
    `)
    .order('enrolled_at', { ascending: false })
  if (error) throw error
  return data ?? []
}

export async function listMyPurchases() {
  if (!isSupabaseConfigured) return []
  const { data, error } = await supabase
    .from('purchases')
    .select(`
      id, amount_cents, currency, status, payment_method, created_at,
      razorpay_payment_id,
      courses ( title, slug )
    `)
    .order('created_at', { ascending: false })
  if (error) throw error
  return data ?? []
}

export async function listMyProgress(courseId) {
  if (!isSupabaseConfigured) return []
  // `!inner` is required so the embedded filter actually limits the parent
  // rows; without it PostgREST keeps progress rows from every course.
  let query = supabase
    .from('lesson_progress')
    .select('id, video_id, completed, last_position_seconds, videos!inner ( course_id )')
  if (courseId) query = query.eq('videos.course_id', courseId)
  const { data, error } = await query
  if (error) throw error
  return data ?? []
}

export async function setLessonProgress(videoId, completed) {
  if (!isSupabaseConfigured) throw new Error('Backend is not configured.')
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('You must be signed in to save progress.')

  const { error } = await supabase.from('lesson_progress').upsert(
    {
      user_id: user.id,
      video_id: videoId,
      completed,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id,video_id' },
  )
  if (error) throw error
}

export async function getCourseProgress(courseId) {
  if (!isSupabaseConfigured) return { total: 0, completed: 0 }
  const [{ data: videos, error: videoError }, { data: progress, error: progressError }] =
    await Promise.all([
      supabase.from('videos').select('id').eq('course_id', courseId),
      supabase
        .from('lesson_progress')
        .select('video_id, completed, videos!inner ( course_id )')
        .eq('videos.course_id', courseId),
    ])
  if (videoError) throw videoError
  if (progressError) throw progressError
  return {
    total: videos?.length ?? 0,
    completed: (progress ?? []).filter((item) => item.completed).length,
  }
}

export async function hasEnrollment(courseId) {
  if (!isSupabaseConfigured) return false
  const { data, error } = await supabase
    .from('enrollments')
    .select('id')
    .eq('course_id', courseId)
    .limit(1)
  if (error) throw error
  return (data ?? []).length > 0
}
