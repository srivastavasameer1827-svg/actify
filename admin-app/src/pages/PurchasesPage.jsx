import Alert from '../components/ui/Alert'
import Badge from '../components/ui/Badge'
import DataTable from '../components/ui/DataTable'
import LoadingScreen from '../components/ui/LoadingScreen'
import { useAsync } from '../hooks/useAsync'
import { listCourses, listPurchases } from '../services/admin'
import { formatDate, formatPrice } from '../utils/format'

const TONES = { captured: 'success', pending: 'warning', failed: 'danger', refunded: 'neutral' }

export default function PurchasesPage() {
  const { data, loading, error } = useAsync(async () => {
    const [purchases, courses] = await Promise.all([listPurchases(), listCourses()])
    return { purchases, courses }
  }, [])

  function courseTitle(id) {
    return data?.courses.find((course) => course.id === id)?.title || '—'
  }

  const columns = [
    { key: 'date', label: 'Date', render: (row) => formatDate(row.created_at) },
    { key: 'course', label: 'Course', render: (row) => courseTitle(row.course_id) },
    { key: 'amount', label: 'Amount', render: (row) => formatPrice(row.amount_cents, row.currency) },
    { key: 'status', label: 'Status', render: (row) => <Badge tone={TONES[row.status] || 'neutral'}>{row.status}</Badge> },
    { key: 'order', label: 'Order ID', render: (row) => <span className="font-mono text-xs text-slate-500">{row.razorpay_order_id || '—'}</span> },
    { key: 'payment', label: 'Payment ID', render: (row) => <span className="font-mono text-xs text-slate-500">{row.razorpay_payment_id || '—'}</span> },
  ]

  return (
    <div>
      <h1 className="text-3xl font-bold">Purchases</h1>
      <p className="mt-2 text-slate-400">Payment records recorded by the verified webhook.</p>

      {loading && <LoadingScreen label="Loading purchases…" />}
      {error && <div className="mt-8"><Alert>{error.message}</Alert></div>}
      {!loading && !error && (
        <div className="mt-8"><DataTable columns={columns} rows={data?.purchases ?? []} emptyMessage="No purchases yet." /></div>
      )}
    </div>
  )
}
