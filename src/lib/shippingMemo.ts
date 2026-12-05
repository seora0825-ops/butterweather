/**
 * 배송 메모의 고를 수 있는 문구. 고른 것은 기본 배송지에 저장되어 다음
 * 주문서에서 미리 골라 둔다(`0015`). 목록에 없는 문구는 「직접 입력」이다.
 */
export const MEMO_CHOICES = [
  '문 앞에 놓아 주세요',
  '경비실에 맡겨 주세요',
  '택배함에 넣어 주세요',
  '배송 전에 연락 주세요',
] as const

/** select 의 값 — 문구 그대로, 「직접 입력」, 또는 고르지 않음 */
export const MEMO_CUSTOM = '__custom__'

export function memoChoiceOf(memo: string): string {
  if (!memo) return ''
  return (MEMO_CHOICES as readonly string[]).includes(memo) ? memo : MEMO_CUSTOM
}
