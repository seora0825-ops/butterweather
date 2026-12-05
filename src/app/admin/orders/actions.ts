'use server'

import { revalidatePath } from 'next/cache'
import { after } from 'next/server'
import { sendOrderMail } from '@/lib/notify/orderMail'
import { refundPayment } from '@/lib/payments/payapp'
import { createAdminClient } from '@/lib/supabase/admin'
import { createClient } from '@/lib/supabase/server'

/**
 * 관리자가 주문을 취소한다. **돈을 움직이는 버튼이다.**
 *
 * ---
 *
 * ## 화면이 아니라 여기서 막는다 ★
 *
 * 어드민 화면은 주소만 알면 누구나 열 수 있다(`admin/layout.tsx`). 상품은
 * RLS 가 쓰기를 막아주지만 **이 함수는 `service_role` 을 쓰므로 RLS 를
 * 지나간다.** 그래서 여기서 직접 `is_admin()` 을 묻는다.
 *
 * **이 검사를 빼면 주문번호만 알면 누구나 남의 결제를 취소할 수 있다.**
 *
 * ---
 *
 * ## 돈부터 돌려주고 DB 를 바꾼다 ★
 *
 * 순서가 중요하다. DB 를 먼저 `cancelled` 로 바꾸면, 결제 취소가 실패했을
 * 때 **취소된 것처럼 보이는데 돈은 그대로**인 상태가 남는다. 그쪽이 훨씬
 * 나쁘다.
 *
 * 반대로 돈을 먼저 돌려주고 DB 가 실패하면 **웹훅이 고쳐 준다** —
 * 포트원이 `Transaction.Cancelled` 를 보내주고, 그것이 같은
 * `mark_order_cancelled()` 를 부른다 (schema.md 7-5절).
 */

export type CancelOrderResult = { ok: true } | { ok: false; reason: string }

export async function cancelOrder(
  orderNo: string,
  reason: string
): Promise<CancelOrderResult> {
  const trimmed = reason.trim()
  if (!trimmed) return { ok: false, reason: '취소 사유를 적어 주세요.' }

  // ── 관리자인가 ─────────────────────────────────────────────
  const supabase = await createClient()
  const { data: isAdmin } = await supabase.rpc('is_admin')
  if (!isAdmin) {
    return { ok: false, reason: '관리자만 주문을 취소할 수 있습니다.' }
  }

  const db = createAdminClient()
  const { data: order } = await db
    .from('orders')
    .select('id, status, payment_id, payment_provider')
    .eq('order_no', orderNo)
    .maybeSingle()

  if (!order) return { ok: false, reason: '주문을 찾지 못했습니다.' }
  if (order.status === 'cancelled') return { ok: true }
  if (order.status === 'shipped' || order.status === 'done') {
    return {
      ok: false,
      reason:
        '이미 보낸 주문입니다. 무르는 것은 반품이라 따로 처리해야 합니다.',
    }
  }

  // ── 돈부터 ─────────────────────────────────────────────────
  // `pending` 은 결제된 적이 없어 돌려줄 것이 없다
  if (order.status === 'paid' && order.payment_id) {
    try {
      // 페이앱만 받는다. 포트원 코드는 2026-12-05 지웠다(docs/dev/payments-portone-history.md)
      if (order.payment_provider !== 'payapp') {
        throw new Error(`모르는 결제사 ${order.payment_provider}`)
      }
      await refundPayment(order.payment_id, trimmed)
    } catch (err) {
      console.error('[admin] 결제 취소 실패', orderNo, err)
      return {
        ok: false,
        reason:
          '결제를 취소하지 못했습니다. 주문은 그대로 두었습니다 — 페이앱 관리자에서 확인해 주세요. 정산된 결제는 그곳에서만 취소됩니다.',
      }
    }
  }

  // ── 그다음 DB ──────────────────────────────────────────────
  const { error } = await db.rpc('mark_order_cancelled', {
    p_order_id: order.id,
    p_reason: trimmed,
  })
  if (error) {
    return {
      ok: false,
      reason: `결제는 취소됐지만 주문에 반영하지 못했습니다 — ${error.message}`,
    }
  }

  if (order.status === 'paid') {
    after(() => sendOrderMail(order.id, 'cancelled'))
  }

  revalidatePath('/admin/orders')
  revalidatePath(`/admin/orders/${orderNo}`)
  // 재고가 돌아왔으므로 가게 화면도 다시 굽는다
  revalidatePath('/', 'layout')
  return { ok: true }
}

/**
 * 보냈다고 표시한다. **택배사와 송장번호를 같이 받는다.**
 *
 * 송장을 코드로 발행하지 않는다 — 발행 API 는 계약 물량이 있어야 열리고,
 * 우리가 쓰는 GS Postbox 에는 아예 없다 (shipping-providers.md 2절).
 * 사람이 편의점에서 접수하고 받은 번호를 여기 넣는다.
 *
 * **`paid` 에서만 넘어간다.** `.eq('status', 'paid')` 를 조건에 두어,
 * 취소된 주문이나 이미 보낸 주문을 다시 보낸 것으로 만들지 않는다.
 */
export async function markShipped(
  orderNo: string,
  carrier: string,
  trackingNo: string
): Promise<CancelOrderResult> {
  const code = carrier.trim()
  const no = trackingNo.trim().replace(/[\s-]/g, '')
  if (!code) return { ok: false, reason: '택배사를 골라 주세요.' }
  if (!no) return { ok: false, reason: '송장번호를 적어 주세요.' }
  if (!/^\d{9,15}$/.test(no)) {
    return { ok: false, reason: '송장번호는 숫자 9~15자리입니다.' }
  }

  const supabase = await createClient()
  const { data: isAdmin } = await supabase.rpc('is_admin')
  if (!isAdmin) return { ok: false, reason: '관리자만 할 수 있습니다.' }

  const db = createAdminClient()
  const { data: updated } = await db
    .from('orders')
    .update({
      status: 'shipped',
      carrier: code,
      tracking_no: no,
      shipped_at: new Date().toISOString(),
    })
    .eq('order_no', orderNo)
    .eq('status', 'paid')
    .select('id')

  if (!updated || updated.length === 0) {
    return {
      ok: false,
      reason: '결제 완료된 주문만 보낼 수 있습니다. 상태를 확인해 주세요.',
    }
  }
  after(() => sendOrderMail(updated[0].id, 'shipped'))

  revalidatePath('/admin/orders')
  revalidatePath(`/admin/orders/${orderNo}`)
  revalidatePath('/orders')
  revalidatePath(`/orders/${orderNo}`)
  return { ok: true }
}

/**
 * 배송이 끝났다고 표시한다. **`shipped` 에서만 넘어간다.**
 *
 * 손님이 받았는지를 우리가 확인할 길은 없다 — 조회 API 를 붙이면 그때
 * 자동으로 바꿀 수 있다. 지금은 사람이 누른다.
 */
export async function markDone(orderNo: string): Promise<CancelOrderResult> {
  const supabase = await createClient()
  const { data: isAdmin } = await supabase.rpc('is_admin')
  if (!isAdmin) return { ok: false, reason: '관리자만 할 수 있습니다.' }

  const db = createAdminClient()
  const { data: updated } = await db
    .from('orders')
    .update({ status: 'done' })
    .eq('order_no', orderNo)
    .eq('status', 'shipped')
    .select('id')

  if (!updated || updated.length === 0) {
    return { ok: false, reason: '배송 중인 주문만 완료로 바꿀 수 있습니다.' }
  }
  after(() => sendOrderMail(updated[0].id, 'done'))

  revalidatePath('/admin/orders')
  revalidatePath(`/admin/orders/${orderNo}`)
  revalidatePath('/orders')
  revalidatePath(`/orders/${orderNo}`)
  return { ok: true }
}
