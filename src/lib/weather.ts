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
