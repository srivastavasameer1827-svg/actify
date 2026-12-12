import { useEffect, useState } from 'react'
import Alert from '../ui/Alert'
import { getLessonUrl } from '../../services/account'

export default function LessonPlayer({ video }) {
  const [source, setSource] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    setSource(null)
    setError('')

    if (!video?.storage_path) {
      setLoading(false)
      return () => { active = false }
    }

    setLoading(true)
    getLessonUrl(video)
      .then((url) => {
        if (active) setSource(url)
      })
      .catch((loadError) => {
        if (active) setError(loadError.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => { active = false }
  }, [video?.id, video?.storage_path, video?.is_preview])

  if (loading) {
    return (
      <div className="flex aspect-video w-full items-center justify-center rounded-xl border border-slate-800 bg-slate-900 text-sm text-slate-400">
        Preparing secure video…
      </div>
    )
  }

  if (error) {
    return (
      <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
        <Alert>{error}</Alert>
      </div>
    )
  }

  if (!source) {
    return (
      <div className="flex aspect-video w-full flex-col items-center justify-center rounded-xl border border-slate-800 bg-slate-900 px-6 text-center">
        <p className="text-base font-medium text-slate-200">Video playback not available yet</p>
        <p className="mt-2 max-w-md text-sm text-slate-500">
          Upload a video for this lesson in the admin app, then it will be delivered securely.
        </p>
      </div>
    )
  }

  return (
    <video
      controls
      preload="metadata"
      src={source}
      className="aspect-video w-full rounded-xl border border-slate-800 bg-black"
    >
      Your browser does not support embedded video.
    </video>
  )
}
