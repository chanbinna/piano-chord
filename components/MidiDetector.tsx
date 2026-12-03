"use client";
import { useEffect, useRef, useState } from "react";
import Keyboard, { KeyInfo, span } from "./Keyboard";
import useNarrow from "./useNarrow";
import { play } from "@/lib/audio";
import { REL, SH, detect, octaveName } from "@/lib/theory";

type Props = { onOpen: (name: string) => void };

export default function MidiDetector({ onOpen }: Props) {
  const [held, setHeld] = useState<Set<number>>(new Set());
  const [status, setStatus] = useState("화면 건반을 눌러도 돼요");
  const access = useRef<MIDIAccess | null>(null);
  const narrow = useNarrow();

  const ms = [...held].sort((a, b) => a - b);
  const R = detect(ms), best = R[0];

  const info = (m: number): KeyInfo => {
    const pc = m % 12;
    if (!best) return { cls: "mt", deg: "", nm: SH[pc] };
    const iv = (pc - best.r + 12) % 12;
    return { cls: iv === 0 ? "mr" : "mt", deg: REL[iv], nm: SH[pc] };
  };

  const toggle = (m: number) =>
    setHeld((h) => {
      const n = new Set(h);
      if (n.has(m)) n.delete(m);
      else { n.add(m); play([m]); }
      return n;
    });

  const onMsg = (e: MIDIMessageEvent) => {
    if (!e.data) return;
    const [st, n, v] = e.data, c = st & 0xf0;
    if (c !== 0x80 && c !== 0x90) return;
    setHeld((h) => {
      const s = new Set(h);
      if (c === 0x90 && v > 0) s.add(n); else s.delete(n);
      return s;
    });
  };

  const connect = async () => {
    if (!navigator.requestMIDIAccess) {
      setStatus("이 브라우저는 MIDI를 지원하지 않아요 (Chrome·Edge에서 열어 주세요). 화면 건반으로 테스트해 보세요.");
      return;
    }
    try {
      const a = await navigator.requestMIDIAccess();
      access.current = a;
      const hook = () => {
        let n = 0;
        a.inputs.forEach((i) => { n++; i.onmidimessage = onMsg; });
        setStatus(n ? `MIDI 기기 ${n}개 연결됨 — 쳐 보세요` : "연결된 MIDI 기기가 없어요. 케이블을 꽂고 다시 눌러 주세요.");
      };
      hook();
      a.onstatechange = hook;
    } catch {
      setStatus("MIDI 접근이 거절됐어요. 브라우저 주소창의 권한 설정을 확인해 주세요.");
    }
  };

  useEffect(() => () => { access.current?.inputs.forEach((i) => { i.onmidimessage = null; }); }, []);

  let lo = 36, hi = 83;
  if (ms.length) {
    if (narrow) { const [a, b] = span(ms); lo = Math.min(48, a); hi = Math.max(71, b); }
    else { lo = Math.min(36, Math.floor(ms[0] / 12) * 12); hi = Math.max(83, Math.ceil((ms[ms.length - 1] + 1) / 12) * 12 - 1); }
  } else if (narrow) { lo = 48; hi = 71; }

  const sub = best
    ? best.om ? "5음 생략으로 읽었어요" : ""
    : ms.length < 2 ? "건반을 두 음 이상 누르거나 MIDI 키보드로 쳐 보세요" : "아는 코드 모양이 아니에요";

  return (
    <div className="card">
      <div className="ctrl">
        <button className="btn pri" onClick={connect}>MIDI 키보드 연결</button>
        <button className="btn" onClick={() => setHeld(new Set())}>지우기</button>
        <span className="cmeta">{status}</span>
      </div>
      <div style={{ marginTop: 18 }}>
        <div className="dname">{best ? best.name : ms.length ? "?" : "—"}</div>
        <div className="cmeta">{sub}</div>
        <div className="vlabel">{ms.map((m) => SH[m % 12] + octaveName(m)).join("  ")}</div>
      </div>
      <div className={"kbwrap" + (narrow ? " fit" : "")}>
        <Keyboard notes={ms} lo={lo} hi={hi} info={info} mode="name" big onKey={toggle} />
      </div>
      {best && (
        <div className="ctrl" style={{ marginTop: 14 }}>
          <button className="btn" onClick={() => onOpen(best.name)}>코드 찾기에서 보이싱 보기 →</button>
        </div>
      )}
      <h3 style={{ marginTop: 16 }}>다르게 읽으면</h3>
      <div className="chips">
        {R.length > 1
          ? R.slice(1, 6).map((r) => (
              <button key={r.name} className="chip sm" onClick={() => onOpen(r.name)}><b>{r.name}</b></button>
            ))
          : <span className="cmeta">—</span>}
      </div>
    </div>
  );
}
