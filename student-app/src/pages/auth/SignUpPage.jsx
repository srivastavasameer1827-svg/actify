import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import AuthLayout from '../../components/layout/AuthLayout'
import Alert from '../../components/ui/Alert'
import Button from '../../components/ui/Button'
import Input from '../../components/ui/Input'
import { useAuth } from '../../context/AuthContext'
import { validateEmail, validatePassword, validateRequired } from '../../utils/validation'

export default function SignUpPage() {
  const { signUp, isConfigured } = useAuth()
  const navigate = useNavigate()
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [success, setSuccess] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    const nextErrors = {
      fullName: validateRequired(fullName, 'Full name'),
      email: validateEmail(email),
      password: validatePassword(password),
      confirmPassword: validatePassword(confirmPassword, password),
    }
    setErrors(nextErrors)
    setFormError('')
    setSuccess('')
    if (Object.values(nextErrors).some(Boolean)) return

    if (!isConfigured) {
      setFormError('Backend is not configured yet. Add your Supabase values to .env.local.')
      return
    }

    setSubmitting(true)
    try {
      const data = await signUp({
        email: email.trim(),
        password,
        fullName: fullName.trim(),
      })
      if (data?.session) {
        navigate('/dashboard', { replace: true })
      } else {
        setSuccess('Account created. Check your email to confirm your address, then sign in.')
      }
    } catch (error) {
      setFormError(error.message || 'Unable to create your account. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Start learning acting from working professionals."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-sky-400 hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {formError && <Alert>{formError}</Alert>}
        {success && <Alert type="success">{success}</Alert>}

        <Input
          id="fullName"
          label="Full name"
          autoComplete="name"
          value={fullName}
          onChange={(event) => setFullName(event.target.value)}
          error={errors.fullName}
          placeholder="Your name"
        />

        <Input
          id="email"
          label="Email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          error={errors.email}
          placeholder="you@example.com"
        />

        <Input
          id="password"
          label="Password"
          type="password"
          autoComplete="new-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          error={errors.password}
          placeholder="At least 6 characters"
        />

        <Input
          id="confirmPassword"
          label="Confirm password"
          type="password"
          autoComplete="new-password"
          value={confirmPassword}
          onChange={(event) => setConfirmPassword(event.target.value)}
          error={errors.confirmPassword}
          placeholder="Repeat your password"
        />

        <Button type="submit" loading={submitting} className="w-full">
          Create account
        </Button>
      </form>
    </AuthLayout>
  )
}
