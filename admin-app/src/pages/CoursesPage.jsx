import { useState } from 'react'
import Alert from '../components/ui/Alert'
import Badge from '../components/ui/Badge'
import Button from '../components/ui/Button'
import ConfirmDialog from '../components/ui/ConfirmDialog'
import DataTable from '../components/ui/DataTable'
import FormModal from '../components/ui/FormModal'
import Input from '../components/ui/Input'
import LoadingScreen from '../components/ui/LoadingScreen'
import Select from '../components/ui/Select'
import Textarea from '../components/ui/Textarea'
import { useAsync } from '../hooks/useAsync'
import {
  deleteCourse,
  listCourses,
  listTeachers,
  saveCourse,
  uploadThumbnail,
} from '../services/admin'
import { formatDate, formatPrice } from '../utils/format'

function slugify(value) {
  return (value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

const emptyForm = {
  id: null,
  title: '',
  slug: '',
  summary: '',
  description: '',
  requirements: '',
  price: '',
  currency: 'INR',
  duration: '',
  level: 'Beginner',
  teacherId: '',
  status: 'draft',
  thumbnailUrl: '',
}

export default function CoursesPage() {
  const { data, loading, error, refetch } = useAsync(async () => {
    const [courses, teachers] = await Promise.all([listCourses(), listTeachers()])
    return { courses, teachers }
  }, [])

  const [form, setForm] = useState(emptyForm)
  const [modalOpen, setModalOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const [uploading, setUploading] = useState(false)
  const [deleting, setDeleting] = useState(null)

  const courses = data?.courses ?? []
  const teachers = data?.teachers ?? []

  function openCreate() {
    setForm(emptyForm)
    setFormError('')
    setModalOpen(true)
  }

  function openEdit(course) {
    setForm({
      id: course.id,
      title: course.title,
      slug: course.slug,
      summary: course.summary || '',
      description: course.description || '',
      requirements: (course.requirements || []).join('\n'),
      price: course.price_cents ? String(course.price_cents / 100) : '',
      currency: course.currency || 'INR',
      duration: course.duration_minutes ? String(course.duration_minutes) : '',
      level: course.level || 'Beginner',
      teacherId: course.teacher_id || '',
      status: course.status || 'draft',
      thumbnailUrl: course.thumbnail_url || '',
    })
    setFormError('')
    setModalOpen(true)
  }

  function update(field, value) {
    setForm((previous) => ({ ...previous, [field]: value }))
    if (field === 'title' && !form.id) {
      setForm((previous) => ({ ...previous, title: value, slug: slugify(value) }))
    }
  }

  async function handleUpload(event) {
    const file = event.target.files?.[0]
    if (!file) return
    setUploading(true)
    setFormError('')
    try {
      const url = await uploadThumbnail(file)
      setForm((previous) => ({ ...previous, thumbnailUrl: url }))
    } catch (uploadError) {
      setFormError(uploadError.message)
    } finally {
      setUploading(false)
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setFormError('')
    if (!form.title.trim() || !form.slug.trim()) {
      setFormError('Title and slug are required.')
      return
    }
    setSaving(true)
    try {
      await saveCourse({
        ...(form.id ? { id: form.id } : {}),
        title: form.title.trim(),
        slug: form.slug.trim(),
        summary: form.summary.trim() || null,
        description: form.description.trim() || null,
        requirements: form.requirements.split('\n').map((item) => item.trim()).filter(Boolean),
        price_cents: Math.round(Number(form.price || 0) * 100),
        currency: form.currency,
        duration_minutes: Math.round(Number(form.duration || 0)),
        level: form.level,
        teacher_id: form.teacherId || null,
        status: form.status,
        thumbnail_url: form.thumbnailUrl || null,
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
      await deleteCourse(deleting.id)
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
    { key: 'title', label: 'Course', render: (row) => <span className="font-medium text-slate-100">{row.title}</span> },
    { key: 'price', label: 'Price', render: (row) => formatPrice(row.price_cents, row.currency) },
    { key: 'duration', label: 'Duration', render: (row) => `${row.duration_minutes || 0} min` },
    { key: 'level', label: 'Level' },
    { key: 'status', label: 'Status', render: (row) => <Badge tone={row.status === 'published' ? 'success' : 'neutral'}>{row.status}</Badge> },
    { key: 'created', label: 'Created', render: (row) => formatDate(row.created_at) },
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
          <h1 className="text-3xl font-bold">Courses</h1>
          <p className="mt-2 text-slate-400">Create, price and publish your acting courses.</p>
        </div>
        <Button onClick={openCreate}>Add course</Button>
      </div>

      {formError && !modalOpen && <div className="mt-6"><Alert>{formError}</Alert></div>}
      {loading && <LoadingScreen label="Loading courses…" />}
      {error && <div className="mt-8"><Alert>{error.message}</Alert></div>}

      {!loading && !error && (
        <div className="mt-8">
          <DataTable columns={columns} rows={courses} emptyMessage="No courses yet. Add your first course." />
        </div>
      )}

      {modalOpen && (
        <FormModal title={form.id ? 'Edit course' : 'New course'} onClose={() => setModalOpen(false)} onSubmit={handleSubmit} submitting={saving}>
          {formError && <Alert>{formError}</Alert>}

          <Input id="course-title" label="Title" value={form.title} onChange={(e) => update('title', e.target.value)} />
          <Input id="course-slug" label="Slug" value={form.slug} onChange={(e) => update('slug', e.target.value)} />
          <Input id="course-summary" label="Summary" value={form.summary} onChange={(e) => update('summary', e.target.value)} />
          <Textarea id="course-description" label="Description" rows={4} value={form.description} onChange={(e) => update('description', e.target.value)} />
          <Textarea id="course-requirements" label="Requirements (one per line)" rows={3} value={form.requirements} onChange={(e) => update('requirements', e.target.value)} />

          <div className="grid gap-4 sm:grid-cols-2">
            <Input id="course-price" label="Price (INR)" type="number" min="0" step="1" value={form.price} onChange={(e) => update('price', e.target.value)} />
            <Input id="course-duration" label="Duration (minutes)" type="number" min="0" value={form.duration} onChange={(e) => update('duration', e.target.value)} />
            <Select id="course-level" label="Level" value={form.level} onChange={(e) => update('level', e.target.value)} options={['Beginner', 'Intermediate', 'Advanced'].map((v) => ({ value: v, label: v }))} />
            <Select id="course-status" label="Status" value={form.status} onChange={(e) => update('status', e.target.value)} options={['draft', 'published', 'archived'].map((v) => ({ value: v, label: v }))} />
          </div>

          <Select
            id="course-teacher"
            label="Instructor"
            value={form.teacherId}
            onChange={(e) => update('teacherId', e.target.value)}
            options={[{ value: '', label: 'No instructor' }, ...teachers.map((teacher) => ({ value: teacher.id, label: teacher.full_name }))]}
          />

          <div className="space-y-1.5">
            <label htmlFor="course-thumbnail" className="block text-sm font-medium text-slate-300">Thumbnail</label>
            <input id="course-thumbnail" type="file" accept="image/*" onChange={handleUpload} className="block w-full text-xs text-slate-400 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-800 file:px-3 file:py-2 file:text-slate-200" />
            {uploading && <p className="text-xs text-slate-500">Uploading…</p>}
            {form.thumbnailUrl && <img src={form.thumbnailUrl} alt="Thumbnail preview" className="mt-2 h-24 w-40 rounded-lg object-cover" />}
          </div>
        </FormModal>
      )}

      {deleting && (
        <ConfirmDialog
          title="Delete course?"
          message={`"${deleting.title}" and its playlists, videos and topics will be removed.`}
          onCancel={() => setDeleting(null)}
          onConfirm={confirmDelete}
          loading={saving}
        />
      )}
    </div>
  )
}
