import { useState } from 'react'
import Alert from '../components/ui/Alert'
import Badge from '../components/ui/Badge'
import Button from '../components/ui/Button'
import ConfirmDialog from '../components/ui/ConfirmDialog'
import DataTable from '../components/ui/DataTable'
import FormModal from '../components/ui/FormModal'
import Input from '../components/ui/Input'
import LoadingScreen from '../components/ui/LoadingScreen'
import Textarea from '../components/ui/Textarea'
import { useAsync } from '../hooks/useAsync'
import { deleteAnnouncement, listAnnouncements, saveAnnouncement } from '../services/admin'
import { formatDate } from '../utils/format'

const emptyForm = { id: null, title: '', body: '', published: false }

export default function AnnouncementsPage() {
  const { data, loading, error, refetch } = useAsync(() => listAnnouncements(), [])
  const [form, setForm] = useState(emptyForm)
  const [modalOpen, setModalOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const [deleting, setDeleting] = useState(null)

  function openCreate() {
    setForm(emptyForm)
    setFormError('')
    setModalOpen(true)
  }

  function openEdit(item) {
    setForm({ id: item.id, title: item.title, body: item.body, published: item.is_published })
    setFormError('')
    setModalOpen(true)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setFormError('')
    if (!form.title.trim() || !form.body.trim()) {
      setFormError('Title and body are required.')
      return
    }
    setSaving(true)
    try {
      await saveAnnouncement({
        ...(form.id ? { id: form.id } : {}),
        title: form.title.trim(),
        body: form.body.trim(),
        is_published: form.published,
        published_at: form.published ? (data?.find((item) => item.id === form.id)?.published_at || new Date().toISOString()) : null,
      })
      setModalOpen(false)
      await refetch()
    } catch (saveError) {
      setFormError(saveError.message)
    } finally {
      setSaving(false)
    }
  }

  async function confirmDelete() {
    if (!deleting) return
    setSaving(true)
    try {
      await deleteAnnouncement(deleting.id)
      setDeleting(null)
      await refetch()
    } catch (deleteError) {
      setFormError(deleteError.message)
      setDeleting(null)
    } finally {
      setSaving(false)
    }
  }

  const columns = [
    { key: 'title', label: 'Title', render: (row) => <span className="font-medium text-slate-100">{row.title}</span> },
    { key: 'published', label: 'Status', render: (row) => <Badge tone={row.is_published ? 'success' : 'neutral'}>{row.is_published ? 'Published' : 'Draft'}</Badge> },
    { key: 'date', label: 'Published', render: (row) => formatDate(row.published_at) },
    {
      key: 'actions',
      label: 'Actions',
      render: (row) => (
        <div className="flex gap-3">
          <button type="button" onClick={() => openEdit(row)} className="text-sky-400 hover:underline">Edit</button>
          <button type="button" onClick={() => setDeleting(row)} className="text-red-400 hover:underline">Delete</button>
        </div>
      ),
    },
  ]

  return (
    <div>
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Announcements</h1>
          <p className="mt-2 text-slate-400">Publish updates visible to students.</p>
        </div>
        <Button onClick={openCreate}>Add announcement</Button>
      </div>

      {formError && !modalOpen && <div className="mt-6"><Alert>{formError}</Alert></div>}
      {loading && <LoadingScreen label="Loading announcements…" />}
      {error && <div className="mt-8"><Alert>{error.message}</Alert></div>}
      {!loading && !error && (
        <div className="mt-8"><DataTable columns={columns} rows={data ?? []} emptyMessage="No announcements yet." /></div>
      )}

      {modalOpen && (
        <FormModal title={form.id ? 'Edit announcement' : 'New announcement'} onClose={() => setModalOpen(false)} onSubmit={handleSubmit} submitting={saving}>
          {formError && <Alert>{formError}</Alert>}
          <Input id="announcement-title" label="Title" value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} />
          <Textarea id="announcement-body" label="Body" rows={6} value={form.body} onChange={(e) => setForm((p) => ({ ...p, body: e.target.value }))} />
          <label className="flex items-center gap-2 text-sm text-slate-300">
            <input type="checkbox" checked={form.published} onChange={(e) => setForm((p) => ({ ...p, published: e.target.checked }))} className="h-4 w-4 rounded border-slate-700 bg-slate-950" />
            Publish immediately
          </label>
        </FormModal>
      )}

      {deleting && (
        <ConfirmDialog title="Delete announcement?" message="This removes the announcement permanently." onCancel={() => setDeleting(null)} onConfirm={confirmDelete} loading={saving} />
      )}
    </div>
  )
}
