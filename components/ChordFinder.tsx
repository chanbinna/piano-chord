"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Keyboard, { KeyInfo, LabelMode, span } from "./Keyboard";
import useNarrow from "./useNarrow";
import { play } from "@/lib/audio";
import {
  Chord, Mode, KEYS, SETS, SH, RELQ, QD, fromSpec, keyLabel, keyNote, makeChord, octaveName, parseChord, parseNote, voicings,
} from "@/lib/theory";

const EX = ["Cmaj7", "F#m7b5", "D/F#", "Bbadd9", "E7#9", "Abmaj9", "Gsus4"];

type Props = { incoming: Chord | null };

export default function ChordFinder({ incoming }: Props) {
  const [mode, setMode] = useState<Mode>("maj");
  const [key, setKey] = useState(7);
  const [chord, setChord] = useState<Chord>(() => fromSpec(keyNote("maj", 7), SETS.maj[2][1][1]));
  const [roman, setRoman] = useState("V/7");
  const [v, setV] = useState(0);
  const [lab, setLab] = useState<LabelMode>("deg");
  const [bass, setBass] = useState(false);
  const [q, setQ] = useState("");
  const narrow = useNarrow();
  const wrap = useRef<HTMLDivElement>(null);

  const V = useMemo(() => voicings(chord, bass), [chord, bass]);
  const cur = V[Math.min(v, V.length - 1)];

  const select = (c: Chord, r = "", sound = false) => {
    setChord(c); setRoman(r); setV(0);
    if (sound) play(voicings(c, bass)[0].n);
  };

  useEffect(() => {
    if (incoming) { setQ(incoming.name); select(incoming, "", true); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [incoming]);

  // 데스크톱: 가운데로 스크롤
  useEffect(() => {
    const w = wrap.current;
    if (w && !narrow) w.scrollLeft = (w.scrollWidth - w.clientWidth) / 2;
  }, [narrow]);

  const info = (m: number): KeyInfo | null => {
    const pc = m % 12, t = chord.tones.find((t) => t.pc === pc);
    if (t) return { cls: t.t === "1" ? "mr" : "mt", deg: t.lab, nm: t.name };
    if (chord.bass && chord.bass.pc === pc) return { cls: "mb", deg: chord.bass.lab, nm: chord.bass.name };
    return null;
  };

  const kn = keyNote(mode, key);
  const changeKey = (m: Mode, k: number) => {
    setMode(m); setKey(k);
    const sp = SETS[m][0][1][0];
    select(fromSpec(keyNote(m, k), sp), sp[0]);
  };

  const parsed = q.trim() ? parseChord(q) : null;
  const onSearch = (s: string) => {
    setQ(s);
    const c = s.trim() ? parseChord(s) : null;
    if (c) select(c);
  };

  // 폰에서는 누른 음 주변 2옥타브만 확대, 그 외엔 C2~B5 고정
  const [mlo, mhi] = narrow
    ? span(cur.n)
    : [36, Math.max(83, Math.ceil((Math.max(...cur.n) + 1) / 12) * 12 - 1)];

  return (
    <>
      <div className="card">
        <div className="top">
          <input
            type="search" value={q} onChange={(e) => onSearch(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && parsed) select(parsed, "", true); }}
            placeholder="코드 검색 — 예: F#m7b5, D/F#, Bbadd9" autoComplete="off" spellCheck={false} aria-label="코드 검색"
          />
          <div className="seg">
            {(["maj", "min"] as Mode[]).map((m) => (
              <button key={m} aria-pressed={mode === m} onClick={() => changeKey(m, key)}>{m === "maj" ? "장조" : "단조"}</button>
            ))}
          </div>
        </div>
        <div className="hint">
          {q.trim() && !parsed ? (
            <span className="err">아직 모르는 표기예요 — C, Cm7, Cmaj7, Cm7b5, Csus4, Cadd9, C/E 처럼 써 보세요</span>
          ) : (
            <>
              <span>{parsed ? `찾음: ${parsed.name} · 예:` : "예:"}</span>
              {EX.map((e) => (
                <button key={e} onClick={() => { setQ(e); select(parseChord(e)!, "", true); }}>{e}</button>
              ))}
            </>
          )}
        </div>
        <div className="keys" aria-label="키 선택">
          <span className="cmeta">키</span>
          {KEYS[mode].map((k, i) => (
            <button key={k} className="chip" aria-pressed={i === key} onClick={() => changeKey(mode, i)}>
              <b>{parseNote(k)!.name}</b>
            </button>
          ))}
        </div>
      </div>

      <div className="card">
        <h3 className="title">{keyLabel(mode, key)}의 코드</h3>
        {SETS[mode].map(([title, arr]) => (
          <div key={title}>
            <h3>{title}</h3>
            <div className="chips">
              {arr.map((sp) => {
                const c = fromSpec(kn, sp);
                return (
                  <button key={sp[0]} className="chip" aria-pressed={chord.name === c.name} onClick={() => select(c, sp[0], true)}>
                    <small>{sp[0]}</small><b>{c.name}</b>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <div className="card">
        <div className="chead">
          <div>
            <div className="cmeta">{roman ? `${keyLabel(mode, key)} · ${roman}` : "코드"}</div>
            <div className="cname">{chord.name}</div>
          </div>
          <div className="ctrl">
            <button className="btn pri" onClick={() => play(cur.n)}>▶ 같이 치기</button>
            <button className="btn" onClick={() => play(cur.n, true)}>▶ 아르페지오</button>
          </div>
        </div>
        <div className="tones">
          {chord.tones.map((t) => (
            <span key={t.t} className={"tn" + (t.t === "1" ? " r" : "")}><small>{t.lab}</small>{t.name}</span>
          ))}
          {chord.bass && !chord.tones.some((t) => t.pc === chord.bass!.pc) && (
            <span className="tn bs"><small>베이스</small>{chord.bass.name}</span>
          )}
        </div>
        <div className="ctrl" style={{ marginTop: 14 }}>
          <div className="seg">
            {([["deg", "도수"], ["name", "음이름"], ["none", "없음"]] as [LabelMode, string][]).map(([k, t]) => (
              <button key={k} aria-pressed={lab === k} onClick={() => setLab(k)}>{t}</button>
            ))}
          </div>
          <button
            className="btn" aria-pressed={bass} disabled={!!chord.bass} onClick={() => setBass(!bass)}
            title={chord.bass ? "슬래시 코드는 베이스를 항상 보여줘요" : ""}
          >왼손 베이스 같이 보기</button>
        </div>
        <div className={"kbwrap" + (narrow ? " fit" : "")} ref={wrap}>
          <Keyboard notes={cur.n} lo={mlo} hi={mhi} info={info} mode={lab} big onKey={(m) => play([m])} />
        </div>
        <div className="vlabel">{cur.t} — {cur.d}</div>
      </div>

      <div className="card">
        <h3>자리바꿈 · 보이싱 — 눌러서 위 건반에 보기</h3>
        <div className="vgrid">
          {V.map((x, i) => {
            const [lo, hi] = span(x.n);
            return (
              <button key={x.t} className="vc" aria-pressed={x === cur} onClick={() => { setV(i); play(x.n); }}>
                <span className="vt">{x.t}</span>
                <Keyboard notes={x.n} lo={lo} hi={hi} info={info} mode="none" />
                <span className="vn">{x.n.map((m) => (info(m)?.nm ?? SH[m % 12]) + octaveName(m)).join(" · ")}</span>
                <span className="vd">{x.d}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="card">
        <h3>같은 루트의 다른 코드</h3>
        <div className="chips">
          {RELQ.map((d) => {
            const c = makeChord(chord.root, QD[d], null);
            return (
              <button key={d || "maj"} className="chip sm" aria-pressed={c.name === chord.name} onClick={() => select(c, "", true)}>
                <b>{c.name}</b>
              </button>
            );
          })}
        </div>
      </div>
    </>
  );
}
