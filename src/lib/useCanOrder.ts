'use client'

import { useEffect, useState } from 'react'
import { ORDERING_OPEN } from '@/lib/shopStatus'
import { createClient } from '@/lib/supabase/browser'

/**
 * 화면에서 주문 button 을 열어도 되는가. 문을 열기 전에는 **관리자만** 연다 —
 * 페이앱에는 테스트 모드가 없어 운영에서 실제 결제로 시험한다.
 *
 * 화면용이다. 진짜로 막는 것은 server 의 `canOrder()`(lib/orderingAccess.ts)다.
 * 전에는 button 이 `ORDERING_OPEN` 만 봐서 관리자도 주문할 길이 없었다
 * (2026-12-05).
 */
export function useCanOrder(): boolean {
  const [admin, setAdmin] = useState(false)

  useEffect(() => {
    if (ORDERING_OPEN) return
    let alive = true
    createClient()
      .rpc('is_admin')
      .then(({ data }) => {
        if (alive) setAdmin(data === true)
      })
    return () => {
      alive = false
    }
  }, [])

  return ORDERING_OPEN || admin
}
