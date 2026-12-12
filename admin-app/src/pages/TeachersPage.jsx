import { useState } from 'react'
import Alert from '../components/ui/Alert'
import Button from '../components/ui/Button'
import ConfirmDialog from '../components/ui/ConfirmDialog'
import DataTable from '../components/ui/DataTable'
import FormModal from '../components/ui/FormModal'
import Input from '../components/ui/Input'
import LoadingScreen from '../components/ui/LoadingScreen'
import Textarea from '../components/ui/Textarea'
import { useAsync } from '../hooks/useAsync'
import { deleteTeacher, listTeachers, saveTeacher } from '../services/admin'

const emptyForm = { id: null, fullName: '', headline: '', bio: '', avatarUrl: '' }

export default function TeachersPage() {
  const { data, loading, error, refetch } = useAsync(() => listTeachers(), [])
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

  function openEdit(teacher) {
    setForm({
      id: teacher.id,
      fullName: teacher.full_name,
      headline: teacher.headline || '',
      bio: teacher.bio || '',
      avatarUrl: teacher.avatar_url || '',
    })
    setFormError('')
    setModalOpen(true)
  }

  function update(field, value) {
    setForm((previous) => ({ ...previous, [field]: value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setFormError('')
    if (!form.fullName.trim()) {
      setFormError('Full name is required.')
      return
    }
    setSaving(true)
    try {
      await saveTeacher({
        ...(form.id ? { id: form.id } : {}),
        full_name: form.fullName.trim(),
        headline: form.headline.trim() || null,
        bio: form.bio.trim() || null,
        avatar_url: form.avatarUrl.trim() || null,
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
      await deleteTeacher(deleting.id)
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
    { key: 'name', label: 'Name', render: (row) => <span className="font-medium text-slate-100">{row.full_name}</span> },
    { key: 'headline', label: 'Headline', render: (row) => row.headline || '—' },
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
          <h1 className="text-3xl font-bold">Teachers</h1>
          <p className="mt-2 text-slate-400">Manage instructor profiles shown on course pages.</p>
        </div>
        <Button onClick={openCreate}>Add teacher</Button>
      </div>

      {formError && !modalOpen && <div className="mt-6"><Alert>{formError}</Alert></div>}
      {loading && <LoadingScreen label="Loading teachers…" />}
      {error && <div className="mt-8"><Alert>{error.message}</Alert></div>}
      {!loading && !error && (
        <div className="mt-8"><DataTable columns={columns} rows={data ?? []} emptyMessage="No teachers yet." /></div>
      )}

      {modalOpen && (
        <FormModal title={form.id ? 'Edit teacher' : 'New teacher'} onClose={() => setModalOpen(false)} onSubmit={handleSubmit} submitting={saving}>
          {formError && <Alert>{formError}</Alert>}
          <Input id="teacher-name" label="Full name" value={form.fullName} onChange={(e) => update('fullName', e.target.value)} />
          <Input id="teacher-headline" label="Headline" value={form.headline} onChange={(e) => update('headline', e.target.value)} placeholder="e.g. Film & theatre actor" />
          <Textarea id="teacher-bio" label="Bio" rows={4} value={form.bio} onChange={(e) => update('bio', e.target.value)} />
          <Input id="teacher-avatar" label="Avatar URL" value={form.avatarUrl} onChange={(e) => update('avatarUrl', e.target.value)} />
        </FormModal>
      )}

      {deleting && (
        <ConfirmDialog
          title="Delete teacher?"
          message="Courses linked to this teacher will show no instructor."
          onCancel={() => setDeleting(null)}
          onConfirm={confirmDelete}
          loading={saving}
        />
      )}
    </div>
  )
}
