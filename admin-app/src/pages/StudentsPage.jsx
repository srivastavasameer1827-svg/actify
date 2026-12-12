import Alert from '../components/ui/Alert'
import Badge from '../components/ui/Badge'
import DataTable from '../components/ui/DataTable'
import LoadingScreen from '../components/ui/LoadingScreen'
import { useAsync } from '../hooks/useAsync'
import { listStudents } from '../services/admin'
import { formatDate } from '../utils/format'

export default function StudentsPage() {
  const { data, loading, error } = useAsync(() => listStudents(), [])

  const columns = [
    { key: 'name', label: 'Student', render: (row) => <span className="font-medium text-slate-100">{row.full_name || 'Unnamed'}</span> },
    { key: 'id', label: 'User ID', render: (row) => <span className="font-mono text-xs text-slate-500">{row.id.slice(0, 8)}…</span> },
    { key: 'phone', label: 'Phone', render: (row) => row.phone || '—' },
    { key: 'role', label: 'Role', render: (row) => <Badge tone={row.role === 'admin' ? 'info' : 'neutral'}>{row.role}</Badge> },
    { key: 'joined', label: 'Joined', render: (row) => formatDate(row.created_at) },
  ]

  return (
    <div>
      <h1 className="text-3xl font-bold">Students</h1>
      <p className="mt-2 text-slate-400">Registered accounts on the platform.</p>

      {loading && <LoadingScreen label="Loading students…" />}
      {error && <div className="mt-8"><Alert>{error.message}</Alert></div>}
      {!loading && !error && (
        <div className="mt-8"><DataTable columns={columns} rows={data ?? []} emptyMessage="No students registered yet." /></div>
      )}
    </div>
  )
}
