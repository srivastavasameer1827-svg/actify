import { Link } from 'react-router-dom'
import Badge from '../../components/ui/Badge'
import EmptyState from '../../components/ui/EmptyState'
import LoadingScreen from '../../components/ui/LoadingScreen'
import { useAsync } from '../../hooks/useAsync'
import { listMyPurchases } from '../../services/learning'
import { formatDate, formatPrice } from '../../utils/format'

const STATUS_TONES = {
  captured: 'success',
  pending: 'warning',
  failed: 'danger',
  refunded: 'neutral',
}

export default function PurchaseHistoryPage() {
  const { data, loading, error } = useAsync(() => listMyPurchases(), [])

  return (
    <div className="mx-auto max-w-6xl px-6 py-12">
      <h1 className="text-3xl font-bold">Purchase history</h1>
      <p className="mt-2 text-slate-400">Your verified payment records.</p>

      {loading && <LoadingScreen label="Loading purchases…" />}
      {error && <p className="mt-8 text-sm text-red-400">{error.message}</p>}

      {!loading && !error && (
        <div className="mt-8">
          {data?.length ? (
            <div className="overflow-x-auto rounded-xl border border-slate-800">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-900 text-slate-400">
                  <tr>
                    <th className="px-4 py-3 font-medium">Date</th>
                    <th className="px-4 py-3 font-medium">Course</th>
                    <th className="px-4 py-3 font-medium">Amount</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">Payment ID</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {data.map((purchase) => (
                    <tr key={purchase.id}>
                      <td className="px-4 py-3 text-slate-400">{formatDate(purchase.created_at)}</td>
                      <td className="px-4 py-3">
                        <Link to={`/courses/${purchase.courses?.slug}`} className="text-sky-400 hover:underline">
                          {purchase.courses?.title || 'Course'}
                        </Link>
                      </td>
                      <td className="px-4 py-3">{formatPrice(purchase.amount_cents, purchase.currency)}</td>
                      <td className="px-4 py-3">
                        <Badge tone={STATUS_TONES[purchase.status] || 'neutral'}>{purchase.status}</Badge>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-500">
                        {purchase.razorpay_payment_id || '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState title="No purchases yet" description="Completed payments will be listed here." />
          )}
        </div>
      )}
    </div>
  )
}
