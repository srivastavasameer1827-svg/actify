import { useState } from 'react'
import Alert from '../components/ui/Alert'
import Badge from '../components/ui/Badge'
import DataTable from '../components/ui/DataTable'
import FormModal from '../components/ui/FormModal'
import LoadingScreen from '../components/ui/LoadingScreen'
import Select from '../components/ui/Select'
import { useAuth } from '../context/AuthContext'
import { useAsync } from '../hooks/useAsync'
import { listProfiles, setUserRole } from '../services/admin'
import { formatDate } from '../utils/format'

const ROLES = [
  { value: 'student', label: 'Student' },
  { value: 'admin', label: 'Admin' },
  { value: 'super_admin', label: 'Super admin' },
]

const TONES = { student: 'neutral', admin: 'info', super_admin: 'success' }

export default function AdminsPage() {
  const { role, user } = useAuth()
  const { data, loading, error, refetch } = useAsync(() => listProfiles(), [])
  const [editing, setEditing] = useState(null)
  const [nextRole, setNextRole] = useState('student')
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')

  if (role !== 'super_admin') {
    return (
      <div className="rounded-xl border border-slate-800 bg-slate-900 p-8 text-center">
        <p className="text-lg font-semibold">Super admin only</p>
        <p className="mt-2 text-sm text-slate-400">Only a super admin can manage platform roles.</p>
      </div>
    )
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setFormError('')
    setSaving(true)
    try {
      await setUserRole(editing.id, nextRole)
      setEditing(null)
      await refetch()
    } catch (saveError) {
      setFormError(saveError.message)
    } finally {
      setSaving(false)
    }
  }

  const columns = [
    { key: 'name', label: 'Name', render: (row) => <span className="font-medium text-slate-100">{row.full_name || 'Unnamed'}</span> },
    { key: 'id', label: 'User ID', render: (row) => <span className="font-mono text-xs text-slate-500">{row.id.slice(0, 8)}…</span> },
    { key: 'role', label: 'Role', render: (row) => <Badge tone={TONES[row.role]}>{row.role}</Badge> },
    { key: 'joined', label: 'Joined', render: (row) => formatDate(row.created_at) },
    {
      key: 'actions',
      label: 'Actions',
      render: (row) => (
        <button
          type="button"
          onClick={() => { setEditing(row); setNextRole(row.role); setFormError('') }}
          className="text-sky-400 hover:underline"
          disabled={row.id === user?.id}
        >
          Change role
        </button>
      ),
    },
  ]

  return (
    <div>
      <h1 className="text-3xl font-bold">Admins & roles</h1>
      <p className="mt-2 text-slate-400">Promote students to admins or revoke access — no Supabase access needed.</p>

      {formError && <div className="mt-6"><Alert>{formError}</Alert></div>}
      {loading && <LoadingScreen label="Loading accounts…" />}
      {error && <div className="mt-8"><Alert>{error.message}</Alert></div>}
      {!loading && !error && (
        <div className="mt-8"><DataTable columns={columns} rows={data ?? []} emptyMessage="No accounts yet." /></div>
      )}

      {editing && (
        <FormModal title={`Change role — ${editing.full_name || 'Unnamed'}`} onClose={() => setEditing(null)} onSubmit={handleSubmit} submitting={saving}>
          {formError && <Alert>{formError}</Alert>}
          <Select id="user-role" label="New role" value={nextRole} onChange={(e) => setNextRole(e.target.value)} options={ROLES} />
          <p className="text-xs text-slate-500">Only super admins can change roles. The last super admin cannot be demoted.</p>
        </FormModal>
      )}
    </div>
  )
}
