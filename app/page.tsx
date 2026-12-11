"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import ChordFinder from "@/components/ChordFinder";
import MidiDetector from "@/components/MidiDetector";
import { loadSamples } from "@/lib/audio";
import { Chord, parseChord } from "@/lib/theory";

type Tab = "find" | "midi";

export default function Home() {
  const [tab, setTab] = useState<Tab>("find");
  const [incoming, setIncoming] = useState<Chord | null>(null);

  useEffect(() => {
    loadSamples();
    const route = () => setTab(location.hash === "#midi" ? "midi" : "find");
    route();
    window.addEventListener("hashchange", route);
    return () => window.removeEventListener("hashchange", route);
  }, []);

  const go = (t: Tab) => { location.hash = t; };
  const open = (name: string) => {
    const c = parseChord(name);
    if (c) { setIncoming(c); go("find"); }
  };

  return (
    <>
      <header>
        <div className="wrap">
          <h1>피아노 코드북</h1>
          <p>키를 고르면 자주 쓰는 코드가 나오고, 코드를 고르면 자리바꿈과 보이싱을 건반에서 보고 들을 수 있어요.</p>
          <div className="tabs" role="tablist">
            <button role="tab" aria-selected={tab === "find"} onClick={() => go("find")}>코드 찾기</button>
            <button role="tab" aria-selected={tab === "midi"} onClick={() => go("midi")}>코드 인식 (MIDI)</button>
          </div>
        </div>
      </header>
      <main className="wrap">
        <section hidden={tab !== "find"}><ChordFinder incoming={incoming} /></section>
        <section hidden={tab !== "midi"}><MidiDetector onOpen={open} /></section>
        <p className="note">
          피아노 소리: Salamander Grand Piano (Alexander Holm, CC BY 3.0). MIDI 연결은 Chrome·Edge에서 되고, Safari는 지원하지 않아요.
        </p>
        <div className="foot">
          <Link href="/requests" className="btn sm">이수빈 기능요청</Link>
        </div>
      </main>
    </>
  );
}
