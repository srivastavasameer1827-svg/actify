import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import LoadingScreen from '../ui/LoadingScreen'

export default function ProtectedRoute({ allow }) {
  const { loading, isAuthenticated, role, isConfigured } = useAuth()
  const location = useLocation()

  if (loading) return <LoadingScreen label="Checking your session…" />

  if (!isConfigured) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 px-6 text-center text-slate-300">
        <div>
          <p className="text-lg font-semibold">Backend not configured</p>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">
            Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.local, then restart the dev server.
          </p>
        </div>
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }

  if (allow && !allow.includes(role)) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-slate-950 px-6 text-center text-slate-100">
        <p className="text-2xl font-semibold">Access denied</p>
        <p className="text-sm text-slate-400">Your account does not have permission to view this area.</p>
      </div>
    )
  }

  return <Outlet />
}
