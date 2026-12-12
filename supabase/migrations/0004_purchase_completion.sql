-- =============================================================================
-- Phase 8 — Atomic, idempotent purchase completion
--
-- Called only by the Razorpay webhook Edge Function using the service-role key.
-- Never callable from a browser. Records one captured purchase and creates the
-- enrollment in a single transaction so access can never be granted without
-- a verified payment, and duplicate webhook deliveries are harmless.
-- =============================================================================

create or replace function public.complete_purchase(
  p_user_id uuid,
  p_course_id uuid,
  p_amount_cents integer,
  p_razorpay_order_id text,
  p_razorpay_payment_id text,
  p_payment_method text default null
)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_purchase_id uuid;
begin
  if p_user_id is null or p_course_id is null or p_razorpay_payment_id is null then
    raise exception 'user, course and payment id are required';
  end if;

  -- Already processed? Return success without creating anything new.
  select id into v_purchase_id
  from public.purchases
  where razorpay_payment_id = p_razorpay_payment_id;

  if v_purchase_id is null then
    insert into public.purchases (
      user_id, course_id, amount_cents, currency, status,
      razorpay_order_id, razorpay_payment_id, payment_method
    )
    values (
      p_user_id, p_course_id, p_amount_cents, 'INR', 'captured',
      p_razorpay_order_id, p_razorpay_payment_id, p_payment_method
    )
    on conflict (razorpay_payment_id) do nothing
    returning id into v_purchase_id;

    -- Another concurrent delivery may have inserted it first.
    if v_purchase_id is null then
      select id into v_purchase_id
      from public.purchases
      where razorpay_payment_id = p_razorpay_payment_id;
    end if;
  end if;

  -- Enrollment is the only entitlement source. Idempotent by unique constraint.
  insert into public.enrollments (user_id, course_id, purchase_id)
  values (p_user_id, p_course_id, v_purchase_id)
  on conflict (user_id, course_id) do nothing;

  return true;
end;
$$;

-- Browser roles must never be able to call this.
revoke all on function public.complete_purchase(uuid, uuid, integer, text, text, text)
  from public, anon, authenticated;
grant execute on function public.complete_purchase(uuid, uuid, integer, text, text, text)
  to service_role;

comment on function public.complete_purchase(uuid, uuid, integer, text, text, text) is
  'Server-only: record a verified Razorpay payment and unlock the course. Idempotent by payment id.';
