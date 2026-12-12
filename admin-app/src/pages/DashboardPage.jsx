import { Link } from 'react-router-dom'
import LoadingScreen from '../components/ui/LoadingScreen'
import StatCard from '../components/ui/StatCard'
import { useAsync } from '../hooks/useAsync'
import { getDashboardStats } from '../services/admin'
import { formatPrice } from '../utils/format'

export default function DashboardPage() {
  const { data, loading, error } = useAsync(() => getDashboardStats(), [])

  return (
    <div>
      <h1 className="text-3xl font-bold">Dashboard</h1>
      <p className="mt-2 text-slate-400">A snapshot of your platform.</p>

      {loading && <LoadingScreen label="Loading statistics…" />}
      {error && <p className="mt-8 text-sm text-red-400">{error.message}</p>}

      {!loading && !error && (
        <>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Total students" value={data.students} />
            <StatCard label="Total courses" value={data.courses} />
            <StatCard label="Purchases" value={data.purchases} />
            <StatCard label="Revenue" value={formatPrice(data.revenueCents, 'INR')} />
          </div>

          <div className="mt-10">
            <h2 className="text-lg font-semibold">Quick actions</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { to: '/courses', label: 'Manage courses' },
                { to: '/videos', label: 'Manage videos' },
                { to: '/students', label: 'View students' },
                { to: '/purchases', label: 'View purchases' },
              ].map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  className="rounded-xl border border-slate-800 bg-slate-900 px-5 py-4 text-sm text-slate-200 hover:border-slate-600"
                >
                  {item.label}
                </Link>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  )
}
