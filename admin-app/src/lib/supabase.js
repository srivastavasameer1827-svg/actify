import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

// The browser must only ever use the anon key. The service-role key belongs
// exclusively in Edge Function secrets.
export const isSupabaseConfigured = Boolean(
  url && anonKey && !url.includes('YOUR_PROJECT') && !anonKey.startsWith('your-'),
)

// Safe placeholder values keep the module importable before .env.local exists.
// Every network call is gated on isSupabaseConfigured.
export const supabase = createClient(
  url || 'http://localhost:54321',
  anonKey || 'placeholder-anon-key',
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  },
)
