import { useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import Alert from '../../components/ui/Alert'
import Badge from '../../components/ui/Badge'
import LoadingScreen from '../../components/ui/LoadingScreen'
import LessonPlayer from '../../components/video/LessonPlayer'
import { useAsync } from '../../hooks/useAsync'
import { getCourseBySlug, getPlaylists, getVideos } from '../../services/courses'
import { hasEnrollment, listMyProgress, setLessonProgress } from '../../services/learning'

export default function LearnPage() {
  const { slug } = useParams()
  const [searchParams] = useSearchParams()
  const lessonId = searchParams.get('lesson')
  const [refresh, setRefresh] = useState(0)
  const [actionError, setActionError] = useState('')

  const { data, loading, error } = useAsync(async () => {
    const course = await getCourseBySlug(slug)
    if (!course) return { course: null }
    const [playlists, videos, progress, enrolled] = await Promise.all([
      getPlaylists(course.id),
      getVideos(course.id),
      listMyProgress(course.id),
      hasEnrollment(course.id),
    ])
    return { course, playlists, videos, progress, enrolled }
  }, [slug, refresh])

  if (loading) return <LoadingScreen label="Loading lesson…" />
  if (error) return <div className="mx-auto max-w-6xl px-6 py-16 text-sm text-red-400">{error.message}</div>

  if (!data?.course) {
    return (
      <div className="mx-auto max-w-6xl px-6 py-16">
        <p className="text-lg font-medium">Course unavailable</p>
        <Link to="/my-courses" className="mt-3 inline-block text-sm text-sky-400 hover:underline">
          Back to My Courses
        </Link>
      </div>
    )
  }

  const { course, playlists, videos, progress, enrolled } = data
  const activeVideo = lessonId ? videos.find((video) => video.id === lessonId) : videos[0]
  const activeProgress = progress.find((item) => item.video_id === activeVideo?.id)

  async function markComplete() {
    if (!activeVideo) return
    setActionError('')
    try {
      await setLessonProgress(activeVideo.id, true)
      setRefresh((value) => value + 1)
    } catch (saveError) {
      setActionError(saveError.message)
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-6 py-10">
      <Link to="/my-courses" className="text-sm text-slate-400 hover:text-white">
        ← My Courses
      </Link>
      <h1 className="mt-4 text-2xl font-bold">{course.title}</h1>

      {!enrolled && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-500/30 bg-amber-500/5 px-4 py-3">
          <p className="text-sm text-amber-200">
            You are watching a free preview. Enroll to unlock every lesson in this course.
          </p>
          <Link
            to={`/courses/${course.slug}`}
            className="text-sm font-medium text-sky-400 hover:underline"
          >
            View course →
          </Link>
        </div>
      )}

      <div className="mt-6 grid gap-8 lg:grid-cols-[1.6fr_1fr]">
        <div>
          {activeVideo ? (
            <>
              <LessonPlayer video={activeVideo} />
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold">{activeVideo.title}</h2>
                  {activeVideo.description && (
                    <p className="mt-1 text-sm text-slate-400">{activeVideo.description}</p>
                  )}
                  <div className="mt-2 flex gap-2">
                    {activeVideo.is_preview && <Badge tone="success">Free preview</Badge>}
                    {activeProgress?.completed && <Badge tone="info">Completed</Badge>}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={markComplete}
                  disabled={activeProgress?.completed}
                  className="rounded-lg border border-slate-700 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {activeProgress?.completed ? 'Completed' : 'Mark complete'}
                </button>
              </div>
              {actionError && <div className="mt-4"><Alert>{actionError}</Alert></div>}
            </>
          ) : (
            <Alert>
              This lesson is locked. Only free previews and lessons from enrolled courses can be
              played.
            </Alert>
          )}
        </div>

        <aside className="rounded-xl border border-slate-800 bg-slate-900">
          <div className="border-b border-slate-800 px-5 py-4">
            <h2 className="font-semibold">Lessons</h2>
            <p className="mt-1 text-xs text-slate-500">Select a lesson to play it.</p>
          </div>
          <div className="max-h-[70vh] overflow-y-auto">
            {playlists.map((playlist) => (
              <div key={playlist.id}>
                <p className="border-b border-slate-800/70 bg-slate-900/60 px-5 py-3 text-sm font-medium text-slate-300">
                  {playlist.sequence_number}. {playlist.title}
                </p>
                <ul className="divide-y divide-slate-800/70">
                  {videos
                    .filter((video) => video.playlist_id === playlist.id)
                    .map((video) => {
                      const isActive = video.id === activeVideo?.id
                      const done = progress.some((item) => item.video_id === video.id && item.completed)
                      return (
                        <li key={video.id}>
                          <Link
                            to={`/learn/${slug}?lesson=${video.id}`}
                            className={`flex items-center justify-between gap-3 px-5 py-3 text-sm ${
                              isActive ? 'bg-slate-800 text-white' : 'text-slate-300 hover:bg-slate-800/40'
                            }`}
                          >
                            <span>
                              {video.sequence_number}. {video.title}
                            </span>
                            <span className="flex items-center gap-2">
                              {done && <span className="text-xs text-emerald-400">✓</span>}
                              {video.is_preview && <span className="text-xs text-sky-400">Preview</span>}
                            </span>
                          </Link>
                        </li>
                      )
                    })}
                </ul>
              </div>
            ))}
            {playlists.length === 0 && (
              <p className="px-5 py-6 text-sm text-slate-500">No lessons available yet.</p>
            )}
          </div>
        </aside>
      </div>
    </div>
  )
}
