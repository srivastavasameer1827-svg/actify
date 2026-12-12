const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function validateEmail(value) {
  const email = (value || '').trim()
  if (!email) return 'Email is required.'
  if (!EMAIL_PATTERN.test(email)) return 'Enter a valid email address.'
  return ''
}

export function validatePassword(value, confirm) {
  if (!value) return 'Password is required.'
  if (value.length < 6) return 'Password must be at least 6 characters.'
  if (confirm !== undefined && value !== confirm) return 'Passwords do not match.'
  return ''
}

export function validateRequired(value, label) {
  return (value || '').trim() ? '' : `${label} is required.`
}
