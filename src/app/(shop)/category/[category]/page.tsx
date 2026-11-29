import type { Metadata } from 'next'
import Image from 'next/image'
import { notFound } from 'next/navigation'
import ProductWall from '@/components/shop/ProductWall'
import { CATEGORIES, findCategory } from '@/lib/categories'
import { getProducts } from '@/lib/queries/products'

export const revalidate = 60
export const dynamicParams = false

export function generateStaticParams() {
  return CATEGORIES.map((c) => ({ category: c.id }))
}

type Props = { params: Promise<{ category: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const category = findCategory((await params).category)
  return { title: category ? `${category.label} — 버터웨더` : '버터웨더' }
}

export default async function CategoryPage({ params }: Props) {
  const category = findCategory((await params).category)
  if (!category) notFound()

  const products = await getProducts({ category: category.id })

  return (
    <main id="main">
      {/* 첫 화면과 같은 틀 — 무늬를 바탕에, 가운데 이름 하나 (foundation.md 5-16절) */}
      <div className="border-ink relative grid h-36 place-items-center overflow-hidden border-b-2 md:h-56">
        <Image
          src={category.pattern}
          alt=""
          fill
          unoptimized
          priority
          className="object-cover"
        />
        <h1 className="border-ink relative border-[3px] bg-white px-4 py-0.5 text-3xl leading-tight font-extrabold tracking-tight lowercase md:text-5xl">
          {category.label}
        </h1>
      </div>
      <ProductWall
        title="All"
        products={products}
        art={['/illustrations/figma/watering-can-yellow.svg']}
      />
    </main>
  )
}
