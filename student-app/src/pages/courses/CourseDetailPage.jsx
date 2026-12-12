import { Link, useParams } from 'react-router-dom'
import Badge from '../../components/ui/Badge'
import Curriculum from '../../components/courses/Curriculum'
import EmptyState from '../../components/ui/EmptyState'
import LoadingScreen from '../../components/ui/LoadingScreen'
import { useAuth } from '../../context/AuthContext'
import { useAsync } from '../../hooks/useAsync'
import {
  getCourseBySlug,
  getCourseTopics,
  getPlaylists,
  getVideos,
} from '../../services/courses'
import { hasEnrollment } from '../../services/learning'
import { formatDuration, formatPrice } from '../../utils/format'

export default function CourseDetailPage() {
  const { slug } = useParams()
  const { isAuthenticated } = useAuth()

  const { data, loading, error } = useAsync(async () => {
    const course = await getCourseBySlug(slug)
    if (!course) return { course: null }
    const [topics, playlists, videos, enrolled] = await Promise.all([
      getCourseTopics(course.id),
      getPlaylists(course.id),
      getVideos(course.id),
      isAuthenticated ? hasEnrollment(course.id) : Promise.resolve(false),
    ])
    return { course, topics, playlists, videos, enrolled }
  }, [slug, isAuthenticated])

  if (loading) return <LoadingScreen label="Loading course…" />
  if (error) return <div className="mx-auto max-w-6xl px-6 py-16 text-sm text-red-400">{error.message}</div>

  if (!data?.course) {
    return (
      <div className="mx-auto max-w-6xl px-6 py-16">
        <EmptyState
          title="Course not found"
          description="This course may have been unpublished. Browse the catalog for other courses."
          action={
            <Link to="/courses" className="text-sm text-sky-400 hover:underline">
              Browse courses
            </Link>
          }
        />
      </div>
    )
  }

  const { course, topics = [], playlists = [], videos = [], enrolled } = data
  const previews = videos.filter((video) => video.is_preview)

  return (
    <div className="mx-auto max-w-6xl px-6 py-12">
      <Link to="/courses" className="text-sm text-slate-400 hover:text-white">
        ← All courses
      </Link>

      <div className="mt-6 grid gap-10 lg:grid-cols-[1.4fr_1fr]">
        <div>
          <div className="flex flex-wrap gap-2">
            {course.level && <Badge tone="info">{course.level}</Badge>}
            {enrolled && <Badge tone="success">Enrolled</Badge>}
          </div>
          <h1 className="mt-4 text-3xl font-bold sm:text-4xl">{course.title}</h1>
          {course.summary && <p className="mt-4 text-lg text-slate-400">{course.summary}</p>}

          <div className="mt-6 aspect-video w-full overflow-hidden rounded-xl border border-slate-800 bg-slate-900">
            {course.thumbnail_url ? (
              <img src={course.thumbnail_url} alt="" className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-slate-500">
                No thumbnail yet
              </div>
            )}
          </div>

          {course.description && (
            <section className="mt-10">
              <h2 className="text-xl font-semibold">About this course</h2>
              <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-400">
                {course.description}
              </p>
            </section>
          )}

          {topics.length > 0 && (
            <section className="mt-10">
              <h2 className="text-xl font-semibold">Topics covered</h2>
              <div className="mt-4 flex flex-wrap gap-2">
                {topics.map((topic) => (
                  <Badge key={topic.id}>{topic.name}</Badge>
                ))}
              </div>
            </section>
          )}

          {course.requirements?.length > 0 && (
            <section className="mt-10">
              <h2 className="text-xl font-semibold">Requirements</h2>
              <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-slate-400">
                {course.requirements.map((item, index) => (
                  <li key={index}>{item}</li>
                ))}
              </ul>
            </section>
          )}

          <section className="mt-10">
            <h2 className="text-xl font-semibold">Curriculum</h2>
            <div className="mt-4">
              <Curriculum playlists={playlists} videos={videos} enrolled={enrolled} />
            </div>
          </section>
        </div>

        <aside className="lg:sticky lg:top-6 lg:self-start">
          <div className="rounded-xl border border-slate-800 bg-slate-900 p-6">
            <p className="text-3xl font-bold">
              {course.price_cents === 0 ? 'Free' : formatPrice(course.price_cents, course.currency)}
            </p>
            <div className="mt-4 space-y-2 border-t border-slate-800 pt-4 text-sm text-slate-400">
              <p>Duration: {formatDuration(course.duration_minutes)}</p>
              <p>
                Instructor:{' '}
                <span className="text-slate-200">{course.teachers?.full_name || 'To be announced'}</span>
              </p>
              <p>{videos.length} lesson{videos.length === 1 ? '' : 's'} accessible</p>
            </div>

            <div className="mt-6">
              {enrolled ? (
                <Link
                  to={`/learn/${course.slug}`}
                  className="block rounded-lg bg-emerald-500 px-4 py-2.5 text-center text-sm font-medium text-white hover:bg-emerald-400"
                >
                  Go to course
                </Link>
              ) : (
                <Link
                  to={`/checkout/${course.slug}`}
                  className="block rounded-lg bg-sky-500 px-4 py-2.5 text-center text-sm font-medium text-white hover:bg-sky-400"
                >
                  {course.price_cents === 0 ? 'Enroll for free' : 'Buy course'}
                </Link>
              )}
            </div>

            {previews.length > 0 && (
              <div className="mt-6 border-t border-slate-800 pt-5">
                <p className="text-sm font-medium">Free previews</p>
                <ul className="mt-2 space-y-2">
                  {previews.map((video) => (
                    <li key={video.id}>
                      <Link
                        to={`/learn/${course.slug}?lesson=${video.id}`}
                        className="text-sm text-sky-400 hover:underline"
                      >
                        ▶ {video.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {course.teachers?.avatar_url && (
              <div className="mt-6 flex items-center gap-3 border-t border-slate-800 pt-5">
                <img
                  src={course.teachers.avatar_url}
                  alt=""
                  className="h-10 w-10 rounded-full object-cover"
                />
                <div>
                  <p className="text-sm font-medium">{course.teachers.full_name}</p>
                  <p className="text-xs text-slate-500">Instructor</p>
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  )
}
