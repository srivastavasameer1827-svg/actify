import Badge from '../ui/Badge'

export default function Curriculum({ playlists = [], videos = [], enrolled = false }) {
  if (playlists.length === 0) {
    return <p className="text-sm text-slate-500">No curriculum has been published for this course yet.</p>
  }

  return (
    <div className="space-y-4">
      {!enrolled && (
        <p className="rounded-lg border border-amber-500/30 bg-amber-500/5 px-4 py-3 text-sm text-amber-200">
          You can watch free preview lessons. Enroll to unlock the full curriculum.
        </p>
      )}

      {playlists.map((playlist) => {
        const lessons = videos.filter((video) => video.playlist_id === playlist.id)
        return (
          <div key={playlist.id} className="rounded-xl border border-slate-800 bg-slate-900">
            <div className="border-b border-slate-800 px-5 py-4">
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-semibold">
                  <span className="mr-2 text-slate-500">{playlist.sequence_number}.</span>
                  {playlist.title}
                </h3>
                <span className="text-xs text-slate-500">
                  {lessons.length} {lessons.length === 1 ? 'lesson' : 'lessons'}
                </span>
              </div>
              {playlist.description && (
                <p className="mt-1 text-sm text-slate-500">{playlist.description}</p>
              )}
            </div>

            <ul className="divide-y divide-slate-800/70">
              {lessons.length === 0 && (
                <li className="px-5 py-4 text-sm text-slate-600">No lessons available here yet.</li>
              )}
              {lessons.map((video) => (
                <li key={video.id} className="flex items-center justify-between gap-4 px-5 py-3">
                  <div>
                    <p className="text-sm text-slate-200">
                      <span className="mr-2 text-slate-500">{video.sequence_number}.</span>
                      {video.title}
                    </p>
                    {video.description && (
                      <p className="mt-1 text-xs text-slate-500">{video.description}</p>
                    )}
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    {video.is_preview && <Badge tone="success">Free preview</Badge>}
                    {video.duration_seconds ? (
                      <span className="text-xs text-slate-500">
                        {Math.round(video.duration_seconds / 60)} min
                      </span>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )
      })}
    </div>
  )
}
