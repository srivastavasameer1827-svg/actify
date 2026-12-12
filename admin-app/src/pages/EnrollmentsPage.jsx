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
import { grantEnrollment, listCourses, listEnrollments, revokeEnrollment } from '../services/admin'
import { formatDate } from '../utils/format'

export default function EnrollmentsPage() {
  const { data, loading, error, refetch } = useAsync(async () => {
    const [enrollments, courses] = await Promise.all([listEnrollments(), listCourses()])
    return { enrollments, courses }
  }, [])
  const [modalOpen, setModalOpen] = useState(false)
  const [userId, setUserId] = useState('')
  const [courseId, setCourseId] = useState('')
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const [revoking, setRevoking] = useState(null)

  const courses = data?.courses ?? []

  function openCreate() {
    setUserId('')
    setCourseId(courses[0]?.id || '')
    setFormError('')
    setModalOpen(true)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setFormError('')
    if (!userId.trim() || !courseId) {
      setFormError('A valid user ID and course are required.')
      return
    }
    setSaving(true)
    try {
      await grantEnrollment({ userId: userId.trim(), courseId })
      setModalOpen(false)
      await refetch()
    } catch (saveError) {
      setFormError(saveError.message)
    } finally {
      setSaving(false)
    }
  }

  async function confirmRevoke() {
    if (!revoking) return
    setSaving(true)
    try {
      await revokeEnrollment(revoking.id)
      setRevoking(null)
      await refetch()
    } catch (revokeError) {
      setFormError(revokeError.message)
      setRevoking(null)
    } finally {
      setSaving(false)
    }
  }

  function courseTitle(id) {
    return courses.find((course) => course.id === id)?.title || '—'
  }

  const columns = [
    { key: 'user', label: 'User ID', render: (row) => <span className="font-mono text-xs text-slate-500">{row.user_id.slice(0, 8)}…</span> },
    { key: 'course', label: 'Course', render: (row) => courseTitle(row.course_id) },
    { key: 'date', label: 'Enrolled', render: (row) => formatDate(row.enrolled_at) },
    {
      key: 'actions',
      label: 'Actions',
      render: (row) => <button type="button" onClick={() => setRevoking(row)} className="text-red-400 hover:underline">Revoke</button>,
    },
  ]

  return (
    <div>
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Enrollments</h1>
          <p className="mt-2 text-slate-400">Manage who has access to each course.</p>
        </div>
        <Button onClick={openCreate} disabled={!courses.length}>Grant access</Button>
      </div>

      {formError && !modalOpen && <div className="mt-6"><Alert>{formError}</Alert></div>}
      {loading && <LoadingScreen label="Loading enrollments…" />}
      {error && <div className="mt-8"><Alert>{error.message}</Alert></div>}
      {!loading && !error && (
        <div className="mt-8"><DataTable columns={columns} rows={data?.enrollments ?? []} emptyMessage="No enrollments yet." /></div>
      )}

      {modalOpen && (
        <FormModal title="Grant course access" onClose={() => setModalOpen(false)} onSubmit={handleSubmit} submitting={saving}>
          {formError && <Alert>{formError}</Alert>}
          <Input id="enroll-user" label="User ID (UUID)" value={userId} onChange={(e) => setUserId(e.target.value)} placeholder="Paste the student's user ID" />
          <Select id="enroll-course" label="Course" value={courseId} onChange={(e) => setCourseId(e.target.value)} options={courses.map((course) => ({ value: course.id, label: course.title }))} />
        </FormModal>
      )}

      {revoking && (
        <ConfirmDialog
          title="Revoke access?"
          message="The student will lose access to this course's paid lessons."
          onCancel={() => setRevoking(null)}
          onConfirm={confirmRevoke}
          loading={saving}
        />
      )}
    </div>
  )
}
