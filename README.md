# 피아노 코드북

키를 고르면 자주 쓰는 코드가 나오고, 코드를 고르면 자리바꿈·보이싱을 건반에서 보고 들을 수 있는 피아노 코드 사전.
MIDI 키보드로 치면 코드 이름을 알려주는 탭 포함.

## 실행
```bash
npm install
npm run dev     # http://localhost:3000
npm run build && npm start
```

## 구조
- `lib/theory.ts` — 음이름 표기, 코드 해석(`parseChord`), 키별 코드(`SETS`), 보이싱(`voicings`), 코드 인식(`detect`)
- `lib/audio.ts` — 피아노 샘플 재생 (로딩 전엔 합성음)
- `components/Keyboard.tsx` — SVG 건반
- `components/ChordFinder.tsx` — 코드 찾기 탭
- `components/MidiDetector.tsx` — 코드 인식(MIDI) 탭
- `public/samples/` — Salamander Grand Piano 샘플 (Alexander Holm, CC BY 3.0)

## 배포
Vercel에서 이 저장소를 Import 하면 설정 없이 배포됩니다.
