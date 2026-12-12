import { Link } from 'react-router-dom'
import Badge from '../../components/ui/Badge'
import LoadingScreen from '../../components/ui/LoadingScreen'
import { useAuth } from '../../context/AuthContext'
import { useAsync } from '../../hooks/useAsync'
import { listAnnouncements } from '../../services/account'
import { getCourseProgress, listMyEnrollments } from '../../services/learning'

export default function DashboardPage() {
  const { profile } = useAuth()

  const { data, loading, error } = useAsync(async () => {
    const [enrollments, announcements] = await Promise.all([
      listMyEnrollments(),
      listAnnouncements(),
    ])
    const progressList = await Promise.all(
      enrollments.map((enrollment) => getCourseProgress(enrollment.courses?.id)),
    )
    const completed = progressList.reduce((sum, item) => sum + item.completed, 0)
    return { enrollments, announcements, completed }
  }, [])

  return (
    <div className="mx-auto max-w-6xl px-6 py-12">
      <p className="text-sm text-sky-400">Student dashboard</p>
      <h1 className="mt-2 text-3xl font-bold">
        Welcome{profile?.full_name ? `, ${profile.full_name}` : ''}.
      </h1>
      <p className="mt-2 text-slate-400">Pick up where you left off.</p>

      {loading && <LoadingScreen label="Loading dashboard…" />}
      {error && <p className="mt-8 text-sm text-red-400">{error.message}</p>}

      {!loading && !error && (
        <>
          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-800 bg-slate-900 p-6">
              <p className="text-sm text-slate-500">Enrolled courses</p>
              <p className="mt-2 text-3xl font-bold">{data.enrollments.length}</p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900 p-6">
              <p className="text-sm text-slate-500">Lessons completed</p>
              <p className="mt-2 text-3xl font-bold">{data.completed}</p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900 p-6">
              <p className="text-sm text-slate-500">Account role</p>
              <p className="mt-2"><Badge tone="info">{profile?.role || 'student'}</Badge></p>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/courses" className="rounded-lg bg-sky-500 px-4 py-2 text-sm font-medium text-white hover:bg-sky-400">
              Browse courses
            </Link>
            <Link to="/my-courses" className="rounded-lg border border-slate-700 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-slate-800">
              My courses
            </Link>
            <Link to="/purchases" className="rounded-lg border border-slate-700 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-slate-800">
              Purchase history
            </Link>
          </div>

          <section className="mt-12">
            <h2 className="text-xl font-semibold">Latest announcements</h2>
            <div className="mt-4 space-y-3">
              {data.announcements.length ? (
                data.announcements.slice(0, 3).map((item) => (
                  <div key={item.id} className="rounded-lg border border-slate-800 bg-slate-900 px-5 py-4">
                    <p className="font-medium">{item.title}</p>
                    <p className="mt-1 line-clamp-2 text-sm text-slate-400">{item.body}</p>
                  </div>
                ))
              ) : (
                <p className="text-sm text-slate-500">No announcements yet.</p>
              )}
            </div>
          </section>
        </>
      )}
    </div>
  )
}
