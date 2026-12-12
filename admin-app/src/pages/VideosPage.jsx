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
import { deleteVideo, listCourses, listPlaylists, listVideos, saveVideo, uploadVideo } from '../services/admin'

const emptyForm = {
  id: null,
  courseId: '',
  playlistId: '',
  title: '',
  description: '',
  sequence: '1',
  duration: '',
  isPreview: false,
  storagePath: '',
}

export default function VideosPage() {
  const { data, loading, error, refetch } = useAsync(async () => {
    const [videos, courses, playlists] = await Promise.all([
      listVideos(),
      listCourses(),
      listPlaylists(),
    ])
    return { videos, courses, playlists }
  }, [])
  const [form, setForm] = useState(emptyForm)
  const [modalOpen, setModalOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [formError, setFormError] = useState('')
  const [deleting, setDeleting] = useState(null)

  const videos = data?.videos ?? []
  const courses = data?.courses ?? []
  const playlists = data?.playlists ?? []

  function courseTitle(id) {
    return courses.find((course) => course.id === id)?.title || '—'
  }

  function playlistTitle(id) {
    return playlists.find((playlist) => playlist.id === id)?.title || '—'
  }

  function availablePlaylists(courseId) {
    return playlists.filter((playlist) => playlist.course_id === courseId)
  }

  function openCreate() {
    const courseId = courses[0]?.id || ''
    setForm({ ...emptyForm, courseId, playlistId: availablePlaylists(courseId)[0]?.id || '' })
    setFormError('')
    setModalOpen(true)
  }

  function openEdit(video) {
    setForm({
      id: video.id,
      courseId: video.course_id,
      playlistId: video.playlist_id,
      title: video.title,
      description: video.description || '',
      sequence: String(video.sequence_number),
      duration: video.duration_seconds ? String(Math.round(video.duration_seconds / 60)) : '',
      isPreview: Boolean(video.is_preview),
      storagePath: video.storage_path || '',
    })
    setFormError('')
    setModalOpen(true)
  }

  function update(field, value) {
    setForm((previous) => {
      if (field === 'courseId') {
        const next = availablePlaylists(value)[0]?.id || ''
        return { ...previous, courseId: value, playlistId: next }
      }
      return { ...previous, [field]: value }
    })
  }

  async function handleUpload(event) {
    const file = event.target.files?.[0]
    if (!file) return
    setUploading(true)
    setFormError('')
    try {
      const path = await uploadVideo(file)
      setForm((previous) => ({ ...previous, storagePath: path }))
    } catch (uploadError) {
      setFormError(uploadError.message)
    } finally {
      setUploading(false)
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setFormError('')
    if (!form.courseId || !form.playlistId || !form.title.trim()) {
      setFormError('Course, chapter and title are required.')
      return
    }
    setSaving(true)
    try {
      await saveVideo({
        ...(form.id ? { id: form.id } : {}),
        course_id: form.courseId,
        playlist_id: form.playlistId,
        title: form.title.trim(),
        description: form.description.trim() || null,
        sequence_number: Math.max(1, Math.round(Number(form.sequence || 1))),
        duration_seconds: Math.round(Number(form.duration || 0) * 60),
        is_preview: form.isPreview,
        storage_path: form.storagePath || null,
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
      await deleteVideo(deleting.id)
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
    { key: 'title', label: 'Lesson', render: (row) => <span className="font-medium text-slate-100">{row.title}</span> },
    { key: 'course', label: 'Course', render: (row) => courseTitle(row.course_id) },
    { key: 'chapter', label: 'Chapter', render: (row) => playlistTitle(row.playlist_id) },
    {
      key: 'preview',
      label: 'Access',
      render: (row) => <Badge tone={row.is_preview ? 'success' : 'neutral'}>{row.is_preview ? 'Preview' : 'Paid'}</Badge>,
    },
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
          <h1 className="text-3xl font-bold">Videos</h1>
          <p className="mt-2 text-slate-400">Manage lessons, order and free previews.</p>
        </div>
        <Button onClick={openCreate} disabled={!courses.length || !playlists.length}>Add video</Button>
      </div>

      {formError && !modalOpen && <div className="mt-6"><Alert>{formError}</Alert></div>}
      <div className="mt-6"><Alert type="info">Paid videos are stored in a private bucket and are never served from a public URL.</Alert></div>
      {loading && <LoadingScreen label="Loading videos…" />}
      {error && <div className="mt-8"><Alert>{error.message}</Alert></div>}
      {!loading && !error && (
        <div className="mt-8"><DataTable columns={columns} rows={videos} emptyMessage="No videos yet." /></div>
      )}

      {modalOpen && (
        <FormModal title={form.id ? 'Edit video' : 'New video'} onClose={() => setModalOpen(false)} onSubmit={handleSubmit} submitting={saving}>
          {formError && <Alert>{formError}</Alert>}
          <Select id="video-course" label="Course" value={form.courseId} onChange={(e) => update('courseId', e.target.value)} options={courses.map((course) => ({ value: course.id, label: course.title }))} />
          <Select id="video-playlist" label="Chapter" value={form.playlistId} onChange={(e) => update('playlistId', e.target.value)} options={availablePlaylists(form.courseId).map((playlist) => ({ value: playlist.id, label: playlist.title }))} />
          <Input id="video-title" label="Title" value={form.title} onChange={(e) => update('title', e.target.value)} />
          <Textarea id="video-description" label="Description" rows={3} value={form.description} onChange={(e) => update('description', e.target.value)} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Input id="video-sequence" label="Sequence number" type="number" min="1" value={form.sequence} onChange={(e) => update('sequence', e.target.value)} />
            <Input id="video-duration" label="Duration (minutes)" type="number" min="0" value={form.duration} onChange={(e) => update('duration', e.target.value)} />
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-300">
            <input type="checkbox" checked={form.isPreview} onChange={(e) => update('isPreview', e.target.checked)} className="h-4 w-4 rounded border-slate-700 bg-slate-950" />
            Mark as free preview
          </label>
          <div className="space-y-1.5">
            <label htmlFor="video-file" className="block text-sm font-medium text-slate-300">Video file (private storage)</label>
            <input id="video-file" type="file" accept="video/*" onChange={handleUpload} className="block w-full text-xs text-slate-400 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-800 file:px-3 file:py-2 file:text-slate-200" />
            {uploading && <p className="text-xs text-slate-500">Uploading…</p>}
            {form.storagePath && <p className="truncate text-xs text-slate-500">Stored: {form.storagePath}</p>}
          </div>
        </FormModal>
      )}

      {deleting && (
        <ConfirmDialog title="Delete video?" message="This lesson will be removed from the playlist." onCancel={() => setDeleting(null)} onConfirm={confirmDelete} loading={saving} />
      )}
    </div>
  )
}
