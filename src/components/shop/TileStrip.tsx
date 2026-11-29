import Image from 'next/image'
import Link from 'next/link'
import { CATEGORIES } from '@/lib/categories'

/**
 * 첫 장면 아래의 카테고리 메뉴. **장식이 아니라 메뉴다.**
 *
 * 첫 장면과 같은 틀이다 — 나래의 무늬를 바탕에 깔고 가운데에 이름 하나.
 * 나래가 피그마에서 주황 글자 바탕 위에 `gggggg` 라고 적어 둔 그 자리다
 * (2026-11-29, foundation.md 5-16절). 전에는 「단색 보드 + 물건 사진」이었다.
 *
 * 칸 사이 먹선은 바탕(`bg-ink`)과 `gap` 으로 낸다 — 휴대폰 2×2, PC 1×4 로
 * 줄이 바뀌어 칸마다 테두리를 붙이면 어긋난다.
 */
export default function TileStrip() {
  return (
    <nav
      aria-label="카테고리"
      className="border-ink bg-ink grid grid-cols-2 gap-0.5 border-b-2 xl:grid-cols-4"
    >
      {CATEGORIES.map((c) => (
        <Link
          key={c.id}
          href={`/category/${c.id}`}
          className="group relative grid aspect-[1710/1107] place-items-center overflow-hidden focus-visible:z-10"
        >
          <Image
            src={c.pattern}
            alt=""
            fill
            unoptimized
            sizes="(min-width: 1280px) 25vw, 50vw"
            className="ease-out-expo object-cover transition-transform duration-500 group-hover:scale-105"
          />
          <span className="border-ink relative border-[3px] bg-white px-3 py-0.5 text-xl leading-tight font-extrabold tracking-tight lowercase sm:text-3xl">
            {c.label}
          </span>
        </Link>
      ))}
    </nav>
  )
}
