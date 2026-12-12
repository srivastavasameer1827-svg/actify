import { useState } from 'react'
import Alert from '../components/ui/Alert'
import Button from '../components/ui/Button'
import ConfirmDialog from '../components/ui/ConfirmDialog'
import DataTable from '../components/ui/DataTable'
import FormModal from '../components/ui/FormModal'
import Input from '../components/ui/Input'
import LoadingScreen from '../components/ui/LoadingScreen'
import Select from '../components/ui/Select'
import Textarea from '../components/ui/Textarea'
import { useAsync } from '../hooks/useAsync'
import { deletePlaylist, listCourses, listPlaylists, savePlaylist } from '../services/admin'

const emptyForm = { id: null, courseId: '', title: '', description: '', sequence: '1' }

export default function PlaylistsPage() {
  const { data, loading, error, refetch } = useAsync(async () => {
    const [playlists, courses] = await Promise.all([listPlaylists(), listCourses()])
    return { playlists, courses }
  }, [])
  const [form, setForm] = useState(emptyForm)
  const [modalOpen, setModalOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const [deleting, setDeleting] = useState(null)

  const playlists = data?.playlists ?? []
  const courses = data?.courses ?? []

  function courseTitle(id) {
    return courses.find((course) => course.id === id)?.title || '—'
  }

  function openCreate() {
    setForm({ ...emptyForm, courseId: courses[0]?.id || '' })
    setFormError('')
    setModalOpen(true)
  }

  function openEdit(playlist) {
    setForm({
      id: playlist.id,
      courseId: playlist.course_id,
      title: playlist.title,
      description: playlist.description || '',
      sequence: String(playlist.sequence_number),
    })
    setFormError('')
    setModalOpen(true)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setFormError('')
    if (!form.courseId || !form.title.trim()) {
      setFormError('Course and title are required.')
      return
    }
    setSaving(true)
    try {
      await savePlaylist({
        ...(form.id ? { id: form.id } : {}),
        course_id: form.courseId,
        title: form.title.trim(),
        description: form.description.trim() || null,
        sequence_number: Math.max(1, Math.round(Number(form.sequence || 1))),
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
      await deletePlaylist(deleting.id)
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
    { key: 'order', label: '#', render: (row) => row.sequence_number },
    { key: 'title', label: 'Chapter', render: (row) => <span className="font-medium text-slate-100">{row.title}</span> },
    { key: 'course', label: 'Course', render: (row) => courseTitle(row.course_id) },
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
          <h1 className="text-3xl font-bold">Playlists</h1>
          <p className="mt-2 text-slate-400">Organise each course into chapters.</p>
        </div>
        <Button onClick={openCreate} disabled={!courses.length}>Add chapter</Button>
      </div>

      {formError && !modalOpen && <div className="mt-6"><Alert>{formError}</Alert></div>}
      {loading && <LoadingScreen label="Loading playlists…" />}
      {error && <div className="mt-8"><Alert>{error.message}</Alert></div>}
      {!loading && !error && (
        <div className="mt-8"><DataTable columns={columns} rows={playlists} emptyMessage="No chapters yet." /></div>
      )}

      {modalOpen && (
        <FormModal title={form.id ? 'Edit chapter' : 'New chapter'} onClose={() => setModalOpen(false)} onSubmit={handleSubmit} submitting={saving}>
          {formError && <Alert>{formError}</Alert>}
          <Select id="playlist-course" label="Course" value={form.courseId} onChange={(e) => setForm((p) => ({ ...p, courseId: e.target.value }))} options={courses.map((course) => ({ value: course.id, label: course.title }))} />
          <Input id="playlist-title" label="Title" value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} />
          <Textarea id="playlist-description" label="Description" rows={3} value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} />
          <Input id="playlist-sequence" label="Sequence number" type="number" min="1" value={form.sequence} onChange={(e) => setForm((p) => ({ ...p, sequence: e.target.value }))} />
        </FormModal>
      )}

      {deleting && (
        <ConfirmDialog title="Delete chapter?" message="Videos in this chapter will also be deleted." onCancel={() => setDeleting(null)} onConfirm={confirmDelete} loading={saving} />
      )}
    </div>
  )
}
