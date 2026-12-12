const VARIANTS = {
  primary: 'bg-sky-500 text-white hover:bg-sky-400',
  secondary: 'border border-slate-700 text-slate-200 hover:bg-slate-800',
  ghost: 'text-slate-300 hover:text-white',
  danger: 'border border-red-500/40 text-red-300 hover:bg-red-500/10',
}

export default function Button({
  variant = 'primary',
  className = '',
  loading = false,
  disabled,
  children,
  ...props
}) {
  return (
    <button
      className={`inline-flex items-center justify-center rounded-lg px-4 py-2 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${VARIANTS[variant]} ${className}`}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? 'Please wait…' : children}
    </button>
  )
}
