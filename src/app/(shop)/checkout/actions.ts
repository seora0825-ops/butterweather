'use server'

import { canOrder } from '@/lib/orderingAccess'
import { isMobile } from '@/lib/payments/payapp'
import { createAdminClient } from '@/lib/supabase/admin'
import { createClient } from '@/lib/supabase/server'
import { shippingFee } from '@/lib/shipping'
import type { OrderLineInput, ShippingInfo } from '@/types/order'

/**
 * 주문을 만든다. **서버에서만 만든다.**
 *
 * ---
 *
 * ## 왜 서버여야 하는가 ★
 *
 * RLS 는 **「누구의 주문인가」만 보고 「얼마인가」는 보지 않는다.**
 * `orders_insert_own` 은 `user_id = auth.uid()` 만 검사한다.
 *
 * 그래서 화면이 직접 넣게 두면 **손님이 값을 정하게 된다** — 11,900원짜리를
 * `price_krw: 100` 으로 보내면 그대로 들어간다. 장바구니가 브라우저에
 * 있으니 고치는 것도 쉽다.
 *
 * **쓰기는 `service_role` 로 한다 (2026-11-25).** 손님 권한으로 쓰면 손님에게
 * insert 를 열어 둬야 하고, 그러면 **이 함수를 거치지 않고** 값도 상태도
 * 마음대로 적은 주문을 넣을 수 있다 (`0011`).
 *
 * **화면은 「어느 옵션을 몇 개」만 보낸다.** 이름도 가격도 서버가 DB 에서
 * 다시 읽어 박제한다 (schema.md 7-3절).
 *
 * ---
 *
 * ## 여기서 재고를 깎지 않는다
 *
 * 주문은 `pending` 으로 만든다. **재고는 결제가 끝날 때 `mark_order_paid()`
 * 가 깎는다** (2026-09-19 이나래 확정, schema.md 7-3절).
 *
 * 다만 **살 수 없는 것을 주문서로 만들지는 않는다** — 담는 사이에 품절이
 * 됐을 수 있어 여기서 한 번 본다. 이건 「막는 것」이 아니라 「알려주는
 * 것」이다. 진짜 판정은 결제 때다.
 */

export type CreateOrderResult =
  | { ok: true; orderNo: string }
  | {
      ok: false
      reason: string
      /** DB 의 실제 단가. 화면이 보낸 단가와 달라서 돌려보낼 때 준다 */
      prices?: Record<string, number>
      /**
       * 더 이상 살 수 없는 줄. **화면이 이것으로 이름을 붙여 보여준다** —
       * 서버는 상품 이름을 모르는 경우가 있다(조회 자체가 안 되는 줄).
       */
      goneVariantIds?: string[]
    }

function clean(value: unknown, max: number): string {
  return typeof value === 'string' ? value.trim().slice(0, max) : ''
}

export async function createOrder(
  lines: OrderLineInput[],
  shipping: ShippingInfo,
  /**
   * 새 상품 소식 동의. **이미 답한 사람은 `null` 을 보낸다** — 주문서가 묻지
   * 않았다는 뜻이고, 저장된 답을 쓴다 (`0015`)
   */
  agreeMarketing: boolean | null,
  /** 이 배송지를 기본 배송지로 저장한다 */
  saveDefault: boolean = true
): Promise<CreateOrderResult> {
  const supabase = await createClient()

  // ── 1. 누구인가 ───────────────────────────────────────────
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return {
      ok: false,
      reason:
        '로그인이 풀렸습니다. 다시 로그인하시면 담아둔 것은 그대로 있습니다.',
    }
  }

  // ── 2. 보낸 것이 말이 되는가 ──────────────────────────────
  if (!(await canOrder(supabase))) {
    return { ok: false, reason: '온라인 주문은 준비 중입니다.' }
  }

  if (lines.length === 0) {
    return { ok: false, reason: '담긴 것이 없습니다.' }
  }
  // 화면이 본 단가가 없으면 정상 화면에서 온 요청이 아니다
  if (lines.some((l) => !Number.isInteger(l.priceKrw) || l.priceKrw < 0)) {
    return {
      ok: false,
      reason: '잘못된 요청입니다. 새로고침한 뒤 다시 주문해 주세요.',
    }
  }
  if (lines.some((l) => !Number.isInteger(l.quantity) || l.quantity < 1)) {
    return { ok: false, reason: '수량은 1개부터 999개까지 넣을 수 있습니다.' }
  }
  // 같은 옵션이 두 줄로 오면 합계가 어긋난다. 화면이 막지만 여기서도 본다
  const ids = lines.map((l) => l.variantId)
  if (new Set(ids).size !== ids.length) {
    return { ok: false, reason: '같은 옵션이 두 번 담겼습니다.' }
  }

  // **아는 칸만, 정해진 길이로 옮긴다.** server action 의 인자는 손님이
  // 마음대로 보낼 수 있다. 길이는 화면의 maxLength 와 같다
  const info: ShippingInfo = {
    name: clean(shipping.name, 40),
    phone: clean(shipping.phone, 20),
    zipcode: clean(shipping.zipcode, 10),
    address: clean(shipping.address, 200),
    addressDetail: clean(shipping.addressDetail, 100),
    memo: clean(shipping.memo, 100),
  }
  // 상세 주소도 필수다(2026-12-05) — 동·호수가 빠져 돌아오는 택배를 막는다
  if (!info.name || !info.phone || !info.address || !info.addressDetail) {
    return { ok: false, reason: '받는 분·연락처·주소·상세 주소를 채워 주세요.' }
  }
  // 페이앱이 휴대폰 번호를 꼭 받는다. 유선번호로는 결제가 열리지 않는다
  if (!isMobile(info.phone)) {
    return { ok: false, reason: '휴대폰 번호를 확인해 주세요.' }
  }

  // ── 3. 값을 DB 에서 다시 읽는다 ★ ─────────────────────────
  // **화면이 보낸 가격을 쓰지 않는다.** 여기가 이 파일의 이유다.
  const { data: variants, error: readError } = await supabase
    .from('product_variants')
    .select('id, name, price_krw, stock, product_id, products(name, is_active)')
    .in('id', ids)

  if (readError) {
    return {
      ok: false,
      reason: '상품 정보를 불러오지 못했습니다. 잠시 뒤 다시 시도해 주세요.',
    }
  }

  type Row = {
    id: string
    name: string
    price_krw: number
    stock: number
    product_id: string
    products: { name: string; is_active: boolean } | null
  }
  const rows = (variants ?? []) as unknown as Row[]

  const byId = new Map(rows.map((r) => [r.id, r]))

  // 담은 뒤에 상품이 내려갔거나 **관리자가 옵션을 지웠을 수 있다.** 그러면
  // 장바구니의 옛 id 는 가리키는 데가 없어진다. 전에는 상품을 고치기만 해도
  // 옵션 id 가 바뀌어 여기 걸렸다 — 2026-09-22에 실제로 그랬다. 이제는
  // 고쳐도 id 가 그대로다 (adminProducts.syncVariants).
  //
  // **어느 줄인지 돌려준다.** 「상품이 있습니다」로만 말하면 손님은
  // 장바구니를 통째로 비우는 수밖에 없다.
  const gone = ids.filter((id) => !byId.has(id))
  if (gone.length > 0) {
    return {
      ok: false,
      reason: '더 이상 살 수 없는 상품이 있습니다.',
      goneVariantIds: gone,
    }
  }

  // ── 3-2. 화면이 본 가격이 실제와 같은가 ★ ───────────────────
  // 결제는 어차피 DB 가격으로 한다. 그래도 **다르면 주문을 받지 않는다** —
  // 손님이 본 금액과 실제로 나갈 금액이 다르면 안 되고, 브라우저 저장소를
  // 고쳐 보낸 요청이면 잘못된 접근이다. 관리자가 그사이 가격을 바꾼 경우도
  // 같은 길로 간다 — 화면을 실제 가격으로 고치고 다시 확인받는다 (2026-12-05)
  const shown = lines.filter(
    (l) => byId.get(l.variantId)!.price_krw !== l.priceKrw
  )
  if (shown.length > 0) {
    console.warn(
      `[order] 화면 가격과 실제 가격이 다름 — user ${user.id.slice(0, 8)} ` +
        shown
          .map(
            (l) =>
              `${l.variantId.slice(0, 8)}: ${l.priceKrw}→${byId.get(l.variantId)!.price_krw}`
          )
          .join(', ')
    )
    return {
      ok: false,
      reason:
        '상품 가격이 실제와 다릅니다. 실제 가격으로 고쳤으니 확인하신 뒤 다시 결제해 주세요.',
      prices: Object.fromEntries(rows.map((r) => [r.id, r.price_krw])),
    }
  }

  // ── 4. 지금 살 수 있는가 ──────────────────────────────────
  for (const line of lines) {
    const v = byId.get(line.variantId)!
    if (!v.products?.is_active) {
      return {
        ok: false,
        reason: `${v.products?.name ?? '상품'} 은(는) 지금 살 수 없습니다.`,
      }
    }
    if (v.stock < line.quantity) {
      return {
        ok: false,
        reason:
          v.stock === 0
            ? `${v.products.name} ${v.name} 이(가) 품절됐습니다.`
            : `${v.products.name} ${v.name} 은(는) ${v.stock}개까지 가능합니다.`,
      }
    }
  }

  // ── 5. 합계도 서버가 센다 ─────────────────────────────────
  const items = lines.map((line) => {
    const v = byId.get(line.variantId)!
    return {
      product_id: v.product_id,
      variant_id: v.id,
      // 📸 박제 — 이 뒤로 상품이 바뀌어도 영수증은 그대로다
      product_name: v.products!.name,
      variant_name: v.name,
      price_krw: v.price_krw,
      quantity: line.quantity,
    }
  })

  const itemsKrw = items.reduce((sum, i) => sum + i.price_krw * i.quantity, 0)

  // **배송비도 서버가 센다.** 화면이 보여준 값을 받지 않는다 — 가격과
  // 같은 이유다. 규칙은 lib/shipping.ts 한 군데에만 있다
  const shippingKrw = shippingFee(itemsKrw)
  const total = itemsKrw + shippingKrw

  // ── 6. 새 상품 소식 — 저장된 답이 먼저다 ──────────────────
  // 이미 답한 사람에게는 주문서가 묻지 않는다. 그때 화면이 보낸 값은 쓰지 않는다
  const { data: profile } = await supabase
    .from('profiles')
    .select('marketing_agreed')
    .eq('user_id', user.id)
    .maybeSingle()
  const decided = typeof profile?.marketing_agreed === 'boolean'
  const marketing = decided
    ? (profile!.marketing_agreed as boolean)
    : agreeMarketing === true

  // ── 7. 넣는다 ─────────────────────────────────────────────
  const admin = createAdminClient()
  const { data: order, error: orderError } = await admin
    .from('orders')
    .insert({
      user_id: user.id,
      status: 'pending',
      items_krw: itemsKrw,
      shipping_fee_krw: shippingKrw,
      // 손님이 내는 총액이다. 상품 합계가 아니다
      total_krw: total,
      shipping_info: info,
      // 전자상거래법상 필수라 DB 가 `check (agree_privacy)` 로 막는다.
      // 여기까지 왔다는 것은 화면에서 체크했다는 뜻이다
      agree_privacy: true,
      agree_marketing: marketing,
    })
    .select('id, order_no')
    .single()

  if (orderError || !order) {
    return {
      ok: false,
      reason: '주문서를 만들지 못했습니다. 잠시 뒤 다시 시도해 주세요.',
    }
  }

  const { error: itemsError } = await admin
    .from('order_items')
    .insert(items.map((i) => ({ ...i, order_id: order.id })))

  if (itemsError) {
    // 줄 없는 영수증이 남으면 목록에서 0원짜리로 보인다. 되돌린다.
    // **트랜잭션이 아니라서 지우는 것도 실패할 수 있다** — 그때는 pending
    // 으로 남지만, 결제가 안 됐으므로 손님에게 청구되지 않는다
    await admin.from('orders').delete().eq('id', order.id)
    return {
      ok: false,
      reason: '주문서를 만들지 못했습니다. 잠시 뒤 다시 시도해 주세요.',
    }
  }

  // ── 8. 회원 정보에 남긴다 ─────────────────────────────────
  // 실패해도 주문은 그대로 간다 — 다음 주문서에서 다시 넣으면 된다
  const patch: Record<string, unknown> = {
    user_id: user.id,
    updated_at: new Date().toISOString(),
  }
  if (saveDefault) {
    Object.assign(patch, {
      ship_name: info.name,
      ship_phone: info.phone,
      ship_zipcode: info.zipcode,
      ship_address: info.address,
      ship_address_detail: info.addressDetail,
      ship_memo: info.memo,
    })
  }
  if (!decided) {
    Object.assign(patch, {
      marketing_agreed: marketing,
      marketing_decided_at: new Date().toISOString(),
    })
  }
  if (saveDefault || !decided) {
    const { error } = await supabase
      .from('profiles')
      .upsert(patch, { onConflict: 'user_id' })
    if (error) console.error('[profile] 저장하지 못함', error.message)
  }

  return { ok: true, orderNo: order.order_no as string }
}

/**
 * 담아 둔 옵션의 **지금 단가**. 주문서가 열릴 때 장바구니를 DB 값으로 맞춘다 —
 * 장바구니는 브라우저 저장소에 있어 손으로 고칠 수 있다. 가격만 준다
 */
export async function currentPrices(
  variantIds: string[]
): Promise<Record<string, number>> {
  const ids = variantIds
    .filter((id) => typeof id === 'string' && /^[0-9a-f-]{36}$/i.test(id))
    .slice(0, 100)
  if (ids.length === 0) return {}
  const supabase = await createClient()
  const { data } = await supabase
    .from('product_variants')
    .select('id, price_krw')
    .in('id', ids)
  return Object.fromEntries((data ?? []).map((v) => [v.id, v.price_krw]))
}
