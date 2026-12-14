# 다른 기기에서 이어가기 — 2026-12-14

이 파일은 **새 맥북에서 Claude Code 로 이어서 작업할 때** 먼저 읽는 것이다. 코드·문서·작업 기록은 GitHub 에 다 있다. 여기에는 **저장소 밖에 있던 것**(Claude 가 기억하던 작업 방식, 이 기기에만 있던 파일)을 옮겨 적는다.

새 기기 준비는 [README 「시작하기」](../../README.md) 그대로다. 그다음 Claude Code 에게 「`CLAUDE.md` 와 `docs/plan/handoff.md` 를 읽고 이어서 하자」라고 하면 된다.

## 1. `.env.local` — 손으로 옮긴다

git 에 없다. **쓰던 기기의 파일을 USB·비밀번호 관리자처럼 남지 않는 길로 옮긴다.** 메일·Slack·git 으로 보내지 않는다.

| 이름                                                     | 무엇                        | 어디서                                  |
| -------------------------------------------------------- | --------------------------- | --------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`                               | Supabase 주소               | Supabase → Settings → API               |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`                   | 공개 키                     | 같은 곳                                 |
| `SUPABASE_SECRET_KEY`                                    | RLS 를 지나는 키 ⚠️         | 같은 곳 (CLI 는 `--reveal`)             |
| `SUPABASE_DB_PASSWORD`                                   | CLI 용                      | 프로젝트 만들 때 정한 값                |
| `PAYAPP_USER_ID` · `LINK_KEY` · `LINK_VALUE` · `PAY_KEY` | 페이앱 결제                 | 페이앱 판매자 사이트 → 설정 → 연동 정보 |
| `RESEND_API_KEY`                                         | 주문 메일                   | Resend                                  |
| `GEMINI_API_KEY`                                         | 상품 사진 만들기(로컬 전용) | Google AI Studio → API keys (설아 계정) |

**비밀 값은 사람이 넣는다** — Claude 에게 붙여 넣지 않는다. Vercel 의 값은 클라우드에 있으니 옮길 필요 없다.

## 2. CLI 로그인 — 새 기기에서 한 번씩

```bash
gh auth login                    # PR 만들기·머지
npm i -g vercel && vercel login  # 배포·로그·환경변수
vercel link                      # butterweather 프로젝트에 묶기
brew install supabase/tap/supabase
supabase login && supabase link --project-ref rvbwqjiohpepmsiylyum
brew install poppler             # 인쇄물 PDF→SVG (필요할 때만)
```

Supabase 마이그레이션은 이제 **`main` 에 머지하면 자동 적용**된다(CLAUDE.md 3-2절). CLI 는 확인용이다.

## 3. Claude 가 기억하던 작업 방식

이 기기의 Claude 메모리에 있던 것이다. 새 기기의 Claude 에게는 없으니 여기서 읽는다.

- **보고는 한국어로** — 결과뿐 아니라 진행 안내, 명령 설명까지. 코드·경로는 원문 그대로 (2026-11-21 홍설아)
- **Claude 가 만든 PR 은 체크가 통과하면 바로 머지한다** — 다시 묻지 않는다. 단 **먼저 묻는 것**: DB 마이그레이션, 데이터 삭제, 외부 서비스 설정 변경, 색·리듬 같은 브랜드 판단, 크레딧·돈이 드는 생성
- **비밀 값은 사람이 넣는다** — Vercel 환경변수 지우기·재배포·로그 확인은 Claude 가 CLI 로 한다(승인 뒤). 키 값을 넣는 것만 사람이 별도 터미널에서
- **결제는 사람이 한다** — Claude 는 결제 버튼을 누르지 않는다. 테스트 결제도 사람이
- **사람·개인정보를 외부 요청에 싣지 않는다** — 이메일·이름 등
- **검색 노출(robots)은 홍설아 신호 전까지 막아 둔다** (2026-12-05)
- **브랜드**: 버터웨더는 이나래의 레이블, 한 편이 「날씨」, 화면 틀은 「바탕 + {object}」 — [foundation.md 5-16절](../brand/foundation.md)
- **사진 결**: 목걸이는 장면 속 순간, 팔찌·반지·키링은 초근접, 타투·소품 없음 — [photo-direction.md](../brand/photo-direction.md)

## 4. 이 기기에만 있던 것

| 무엇                         | 어디 (이 기기)               | 새 기기에서                                                                  |
| ---------------------------- | ---------------------------- | ---------------------------------------------------------------------------- |
| 상품 사진 원본(2K)           | 임시 폴더 — 곧 지워진다      | 필요 없다. 사이트에 쓰는 1600px 는 Supabase `product-images/{slug}/` 에 있다 |
| 플리마켓 인쇄물(PDF·SVG)     | 바탕화면 `버터웨더-인쇄/`    | 다시 쓸 일이 있으면 직접 옮긴다                                              |
| 나래에게 넘긴 사진 문서 사본 | 바탕화면 `버터웨더-나래/`    | 원본은 `docs/brand/photo-direction.md`                                       |
| 시안 페이지(Claude 아티팩트) | claude.ai — 계정에 남아 있다 | 브랜드 정의·홈 시안: claude.ai/artifact/D2zZEvyh3DjnFiJNtueSCc               |

## 5. 다음에 할 것

[CLAUDE.md 9절 「다음 순서」](../../CLAUDE.md)가 기준이다. 요약:

1. **나래가 정할 것** — 날씨 01 이름, 번호 기준, 그림 제목 (`src/lib/weather.ts`)
2. **사진 다시 뽑기** — 04 장식 순서, 12 두 번째 컷 크기, 15 두 번째 컷(새로 만든 것 교체 여부), 18 반지 구성. `tools/photo/gen.mjs`
3. **검색 노출 열기** — 신호 대기
4. **알림톡** — 카카오톡 채널·사업자 인증이 먼저
5. **옛 사이트 정리** — `global-butter-weather` 가 아직 열려 있고, 손님이 주문 금액을 정할 수 있는 구멍(옛 `0005` 정책)이 남아 있다. 이나래 계정이라 나래와 정한다
6. **페이앱 상호 표기** — 결제 내역에 「(주)유디아이디」로 찍힌다. 페이앱에 문의 중
7. **Weave** — 남은 크레딧을 쓰고 해지. 사진은 Gemini API 로 만든다
