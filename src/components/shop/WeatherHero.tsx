import Image from 'next/image'
import Link from 'next/link'
import { findCategory } from '@/lib/categories'
import { imageUrl } from '@/lib/images'
import { formatKRW } from '@/lib/queries/products'
import { WEATHER } from '@/lib/weather'
import type { ProductListItem } from '@/types/product'

/**
 * 첫 장면 — **키운 바탕 위에 물건 하나.**
 *
 * 나래가 피그마에서 되풀이한 틀이다(2026-11-29 확인, foundation.md 5-16절).
 * 자기 것을 알아볼 수 없을 만큼 키워 바탕에 깔고, 가운데에 보여줄 것 하나를
 * 굵은 먹 테두리로 놓는다. 나래는 그 자리에 `{object}` 라고 적어 두었다.
 *
 * - 바탕은 **워드마크**다. 새 무늬를 그리지 않는다 — 날씨가 바뀌면 색만 바뀐다
 *   (`--color-weather`). mask 로 써서 경계가 선명하다(색을 섞지 않는다)
 * - 뒤의 흰 장은 그림자가 아니라 **반 칸 밀어 한 번 더 찍은 것**이다
 * - 2026-11-26 의 「피그마 그림을 바탕에 깔지 않는다」는 이 자리에서 뒤집혔다.
 *   목록은 여전히 조용히 둔다 — 틀은 큰 자리에만 쓴다
 */
export default function WeatherHero({ product }: { product: ProductListItem }) {
  const category = findCategory(product.category)
  const soldOut = product.status === 'sold_out' || product.total_stock <= 0
  const mask = 'url(/brand/wordmark-mask.png) 42% 46% / 330% auto no-repeat'

  return (
    <section
      aria-label={`날씨 ${WEATHER.no}`}
      className="border-ink bg-weather relative grid aspect-[4/5] max-h-[86svh] w-full place-items-center overflow-hidden border-b-2 md:aspect-[1710/1107]"
    >
      <div
        aria-hidden
        className="absolute inset-0 bg-white"
        style={{ mask, WebkitMask: mask }}
      />
      <Link
        href={`/products/${product.slug}`}
        className="group relative block w-1/2 max-w-[320px] -translate-y-[10%] md:w-[30%] md:translate-y-0"
      >
        <span
          aria-hidden
          className="border-ink absolute inset-0 translate-x-[9%] -translate-y-[7%] border-[6px] bg-white"
        />
        <span className="border-ink relative block aspect-[4/5] overflow-hidden border-[6px] bg-white">
          {product.images[0] && (
            <Image
              src={imageUrl(product.images[0])}
              alt=""
              fill
              priority
              sizes="(min-width: 768px) 30vw, 56vw"
              className="ease-out-expo object-cover transition-transform duration-700 group-hover:scale-[1.03]"
            />
          )}
        </span>
        <span className="sr-only">{product.name}</span>
      </Link>
      <Link
        href={`/products/${product.slug}`}
        className="border-ink absolute bottom-4 left-4 grid max-w-[calc(100%-2rem)] gap-0.5 border-[3px] bg-white px-4 py-3 md:bottom-8 md:left-8"
      >
        <span className="text-xs font-bold tracking-wider">
          WEATHER {WEATHER.no}
          {WEATHER.name ? ` — ${WEATHER.name}` : ''}
        </span>
        <span className="text-2xl leading-tight font-extrabold tracking-tight text-balance md:text-4xl">
          {product.name}
        </span>
        <span className="text-ink-muted text-sm tabular-nums">
          {category?.label} ·{' '}
          {soldOut ? 'Sold out' : formatKRW(product.min_price_krw)}
        </span>
      </Link>
    </section>
  )
}
