import Image from 'next/image'
import { DRAWINGS } from '@/lib/weather'

/**
 * 나래의 그림 — 무늬를 포스터처럼 벽에 건다 (foundation.md 5-16절).
 *
 * 그림은 원본 그대로 놓는다. 먹 테두리와 연회색 매트는 「놓인 물건에만 굵은
 * 테두리」라는 나래의 틀이다. 아직 파는 것이 아니라 링크를 걸지 않는다.
 */
export default function NaraeWall() {
  return (
    <section aria-labelledby="narae-wall" className="border-ink border-t-2">
      <div className="flex min-h-16 items-baseline justify-between gap-4 px-3 pt-5 md:px-4">
        <h2 id="narae-wall" className="text-2xl font-extrabold tracking-tight">
          나래의 그림
        </h2>
        <p className="text-ink-muted text-sm">아직 팔지 않습니다</p>
      </div>
      <ul className="grid grid-cols-2 gap-3 px-3 pt-3 pb-12 md:grid-cols-5 md:px-4">
        {DRAWINGS.map((d) => (
          <li key={d.src}>
            <figure>
              <div className="bg-white p-[12%]">
                <div className="border-ink relative aspect-[3/4] overflow-hidden border-[3px]">
                  <Image
                    src={d.src}
                    alt=""
                    fill
                    unoptimized
                    sizes="(min-width: 768px) 16vw, 40vw"
                    className="object-cover"
                  />
                </div>
              </div>
              <figcaption className="text-ink-muted mt-1.5 text-sm">
                {d.name}
              </figcaption>
            </figure>
          </li>
        ))}
      </ul>
    </section>
  )
}
