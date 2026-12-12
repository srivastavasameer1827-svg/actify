export default function Alert({ type = 'error', children }) {
  const styles = {
    error: 'border-red-500/40 bg-red-500/10 text-red-300',
    success: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300',
    info: 'border-sky-500/40 bg-sky-500/10 text-sky-300',
  }

  return (
    <div className={`rounded-lg border px-3 py-2 text-sm ${styles[type] || styles.error}`} role="status">
      {children}
    </div>
  )
}
