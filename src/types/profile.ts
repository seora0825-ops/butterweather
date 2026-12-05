import type { ShippingInfo } from './order'

/**
 * 회원 정보. **`supabase/migrations/0015_profiles.sql` 과 1:1로 맞춘다.**
 * 손님이 주문서에서 직접 넣은 것만 여기 있다.
 */
export interface Profile {
  user_id: string
  ship_name: string | null
  ship_phone: string | null
  ship_zipcode: string | null
  ship_address: string | null
  ship_address_detail: string | null
  ship_memo: string | null
  /** null = 아직 묻지 않았다. 주문서는 null 일 때만 묻는다 */
  marketing_agreed: boolean | null
  marketing_decided_at: string | null
}

/** 기본 배송지가 저장돼 있으면 주문서 칸 모양으로 돌려준다 */
export function defaultShipping(p: Profile | null): ShippingInfo | null {
  if (!p?.ship_name || !p.ship_phone || !p.ship_address) return null
  return {
    name: p.ship_name,
    phone: p.ship_phone,
    zipcode: p.ship_zipcode ?? '',
    address: p.ship_address,
    addressDetail: p.ship_address_detail ?? '',
    memo: p.ship_memo ?? '',
  }
}
