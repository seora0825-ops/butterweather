import NaraeWall from '@/components/shop/NaraeWall'
import ProductWall from '@/components/shop/ProductWall'
import TileStrip from '@/components/shop/TileStrip'
import WeatherHero from '@/components/shop/WeatherHero'
import WeatherLog from '@/components/shop/WeatherLog'
import { MARKET, isMarketOn } from '@/lib/market'
import { TODAY_TAG } from '@/lib/productTags'
import { getProducts } from '@/lib/queries/products'

/** 상품을 올리면 1분 안에 보인다. 재고의 진짜 확인은 주문 때 서버가 한다 */
export const revalidate = 60

const ART = [
  '/illustrations/figma/watering-can-yellow.svg',
  '/illustrations/figma/tulip-sky.svg',
  '/illustrations/figma/flower-green.svg',
  '/illustrations/figma/scribble-purple.svg',
]

/**
 * 첫 화면. **물건이 바로 보인다** (foundation.md 5-15절).
 * 날씨 한 장면 → 카테고리 → 전체 상품 → 날씨 기록 → 나래의 그림.
 * 물건이 먼저고, 브랜드의 흐름은 그 아래에 둔다.
 *
 * 첫 장면에 놓이는 것은 `today` tag 가 붙은 상품, 없으면 가장 최근 것이다.
 */
export default async function HomePage() {
  const products = await getProducts()
  const today =
    products.find((p) => p.tags?.includes(TODAY_TAG) && p.images[0]) ??
    products.find((p) => p.images[0])

  return (
    <main id="main">
      <h1 className="sr-only">버터웨더</h1>
      {isMarketOn() && (
        <p className="border-ink bg-butter border-b-2 px-4 py-2.5 text-center text-[15px] leading-snug font-semibold text-balance">
          {MARKET.text}
        </p>
      )}
      {today && <WeatherHero product={today} />}
      <TileStrip />
      <ProductWall title="All" products={products} art={ART} />
      <WeatherLog />
      <NaraeWall />
    </main>
  )
}
