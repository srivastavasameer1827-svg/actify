import { Link, useLocation } from 'react-router-dom'
import Alert from '../../components/ui/Alert'
import EmptyState from '../../components/ui/EmptyState'
import LoadingScreen from '../../components/ui/LoadingScreen'
import { useAsync } from '../../hooks/useAsync'
import { getCourseProgress, listMyEnrollments } from '../../services/learning'
import { formatDate } from '../../utils/format'

export default function MyCoursesPage() {
  const location = useLocation()
  const { data, loading, error } = useAsync(async () => {
    const enrollments = await listMyEnrollments()
    return Promise.all(
      enrollments.map(async (enrollment) => ({
        ...enrollment,
        progress: await getCourseProgress(enrollment.courses?.id),
      })),
    )
  }, [])

  return (
    <div className="mx-auto max-w-6xl px-6 py-12">
      <h1 className="text-3xl font-bold">My courses</h1>
      <p className="mt-2 text-slate-400">Everything you have access to, in one place.</p>

      {location.state?.purchased && (
        <div className="mt-6">
          <Alert type="success">Payment verified. Your new course is ready below.</Alert>
        </div>
      )}

      {loading && <LoadingScreen label="Loading your courses…" />}
      {error && <p className="mt-8 text-sm text-red-400">{error.message}</p>}

      {!loading && !error && (
        <div className="mt-8">
          {data?.length ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {data.map((enrollment) => {
                const course = enrollment.courses
                const total = enrollment.progress.total
                const completed = enrollment.progress.completed
                const percent = total ? Math.round((completed / total) * 100) : 0
                return (
                  <Link
                    key={enrollment.id}
                    to={`/learn/${course?.slug}`}
                    className="flex h-full flex-col overflow-hidden rounded-xl border border-slate-800 bg-slate-900 hover:border-slate-600"
                  >
                    <div className="aspect-video w-full overflow-hidden bg-slate-800">
                      {course?.thumbnail_url ? (
                        <img src={course.thumbnail_url} alt="" className="h-full w-full object-cover" />
                      ) : (
                        <div className="flex h-full items-center justify-center text-sm text-slate-500">
                          No thumbnail yet
                        </div>
                      )}
                    </div>
                    <div className="flex flex-1 flex-col p-5">
                      <h2 className="text-lg font-semibold">{course?.title || 'Course'}</h2>
                      {course?.teachers?.full_name && (
                        <p className="mt-1 text-sm text-slate-500">{course.teachers.full_name}</p>
                      )}
                      <div className="mt-auto pt-5">
                        <div className="flex justify-between text-xs text-slate-400">
                          <span>{completed}/{total} lessons complete</span>
                          <span>{percent}%</span>
                        </div>
                        <div className="mt-2 h-1.5 w-full rounded-full bg-slate-800">
                          <div className="h-1.5 rounded-full bg-emerald-500" style={{ width: `${percent}%` }} />
                        </div>
                        <p className="mt-3 text-xs text-slate-600">
                          Enrolled {formatDate(enrollment.enrolled_at)}
                        </p>
                      </div>
                    </div>
                  </Link>
                )
              })}
            </div>
          ) : (
            <EmptyState
              title="No courses yet"
              description="Purchased courses will appear here with your progress."
              action={
                <Link to="/courses" className="text-sm text-sky-400 hover:underline">
                  Browse courses
                </Link>
              }
            />
          )}
        </div>
      )}
    </div>
  )
}
