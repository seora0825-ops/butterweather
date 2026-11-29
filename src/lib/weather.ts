/**
 * 지금의 「날씨」 — 버터웨더가 내놓는 한 편.
 *
 * 버터는 그대로이고 날씨가 바뀐다(foundation.md 5-16절). 편이 바뀌면 여기와
 * `globals.css` 의 `--color-weather` 만 고친다. **이름은 아직 없다** — 나래가
 * 정하면 `name` 을 채우고 첫 화면 꼬리표에 싣는다.
 */
export const WEATHER = {
  no: '01',
  name: null as string | null,
} as const

/**
 * 날씨 기록. **지나간 날씨는 지우지 않는다** — 팬은 물건 하나가 아니라 이
 * 흐름을 따라온다. 새 날씨가 오면 맨 위에 한 줄을 더한다.
 *
 * 번호는 2025년의 첫 버터웨더(키링·스트랩)를 `00` 으로 두고 센다. 임시다 —
 * 나래가 다르게 정하면 여기만 고친다.
 */
export const WEATHER_LOG: {
  no: string
  title: string
  note: string
  /** 없으면 지금 날씨의 바탕(워드마크)을 그린다 */
  image?: { src: string; alt: string }
}[] = [
  {
    no: '01',
    title: WEATHER.name ?? 'Beads',
    note: '2026 겨울 · 비즈 팔찌와 목걸이',
  },
  {
    no: '00',
    title: '첫 버터웨더',
    note: '2025 · 키링과 스트랩, 크림 바탕의 그림들',
    image: {
      src: '/brand/weather-00.jpg',
      alt: '크림 바탕의 일러스트와 배너 모음',
    },
  },
]

/**
 * 나래의 그림. 나래가 피그마에서 다시 칠한 무늬 다섯 장이다
 * (`public/illustrations/figma/README.md`). **아직 팔지 않는다** — 포스터·엽서로
 * 찍게 되면 상품으로 옮긴다.
 */
export const DRAWINGS = [
  { src: '/illustrations/figma/tulip-sky.svg', name: 'Tulip, sky' },
  { src: '/illustrations/figma/berry-orange.svg', name: 'Berry, orange' },
  { src: '/illustrations/figma/flower-green.svg', name: 'Flower, green' },
  { src: '/illustrations/figma/scribble-purple.svg', name: 'Scribble, purple' },
  { src: '/illustrations/figma/watering-can-yellow.svg', name: 'Watering can' },
] as const
