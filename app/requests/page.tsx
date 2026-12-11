"use client";
import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { FeatureRequest, supabase } from "@/lib/supabase";

const MAX = 1000;

function ago(iso: string) {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 60) return "방금";
  if (s < 3600) return `${Math.floor(s / 60)}분 전`;
  if (s < 86400) return `${Math.floor(s / 3600)}시간 전`;
  if (s < 86400 * 7) return `${Math.floor(s / 86400)}일 전`;
  return new Date(iso).toLocaleDateString("ko-KR");
}

export default function Requests() {
  const [items, setItems] = useState<FeatureRequest[] | null>(null);
  const [name, setName] = useState("");
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ t: string; err?: boolean } | null>(null);

  const load = async () => {
    if (!supabase) return;
    const { data, error } = await supabase
      .from("feature_requests")
      .select("id,name,body,created_at")
      .order("created_at", { ascending: false })
      .limit(200);
    if (error) setMsg({ t: "목록을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.", err: true });
    else setItems(data ?? []);
  };

  useEffect(() => {
    try { setName(localStorage.getItem("fr-name") ?? ""); } catch {}
    load();
  }, []);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const text = body.trim();
    if (!supabase || !text || busy) return;
    setBusy(true);
    setMsg(null);
    const nm = name.trim().slice(0, 30) || null;
    const { error } = await supabase.from("feature_requests").insert({ name: nm, body: text.slice(0, MAX) });
    setBusy(false);
    if (error) { setMsg({ t: "등록하지 못했어요. 잠시 후 다시 시도해 주세요.", err: true }); return; }
    try { localStorage.setItem("fr-name", name.trim()); } catch {}
    setBody("");
    setMsg({ t: "고마워요! 요청이 등록됐어요." });
    load();
  };

  return (
    <>
      <header>
        <div className="wrap">
          <Link href="/" className="back">← 피아노 코드북</Link>
          <h1>기능 요청</h1>
          <p>있었으면 하는 기능이나 불편한 점을 남겨 주세요. 남긴 글은 모두에게 보여요.</p>
        </div>
      </header>
      <main className="wrap">
        <form className="card frm" onSubmit={submit}>
          <label htmlFor="fr-name">이름 <span className="cmeta">(선택)</span></label>
          <input id="fr-name" className="inp" value={name} onChange={(e) => setName(e.target.value)} maxLength={30} placeholder="익명" autoComplete="nickname" />
          <label htmlFor="fr-body">요청 내용</label>
          <textarea id="fr-body" className="inp" value={body} onChange={(e) => setBody(e.target.value)} maxLength={MAX} rows={4} placeholder="예: 코드 진행(2-5-1)을 이어서 들어볼 수 있으면 좋겠어요" required />
          <div className="ctrl" style={{ justifyContent: "space-between" }}>
            <span className={"cmeta" + (msg?.err ? " err" : "")}>{msg?.t ?? `${body.length}/${MAX}`}</span>
            <button className="btn pri" type="submit" disabled={!supabase || busy || !body.trim()}>{busy ? "등록 중…" : "요청 남기기"}</button>
          </div>
        </form>

        <div className="card">
          <h3>남겨진 요청 {items ? `${items.length}개` : ""}</h3>
          {!supabase ? (
            <p className="cmeta">아직 저장소가 연결되지 않았어요. (관리자: Supabase 환경 변수를 설정해 주세요)</p>
          ) : items === null ? (
            <p className="cmeta">불러오는 중…</p>
          ) : items.length === 0 ? (
            <p className="cmeta">아직 요청이 없어요. 첫 요청을 남겨 주세요!</p>
          ) : (
            <ul className="frl">
              {items.map((r) => (
                <li key={r.id}>
                  <div className="frh"><b>{r.name || "익명"}</b><span className="cmeta">{ago(r.created_at)}</span></div>
                  <p>{r.body}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </main>
    </>
  );
}
