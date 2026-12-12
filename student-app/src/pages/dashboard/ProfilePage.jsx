import { useEffect, useState } from 'react'
import Alert from '../../components/ui/Alert'
import Button from '../../components/ui/Button'
import Input from '../../components/ui/Input'
import { useAuth } from '../../context/AuthContext'
import { updateProfile } from '../../services/account'

export default function ProfilePage() {
  const { user, profile } = useAuth()
  const [values, setValues] = useState({ fullName: '', phone: '', avatarUrl: '' })
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    setValues({
      fullName: profile?.full_name || '',
      phone: profile?.phone || '',
      avatarUrl: profile?.avatar_url || '',
    })
  }, [profile])

  function update(field, value) {
    setValues((previous) => ({ ...previous, [field]: value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setMessage('')
    setError('')
    if (!user) return
    setSaving(true)
    try {
      await updateProfile(user.id, values)
      setMessage('Profile saved.')
    } catch (saveError) {
      setError(saveError.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-6 py-12">
      <h1 className="text-3xl font-bold">Profile</h1>
      <p className="mt-2 text-slate-400">Update the details shown on your account.</p>

      <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-5 rounded-xl border border-slate-800 bg-slate-900 p-6">
        {message && <Alert type="success">{message}</Alert>}
        {error && <Alert>{error}</Alert>}

        <Input
          id="profile-name"
          label="Full name"
          value={values.fullName}
          onChange={(event) => update('fullName', event.target.value)}
        />
        <Input
          id="profile-email"
          label="Email"
          value={user?.email || ''}
          disabled
          className="opacity-60"
        />
        <Input
          id="profile-phone"
          label="Phone"
          value={values.phone}
          onChange={(event) => update('phone', event.target.value)}
        />
        <Input
          id="profile-avatar"
          label="Avatar URL"
          value={values.avatarUrl}
          onChange={(event) => update('avatarUrl', event.target.value)}
          placeholder="https://…"
        />

        <Button type="submit" loading={saving}>
          Save changes
        </Button>
      </form>
    </div>
  )
}
