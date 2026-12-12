import { isSupabaseConfigured, supabase } from '../lib/supabase'

function guard() {
  if (!isSupabaseConfigured) throw new Error('Backend is not configured. Add your Supabase values to .env.local.')
}

async function list(table, columns = '*', orderColumn = 'created_at', ascending = false) {
  guard()
  const { data, error } = await supabase.from(table).select(columns).order(orderColumn, { ascending })
  if (error) throw error
  return data ?? []
}

async function save(table, payload) {
  guard()
  const { data, error } = await supabase.from(table).upsert(payload).select().single()
  if (error) throw error
  return data
}

async function remove(table, id) {
  guard()
  const { error } = await supabase.from(table).delete().eq('id', id)
  if (error) throw error
}

// Dashboard ------------------------------------------------------------------
export async function getDashboardStats() {
  guard()
  const [students, courses, purchases, revenue] = await Promise.all([
    supabase.from('profiles').select('*', { count: 'exact', head: true }).eq('role', 'student'),
    supabase.from('courses').select('*', { count: 'exact', head: true }),
    supabase.from('purchases').select('*', { count: 'exact', head: true }),
    supabase.from('purchases').select('amount_cents').eq('status', 'captured'),
  ])
  if (students.error) throw students.error
  if (courses.error) throw courses.error
  if (purchases.error) throw purchases.error
  if (revenue.error) throw revenue.error
  return {
    students: students.count ?? 0,
    courses: courses.count ?? 0,
    purchases: purchases.count ?? 0,
    revenueCents: (revenue.data ?? []).reduce((sum, row) => sum + row.amount_cents, 0),
  }
}

// Courses -------------------------------------------------------------------
export const listCourses = () => list('courses', 'id, title, slug, price_cents, currency, duration_minutes, level, status, created_at')
export const saveCourse = (payload) => save('courses', payload)
export const deleteCourse = (id) => remove('courses', id)

// Teachers ------------------------------------------------------------------
export const listTeachers = () => list('teachers', 'id, full_name, headline, bio, avatar_url, created_at')
export const saveTeacher = (payload) => save('teachers', payload)
export const deleteTeacher = (id) => remove('teachers', id)

// Course topics -------------------------------------------------------------
export const listTopics = () => list('course_topics', 'id, course_id, name, created_at')
export const saveTopic = (payload) => save('course_topics', payload)
export const deleteTopic = (id) => remove('course_topics', id)

// Playlists -----------------------------------------------------------------
export const listPlaylists = () => list('playlists', 'id, course_id, title, description, sequence_number, created_at', 'sequence_number', true)
export const savePlaylist = (payload) => save('playlists', payload)
export const deletePlaylist = (id) => remove('playlists', id)

// Videos --------------------------------------------------------------------
export const listVideos = () => list('videos', 'id, course_id, playlist_id, title, description, sequence_number, is_preview, duration_seconds, storage_path, created_at', 'created_at')
export const saveVideo = (payload) => save('videos', payload)
export const deleteVideo = (id) => remove('videos', id)

// Students / purchases / enrollments ---------------------------------------
export const listStudents = () => list('profiles', 'id, full_name, phone, role, created_at')
export const listProfiles = () => list('profiles', 'id, full_name, phone, role, created_at')

export async function setUserRole(userId, role) {
  guard()
  const { data, error } = await supabase
    .from('profiles')
    .update({ role, updated_at: new Date().toISOString() })
    .eq('id', userId)
    .select('id, full_name, role')
    .single()
  if (error) throw error
  return data
}
export const listPurchases = () => list('purchases', 'id, user_id, course_id, amount_cents, currency, status, razorpay_order_id, razorpay_payment_id, created_at')
export const listEnrollments = () => list('enrollments', 'id, user_id, course_id, purchase_id, enrolled_at', 'enrolled_at')

export async function grantEnrollment({ userId, courseId }) {
  guard()
  const { data, error } = await supabase
    .from('enrollments')
    .upsert({ user_id: userId, course_id: courseId }, { onConflict: 'user_id,course_id' })
    .select()
    .single()
  if (error) throw error
  return data
}

export async function revokeEnrollment(id) {
  return remove('enrollments', id)
}

// Announcements -------------------------------------------------------------
export const listAnnouncements = () => list('announcements', 'id, title, body, is_published, published_at, created_at')
export const saveAnnouncement = (payload) => save('announcements', payload)
export const deleteAnnouncement = (id) => remove('announcements', id)

// Storage -------------------------------------------------------------------
function makePath(prefix, file) {
  const extension = (file.name.split('.').pop() || 'bin').replace(/[^a-zA-Z0-9]/g, '')
  const unique = globalThis.crypto?.randomUUID?.() || Math.random().toString(36).slice(2)
  return `${prefix}/${Date.now()}-${unique}.${extension}`
}

export async function uploadThumbnail(file) {
  guard()
  const path = makePath('courses', file)
  const { error } = await supabase.storage.from('course-thumbnails').upload(path, file, { upsert: false })
  if (error) throw error
  const { data } = supabase.storage.from('course-thumbnails').getPublicUrl(path)
  return data.publicUrl
}

export async function uploadVideo(file) {
  guard()
  const path = makePath('lessons', file)
  const { error } = await supabase.storage.from('course-videos').upload(path, file, { upsert: false })
  if (error) throw error
  return path
}
