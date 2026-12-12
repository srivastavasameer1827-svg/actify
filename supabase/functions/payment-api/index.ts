// Edge Function: payment-api
//
// Handles three operations in one deployment:
//   1. action = 'create-order'  (JWT required) -> creates a Razorpay order
//   2. action = 'verify'        (JWT required) -> verifies signature + payment,
//                                               then completes the purchase
//   3. POST with x-razorpay-signature header  -> verified webhook, completes purchase
//
// Secrets required (Supabase Dashboard -> Edge Functions -> Secrets):
//   RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, RAZORPAY_WEBHOOK_SECRET
//
// Deploy with verify_jwt = FALSE: this function authenticates JWTs itself so
// Razorpay webhooks (which have no Supabase JWT) can reach it.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-razorpay-signature',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

function json(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

async function hmacSha256(secret: string, message: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'utf8',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  )
  const signature = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(message))
  return Array.from(new Uint8Array(signature))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('')
}

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let difference = 0
  for (let i = 0; i < a.length; i += 1) difference |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return difference === 0
}

function basicAuth(keyId: string, keySecret: string): string {
  return `Basic ${btoa(`${keyId}:${keySecret}`)}`
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const keyId = Deno.env.get('RAZORPAY_KEY_ID')
    const keySecret = Deno.env.get('RAZORPAY_KEY_SECRET')
    const webhookSecret = Deno.env.get('RAZORPAY_WEBHOOK_SECRET')

    const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } })
    const authHeader = req.headers.get('Authorization')
    const webhookSignature = req.headers.get('x-razorpay-signature')

    // ------------------------------------------------------------------
    // Webhook: signature is over the raw request body.
    // ------------------------------------------------------------------
    if (webhookSignature) {
      if (!webhookSecret) return json({ error: 'Webhook secret not configured' }, 500)
      const rawBody = await req.text()
      const expected = await hmacSha256(webhookSecret, rawBody)
      if (!safeEqual(expected, webhookSignature)) {
        return json({ error: 'Invalid webhook signature' }, 400)
      }

      const event = JSON.parse(rawBody)
      if (event.event !== 'payment.captured') return json({ received: true })

      const payment = event.payload?.payment?.entity
      if (!payment?.id) return json({ error: 'Malformed webhook payload' }, 400)

      const orderId = payment.order_id
      const { data: purchase } = await admin
        .from('purchases')
        .select('user_id, course_id, amount_cents')
        .eq('razorpay_order_id', orderId)
        .maybeSingle()

      const userId = purchase?.user_id ?? payment.notes?.user_id
      const courseId = purchase?.course_id ?? payment.notes?.course_id
      if (!userId || !courseId) {
        return json({ error: 'Could not resolve purchase from webhook' }, 400)
      }

      const { error } = await admin.rpc('complete_purchase', {
        p_user_id: userId,
        p_course_id: courseId,
        p_amount_cents: purchase?.amount_cents ?? Math.round(payment.amount / 100),
        p_razorpay_order_id: orderId,
        p_razorpay_payment_id: payment.id,
        p_payment_method: payment.method ?? null,
      })
      if (error) throw error
      return json({ received: true })
    }

    // ------------------------------------------------------------------
    // Signed-in operations
    // ------------------------------------------------------------------
    if (!authHeader) return json({ error: 'Unauthorized' }, 401)
    if (!keyId || !keySecret) return json({ error: 'Razorpay credentials not configured' }, 500)

    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
      auth: { persistSession: false },
    })
    const { data: { user }, error: userError } = await userClient.auth.getUser()
    if (userError || !user) return json({ error: 'Unauthorized' }, 401)

    const body = await req.json()

    // Create order ------------------------------------------------------
    if (body.action === 'create-order') {
      const courseId = body.courseId
      if (!courseId) return json({ error: 'courseId is required' }, 400)

      const { data: course, error: courseError } = await admin
        .from('courses')
        .select('id, title, price_cents, currency, status')
        .eq('id', courseId)
        .eq('status', 'published')
        .maybeSingle()
      if (courseError) throw courseError
      if (!course) return json({ error: 'Course not available' }, 404)

      const { data: existing } = await admin
        .from('enrollments')
        .select('id')
        .eq('user_id', user.id)
        .eq('course_id', courseId)
        .limit(1)
      if (existing?.length) return json({ error: 'You already have access to this course' }, 409)

      const response = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          Authorization: basicAuth(keyId, keySecret),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: course.price_cents,
          currency: course.currency || 'INR',
          receipt: `course_${courseId}_${user.id}`.slice(0, 40),
          notes: { user_id: user.id, course_id: courseId },
        }),
      })
      const order = await response.json()
      if (!response.ok) {
        return json({ error: order?.error?.description || 'Could not create payment order' }, 400)
      }

      const { error: pendingError } = await admin.from('purchases').upsert(
        {
          user_id: user.id,
          course_id: courseId,
          amount_cents: course.price_cents,
          currency: course.currency || 'INR',
          status: 'pending',
          razorpay_order_id: order.id,
        },
        { onConflict: 'razorpay_order_id' },
      )
      if (pendingError) throw pendingError

      return json({
        orderId: order.id,
        amount: order.amount,
        currency: order.currency,
        keyId,
        courseTitle: course.title,
      })
    }

    // Free course: server creates the enrollment directly, no payment needed.
    if (body.action === 'enroll-free') {
      const courseId = body.courseId
      if (!courseId) return json({ error: 'courseId is required' }, 400)

      const { data: course, error: courseError } = await admin
        .from('courses')
        .select('id, price_cents, status')
        .eq('id', courseId)
        .eq('status', 'published')
        .maybeSingle()
      if (courseError) throw courseError
      if (!course) return json({ error: 'Course not available' }, 404)
      if (course.price_cents !== 0) return json({ error: 'This course requires payment' }, 400)

      const { error } = await admin.from('enrollments').upsert(
        { user_id: user.id, course_id: courseId },
        { onConflict: 'user_id,course_id' },
      )
      if (error) throw error
      return json({ success: true })
    }

    // Verify client-side checkout result --------------------------------
    if (body.action === 'verify') {
      const { razorpayOrderId, razorpayPaymentId, razorpaySignature, courseId } = body
      if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature || !courseId) {
        return json({ error: 'Missing payment details' }, 400)
      }

      const expected = await hmacSha256(
        keySecret,
        `${razorpayOrderId}|${razorpayPaymentId}`,
      )
      if (!safeEqual(expected, razorpaySignature)) {
        return json({ error: 'Invalid payment signature' }, 400)
      }

      const { data: purchase } = await admin
        .from('purchases')
        .select('user_id, course_id, amount_cents')
        .eq('razorpay_order_id', razorpayOrderId)
        .maybeSingle()
      if (!purchase || purchase.user_id !== user.id || purchase.course_id !== courseId) {
        return json({ error: 'Payment does not belong to this course' }, 400)
      }

      const paymentResponse = await fetch(
        `https://api.razorpay.com/v1/payments/${razorpayPaymentId}`,
        { headers: { Authorization: basicAuth(keyId, keySecret) } },
      )
      const payment = await paymentResponse.json()
      if (!paymentResponse.ok || payment.status !== 'captured') {
        return json({ error: 'Payment was not captured' }, 400)
      }
      if (payment.amount !== purchase.amount_cents) {
        return json({ error: 'Payment amount mismatch' }, 400)
      }

      const { error } = await admin.rpc('complete_purchase', {
        p_user_id: user.id,
        p_course_id: courseId,
        p_amount_cents: purchase.amount_cents,
        p_razorpay_order_id: razorpayOrderId,
        p_razorpay_payment_id: razorpayPaymentId,
        p_payment_method: payment.method ?? null,
      })
      if (error) throw error

      return json({ success: true })
    }

    return json({ error: 'Unknown action' }, 400)
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Payment request failed'
    return json({ error: message }, 400)
  }
})
