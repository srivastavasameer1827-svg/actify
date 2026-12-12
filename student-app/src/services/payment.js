import { isSupabaseConfigured, supabase } from '../lib/supabase'

const FUNCTION_NAME = import.meta.env.VITE_PAYMENT_FUNCTION_NAME || 'payment-api'

async function invoke(body) {
  if (!isSupabaseConfigured) throw new Error('Backend is not configured.')
  const { data, error } = await supabase.functions.invoke(FUNCTION_NAME, { body })
  if (error) {
    let message = error.message || 'Payment request failed.'
    try {
      if (error.context instanceof Response) {
        const details = await error.context.json()
        message = details.error || message
      }
    } catch {
      // Keep the original error message.
    }
    throw new Error(message)
  }
  if (data?.error) throw new Error(data.error)
  return data
}

export function createOrder(courseId) {
  return invoke({ action: 'create-order', courseId })
}

export function verifyPayment(payload) {
  return invoke({ action: 'verify', ...payload })
}

export function enrollFree(courseId) {
  return invoke({ action: 'enroll-free', courseId })
}

export function loadRazorpayScript() {
  return new Promise((resolve, reject) => {
    if (window.Razorpay) {
      resolve()
      return
    }
    const script = document.createElement('script')
    script.src = 'https://checkout.razorpay.com/v1/checkout.js'
    script.onload = () => resolve()
    script.onerror = () => reject(new Error('Could not load the payment gateway.'))
    document.body.appendChild(script)
  })
}
