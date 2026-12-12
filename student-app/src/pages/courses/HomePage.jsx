import { Link } from 'react-router-dom'
import CourseCard from '../../components/courses/CourseCard'
import EmptyState from '../../components/ui/EmptyState'
import LoadingScreen from '../../components/ui/LoadingScreen'
import { useAuth } from '../../context/AuthContext'
import { useAsync } from '../../hooks/useAsync'
import { listCourses } from '../../services/courses'

export default function HomePage() {
  const { isAuthenticated } = useAuth()
  const { data: courses, loading, error } = useAsync(() => listCourses({ sort: 'newest' }), [])

  return (
    <div>
      <section className="border-b border-slate-800 bg-gradient-to-b from-slate-900 to-slate-950">
        <div className="mx-auto max-w-6xl px-6 py-20">
          <p className="text-sm font-medium uppercase tracking-widest text-sky-400">Acting courses</p>
          <h1 className="mt-4 max-w-3xl text-4xl font-bold leading-tight sm:text-5xl">
            Learn acting, on your schedule.
          </h1>
          <p className="mt-5 max-w-2xl text-lg text-slate-400">
            Practical, structured training from working professionals. Watch free previews, then
            enroll to unlock every lesson.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              to="/courses"
              className="rounded-lg bg-sky-500 px-5 py-2.5 text-sm font-medium text-white hover:bg-sky-400"
            >
              Browse courses
            </Link>
            {!isAuthenticated && (
              <Link
                to="/signup"
                className="rounded-lg border border-slate-700 px-5 py-2.5 text-sm font-medium text-slate-200 hover:bg-slate-800"
              >
                Create an account
              </Link>
            )}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 py-16">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-semibold">Latest courses</h2>
            <p className="mt-1 text-sm text-slate-500">Start with a free preview, enroll when you are ready.</p>
          </div>
          <Link to="/courses" className="text-sm text-sky-400 hover:underline">
            View all
          </Link>
        </div>

        {loading && <LoadingScreen label="Loading courses…" />}
        {error && <p className="mt-6 text-sm text-red-400">{error.message}</p>}

        {!loading && !error && (
          <div className="mt-8">
            {courses?.length ? (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {courses.slice(0, 6).map((course) => (
                  <CourseCard key={course.id} course={course} />
                ))}
              </div>
            ) : (
              <EmptyState
                title="No courses published yet"
                description="Courses will appear here as soon as the admin publishes them."
                action={
                  <Link to="/courses" className="text-sm text-sky-400 hover:underline">
                    Go to course catalog
                  </Link>
                }
              />
            )}
          </div>
        )}
      </section>
    </div>
  )
}
