import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import Alert from '../../components/ui/Alert'
import Button from '../../components/ui/Button'
import { useAuth } from '../../context/AuthContext'
import { useAsync } from '../../hooks/useAsync'
import { getCourseBySlug } from '../../services/courses'
import { createOrder, enrollFree, loadRazorpayScript, verifyPayment } from '../../services/payment'
import { formatPrice } from '../../utils/format'

export default function CheckoutPage() {
  const { slug } = useParams()
  const navigate = useNavigate()
  const { isAuthenticated, isConfigured } = useAuth()
  const { data: course, loading } = useAsync(() => getCourseBySlug(slug), [slug])
  const [paying, setPaying] = useState(false)
  const [error, setError] = useState('')

  if (!isAuthenticated) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-16">
        <Link to={`/courses/${slug}`} className="text-sm text-slate-400 hover:text-white">
          ← Back to course
        </Link>
        <div className="mt-8">
          <Alert type="info">
            Please{' '}
            <Link to="/login" className="font-medium underline">
              sign in
            </Link>{' '}
            to purchase this course.
          </Alert>
        </div>
      </div>
    )
  }

  async function handlePay() {
    if (!course || paying) return
    setError('')
    setPaying(true)

    try {
      if (course.price_cents === 0) {
        await enrollFree(course.id)
        navigate('/my-courses', { state: { purchased: true } })
        return
      }

      const order = await createOrder(course.id)
      await loadRazorpayScript()

      const razorpay = new window.Razorpay({
        key: order.keyId,
        amount: order.amount,
        currency: order.currency,
        name: 'Acting Platform',
        description: order.courseTitle,
        order_id: order.orderId,
        theme: { color: '#0ea5e9' },
        modal: { ondismiss: () => setPaying(false) },
        handler: async (response) => {
          try {
            await verifyPayment({
              courseId: course.id,
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
            })
            navigate('/my-courses', { state: { purchased: true } })
          } catch (verificationError) {
            setPaying(false)
            setError(verificationError.message)
          }
        },
      })

      razorpay.on('payment.failed', (event) => {
        setPaying(false)
        setError(event?.error?.description || 'Payment failed. Please try again.')
      })

      razorpay.open()
    } catch (paymentError) {
      setError(paymentError.message)
      setPaying(false)
    }
  }

  return (
    <div className="mx-auto max-w-3xl px-6 py-16">
      <Link to={`/courses/${slug}`} className="text-sm text-slate-400 hover:text-white">
        ← Back to course
      </Link>
      <h1 className="mt-6 text-3xl font-bold">Secure checkout</h1>

      {loading && <p className="mt-8 text-sm text-slate-400">Loading…</p>}

      {!loading && course && (
        <div className="mt-8 rounded-xl border border-slate-800 bg-slate-900 p-6">
          <p className="text-lg font-medium">{course.title}</p>
          <p className="mt-1 text-sm text-slate-400">
            Amount: {formatPrice(course.price_cents, course.currency)}
          </p>

          {error && <div className="mt-5"><Alert>{error}</Alert></div>}

          <div className="mt-6">
            <Button onClick={handlePay} loading={paying} disabled={!isConfigured}>
              {course.price_cents === 0
                ? 'Enroll for free'
                : `Pay ${formatPrice(course.price_cents, course.currency)}`}
            </Button>
          </div>

          <p className="mt-5 text-xs text-slate-500">
            Payment is processed by Razorpay. Your enrollment is created only after the payment
            signature is verified on the server — never from this page alone.
          </p>
        </div>
      )}
    </div>
  )
}
