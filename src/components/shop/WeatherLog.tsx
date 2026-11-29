import Image from 'next/image'
import { WEATHER, WEATHER_LOG } from '@/lib/weather'

/**
 * 날씨 기록 — 지금까지의 편을 번호로 쌓아 보여준다 (foundation.md 5-16절).
 * 지금 날씨의 그림 칸은 첫 장면과 같은 바탕(워드마크)을 작게 그린다.
 */
export default function WeatherLog() {
  const mask = 'url(/brand/wordmark-mask.png) 40% 44% / 300% auto no-repeat'

  return (
    <section aria-labelledby="weather-log" className="border-ink border-t-2">
      <div className="flex min-h-16 items-baseline justify-between gap-4 px-3 pt-5 md:px-4">
        <h2 id="weather-log" className="text-2xl font-extrabold tracking-tight">
          날씨 기록
        </h2>
        <p className="text-ink-muted text-sm">지나간 날씨는 지우지 않습니다</p>
      </div>
      <ol className="px-3 pb-10 md:px-4">
        {WEATHER_LOG.map((w) => (
          <li
            key={w.no}
            className="border-line grid grid-cols-[3.5rem_minmax(0,1fr)] items-center gap-x-4 gap-y-3 border-b py-5 md:grid-cols-[6rem_minmax(0,1fr)_16rem]"
          >
            <span className="text-3xl leading-none font-extrabold tabular-nums md:text-5xl">
              {w.no}
            </span>
            <span>
              <span className="flex flex-wrap items-center gap-2 text-xl font-extrabold tracking-tight">
                {w.title}
                {w.no === WEATHER.no && (
                  <span className="bg-weather px-2 py-0.5 text-xs font-bold text-white">
                    지금
                  </span>
                )}
              </span>
              <span className="text-ink-muted mt-0.5 block text-[15px]">
                {w.note}
              </span>
            </span>
            <span className="border-line relative col-span-2 block aspect-video overflow-hidden border md:col-span-1">
              {w.image ? (
                <Image
                  src={w.image.src}
                  alt={w.image.alt}
                  fill
                  sizes="(min-width: 768px) 16rem, 100vw"
                  className="object-cover"
                />
              ) : (
                <span aria-hidden className="bg-weather absolute inset-0">
                  <span
                    className="absolute inset-0 bg-white"
                    style={{ mask, WebkitMask: mask }}
                  />
                </span>
              )}
            </span>
          </li>
        ))}
      </ol>
    </section>
  )
}
