import EmptyState from '../../components/ui/EmptyState'
import LoadingScreen from '../../components/ui/LoadingScreen'
import { useAsync } from '../../hooks/useAsync'
import { listAnnouncements } from '../../services/account'
import { formatDate } from '../../utils/format'

export default function AnnouncementsPage() {
  const { data, loading, error } = useAsync(() => listAnnouncements(), [])

  return (
    <div className="mx-auto max-w-3xl px-6 py-12">
      <h1 className="text-3xl font-bold">Announcements</h1>
      <p className="mt-2 text-slate-400">News and updates from the platform.</p>

      {loading && <LoadingScreen label="Loading announcements…" />}
      {error && <p className="mt-8 text-sm text-red-400">{error.message}</p>}

      {!loading && !error && (
        <div className="mt-8 space-y-4">
          {data?.length ? (
            data.map((item) => (
              <article key={item.id} className="rounded-xl border border-slate-800 bg-slate-900 p-6">
                <h2 className="text-lg font-semibold">{item.title}</h2>
                <p className="mt-1 text-xs text-slate-500">{formatDate(item.published_at)}</p>
                <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-300">{item.body}</p>
              </article>
            ))
          ) : (
            <EmptyState title="No announcements yet" description="Published announcements will appear here." />
          )}
        </div>
      )}
    </div>
  )
}
