#!/usr/bin/env node
// 상품 사진 한 장을 만든다 — Gemini API(Nano Banana Pro).
// 결과 지시문은 docs/brand/photo-direction.md. 키는 .env.local 의 GEMINI_API_KEY.
//
//   node --env-file=.env.local tools/photo/gen.mjs \
//     --ref <실물 사진 경로|URL> [--ref <대표 사진> ...] \
//     --prompt <지시문 파일.txt | "지시문"> --out <저장할.jpg> [--model gemini-3-pro-image] [--size 2K] [--aspect 4:5]
//
// 장당 약 $0.134(2K). 선불 크레딧에서 빠진다.
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'

const sharp = createRequire(path.resolve('package.json'))('sharp')

const args = process.argv.slice(2)
const opt = { ref: [], model: 'gemini-3-pro-image', size: '2K', aspect: '4:5' }
for (let i = 0; i < args.length; i += 2) {
  const k = args[i].replace(/^--/, '')
  if (k === 'ref') opt.ref.push(args[i + 1])
  else opt[k] = args[i + 1]
}
if (!opt.prompt || !opt.out) {
  console.error('필요: --prompt, --out (그리고 보통 --ref)')
  process.exit(1)
}
const key = process.env.GEMINI_API_KEY
if (!key) {
  console.error('GEMINI_API_KEY 가 없다 (.env.local)')
  process.exit(1)
}

const prompt = fs.existsSync(opt.prompt)
  ? fs.readFileSync(opt.prompt, 'utf8')
  : opt.prompt

async function load(ref) {
  const buf = /^https?:\/\//.test(ref)
    ? Buffer.from(await (await fetch(ref)).arrayBuffer())
    : fs.readFileSync(ref)
  // 참고 사진은 1600px 로 줄여 보낸다 — 입력도 돈이고, 이보다 크면 득이 없다
  const jpg = await sharp(buf)
    .rotate()
    .resize(1600, 1600, { fit: 'inside', withoutEnlargement: true })
    .jpeg({ quality: 90 })
    .toBuffer()
  return {
    inlineData: { mimeType: 'image/jpeg', data: jpg.toString('base64') },
  }
}

const parts = [...(await Promise.all(opt.ref.map(load))), { text: prompt }]
const res = await fetch(
  `https://generativelanguage.googleapis.com/v1beta/models/${opt.model}:generateContent`,
  {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify({
      contents: [{ role: 'user', parts }],
      generationConfig: {
        responseModalities: ['IMAGE'],
        imageConfig: { aspectRatio: opt.aspect, imageSize: opt.size },
      },
    }),
  }
)
const data = await res.json()
if (!res.ok) {
  console.error(
    '실패',
    res.status,
    data.error?.message ?? JSON.stringify(data).slice(0, 300)
  )
  process.exit(1)
}
const img = data.candidates?.[0]?.content?.parts?.find(
  (p) => p.inlineData
)?.inlineData
if (!img) {
  console.error(
    '이미지가 오지 않았다',
    data.candidates?.[0]?.finishReason,
    JSON.stringify(data).slice(0, 300)
  )
  process.exit(1)
}
fs.mkdirSync(path.dirname(opt.out), { recursive: true })
await sharp(Buffer.from(img.data, 'base64'))
  .jpeg({ quality: 90 })
  .toFile(opt.out)
const u = data.usageMetadata ?? {}
console.log(
  `저장 ${opt.out} · 출력 토큰 ${u.candidatesTokenCount ?? '?'} · 모델 ${opt.model}`
)
