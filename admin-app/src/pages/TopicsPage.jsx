import { useState } from 'react'
import Alert from '../components/ui/Alert'
import Button from '../components/ui/Button'
import ConfirmDialog from '../components/ui/ConfirmDialog'
import DataTable from '../components/ui/DataTable'
import FormModal from '../components/ui/FormModal'
import Input from '../components/ui/Input'
import LoadingScreen from '../components/ui/LoadingScreen'
import Select from '../components/ui/Select'
import { useAsync } from '../hooks/useAsync'
import { deleteTopic, listCourses, listTopics, saveTopic } from '../services/admin'

const emptyForm = { id: null, courseId: '', name: '' }

export default function TopicsPage() {
  const { data, loading, error, refetch } = useAsync(async () => {
    const [topics, courses] = await Promise.all([listTopics(), listCourses()])
    return { topics, courses }
  }, [])
  const [form, setForm] = useState(emptyForm)
  const [modalOpen, setModalOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const [deleting, setDeleting] = useState(null)

  const topics = data?.topics ?? []
  const courses = data?.courses ?? []

  function courseTitle(id) {
    return courses.find((course) => course.id === id)?.title || '—'
  }

  function openCreate() {
    setForm({ ...emptyForm, courseId: courses[0]?.id || '' })
    setFormError('')
    setModalOpen(true)
  }

  function openEdit(topic) {
    setForm({ id: topic.id, courseId: topic.course_id, name: topic.name })
    setFormError('')
    setModalOpen(true)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setFormError('')
    if (!form.courseId || !form.name.trim()) {
      setFormError('Course and topic name are required.')
      return
    }
    setSaving(true)
    try {
      await saveTopic({
        ...(form.id ? { id: form.id } : {}),
        course_id: form.courseId,
        name: form.name.trim(),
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
      await deleteTopic(deleting.id)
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
    { key: 'topic', label: 'Topic', render: (row) => <span className="font-medium text-slate-100">{row.name}</span> },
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
          <h1 className="text-3xl font-bold">Course topics</h1>
          <p className="mt-2 text-slate-400">The "topics covered" list shown on course pages.</p>
        </div>
        <Button onClick={openCreate} disabled={!courses.length}>Add topic</Button>
      </div>

      {formError && !modalOpen && <div className="mt-6"><Alert>{formError}</Alert></div>}
      {loading && <LoadingScreen label="Loading topics…" />}
      {error && <div className="mt-8"><Alert>{error.message}</Alert></div>}
      {!loading && !error && (
        <div className="mt-8"><DataTable columns={columns} rows={topics} emptyMessage="No topics yet." /></div>
      )}

      {modalOpen && (
        <FormModal title={form.id ? 'Edit topic' : 'New topic'} onClose={() => setModalOpen(false)} onSubmit={handleSubmit} submitting={saving}>
          {formError && <Alert>{formError}</Alert>}
          <Select id="topic-course" label="Course" value={form.courseId} onChange={(e) => setForm((p) => ({ ...p, courseId: e.target.value }))} options={courses.map((course) => ({ value: course.id, label: course.title }))} />
          <Input id="topic-name" label="Topic name" value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} />
        </FormModal>
      )}

      {deleting && (
        <ConfirmDialog title="Delete topic?" message="This removes the topic from the course page." onCancel={() => setDeleting(null)} onConfirm={confirmDelete} loading={saving} />
      )}
    </div>
  )
}
