// 화성학 로직: 음이름 표기, 코드 해석, 키별 코드, 보이싱, 코드 인식
export type Note = { li: number; a: number; pc: number; name: string };
export type Tone = { t: string; lab: string; s: number; pc: number; name: string };
export type Quality = { d: string; a: string[]; iv: string[]; s: number[] };
export type Chord = {
  name: string;
  root: Note;
  rootPc: number;
  q: Quality;
  tones: Tone[];
  bass: (Note & { lab: string }) | null;
};
export type Voicing = { t: string; d: string; n: number[] };
export type Spec = [string, number, number, string, number?, number?];
export type Mode = "maj" | "min";

const L = "CDEFGAB";
const NAT = [0, 2, 4, 5, 7, 9, 11];
export const BLACK = new Set([1, 3, 6, 8, 10]);
export const SH = ["C", "C♯", "D", "E♭", "E", "F", "F♯", "G", "A♭", "A", "B♭", "B"];
export const REL = ["R", "♭2", "2", "♭3", "3", "4", "♭5", "5", "♭6", "6", "♭7", "7"];

const IV: Record<string, [number, number]> = {
  "1": [1, 0], b2: [2, 1], "2": [2, 2], b3: [3, 3], "3": [3, 4], "4": [4, 5], "#4": [4, 6],
  b5: [5, 6], "5": [5, 7], "#5": [5, 8], b6: [6, 8], "6": [6, 9], bb7: [7, 9], b7: [7, 10],
  "7": [7, 11], b9: [2, 13], "9": [2, 14], "#9": [2, 15], "11": [4, 17], "#11": [4, 18],
  b13: [6, 20], "13": [6, 21],
};

const RAW: [string, string[], string][] = [
  ["", ["", "M", "maj", "major"], "1 3 5"],
  ["m", ["m", "min", "-", "minor"], "1 b3 5"],
  ["dim", ["dim", "°", "o"], "1 b3 b5"],
  ["aug", ["aug", "+"], "1 3 #5"],
  ["sus2", ["sus2", "2"], "1 2 5"],
  ["sus4", ["sus4", "sus"], "1 4 5"],
  ["5", ["5"], "1 5"],
  ["6", ["6"], "1 3 5 6"],
  ["m6", ["m6", "min6"], "1 b3 5 6"],
  ["6/9", ["69", "6add9"], "1 3 5 6 9"],
  ["7", ["7", "dom7"], "1 3 5 b7"],
  ["maj7", ["maj7", "M7", "ma7", "Δ7"], "1 3 5 7"],
  ["m7", ["m7", "min7", "-7"], "1 b3 5 b7"],
  ["mM7", ["mM7", "m(maj7)", "mmaj7", "minmaj7"], "1 b3 5 7"],
  ["m7♭5", ["m7b5", "ø", "ø7", "min7b5"], "1 b3 b5 b7"],
  ["dim7", ["dim7", "°7", "o7"], "1 b3 b5 bb7"],
  ["7sus4", ["7sus4", "7sus"], "1 4 5 b7"],
  ["aug7", ["aug7", "7#5", "+7"], "1 3 #5 b7"],
  ["7♭5", ["7b5"], "1 3 b5 b7"],
  ["add9", ["add9", "add2"], "1 3 5 9"],
  ["madd9", ["madd9", "m(add9)", "madd2"], "1 b3 5 9"],
  ["9", ["9"], "1 3 5 b7 9"],
  ["maj9", ["maj9", "M9"], "1 3 5 7 9"],
  ["m9", ["m9", "min9"], "1 b3 5 b7 9"],
  ["9sus4", ["9sus4", "9sus"], "1 4 5 b7 9"],
  ["7♭9", ["7b9"], "1 3 5 b7 b9"],
  ["7♯9", ["7#9"], "1 3 5 b7 #9"],
  ["11", ["11"], "1 5 b7 9 11"],
  ["m11", ["m11", "min11"], "1 b3 5 b7 9 11"],
  ["7♯11", ["7#11"], "1 3 5 b7 #11"],
  ["maj7♯11", ["maj7#11", "M7#11"], "1 3 5 7 #11"],
  ["13", ["13"], "1 3 5 b7 9 13"],
  ["maj13", ["maj13", "M13"], "1 3 5 7 9 13"],
];

export const Q: Quality[] = RAW.map(([d, a, i]) => {
  const iv = i.split(" ");
  return { d, a, iv, s: iv.map((t) => IV[t][1]) };
});
const AL: Record<string, Quality> = {};
for (const q of Q)
  for (const k of [q.d, ...q.a]) {
    const n = k.replace(/♭/g, "b").replace(/♯/g, "#");
    if (!(n in AL)) AL[n] = q;
  }
export const QD: Record<string, Quality> = Object.fromEntries(Q.map((q) => [q.d, q]));
export const RELQ = ["", "m", "7", "maj7", "m7", "sus2", "sus4", "add9", "madd9", "6", "m6", "6/9", "dim", "dim7", "aug", "m7♭5", "mM7", "7sus4", "9", "maj9", "m9", "7♭9", "7♯9", "11", "13"];

const acc = (a: number) => (a > 0 ? "♯".repeat(a) : "♭".repeat(-a));
const lab = (t: string) => (t === "1" ? "R" : t.replace("bb", "𝄫").replace(/b/g, "♭").replace(/#/g, "♯"));

export function spell(li: number, rp: number, d: number, s: number): Note {
  const l = (li + d - 1) % 7, pc = (rp + s) % 12;
  let a = (((pc - NAT[l]) % 12) + 12) % 12;
  if (a > 6) a -= 12;
  return { li: l, a, pc, name: L[l] + acc(a) };
}

export function parseNote(s: string): Note | null {
  const m = /^([A-Ga-g])(#|b)?$/.exec(s);
  if (!m) return null;
  const li = L.indexOf(m[1].toUpperCase()), a = m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0;
  return { li, a, pc: (NAT[li] + a + 12) % 12, name: L[li] + acc(a) };
}

export function makeChord(root: Note, q: Quality, bass: Note | null): Chord {
  const rp = (NAT[root.li] + root.a + 12) % 12;
  const tones = q.iv
    .map((t) => {
      const [d, s] = IV[t], n = spell(root.li, rp, d, s);
      return { t, lab: lab(t), s, pc: n.pc, name: n.name };
    })
    .sort((a, b) => a.s - b.s);
  let b: Chord["bass"] = null;
  if (bass && bass.pc !== rp) {
    const t = tones.find((t) => t.pc === bass.pc);
    b = { ...bass, lab: t ? t.lab : REL[(bass.pc - rp + 12) % 12] };
  }
  return { name: L[root.li] + acc(root.a) + q.d + (b ? "/" + b.name : ""), root, rootPc: rp, q, tones, bass: b };
}

export function parseChord(input: string): Chord | null {
  const s = input.replace(/\s+/g, "").replace(/♯/g, "#").replace(/♭/g, "b").replace("6/9", "69").replace(/Δ7?/, "maj7");
  const m = /^([A-Ga-g][#b]?)(.*?)(?:\/([A-Ga-g][#b]?))?$/.exec(s);
  if (!m) return null;
  const root = parseNote(m[1]);
  const q = AL[m[2]] || (m[2].length > 2 ? AL[m[2].toLowerCase()] : undefined);
  const bass = m[3] ? parseNote(m[3]) : null;
  if (!root || !q || (m[3] && !bass)) return null;
  return makeChord(root, q, bass);
}

/* ---------- 키별 코드 ---------- */
export const KEYS: Record<Mode, string[]> = {
  maj: ["C", "Db", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"],
  min: ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "G#", "A", "Bb", "B"],
};
export const SETS: Record<Mode, [string, Spec[]][]> = {
  maj: [
    ["3화음", [["I", 1, 0, ""], ["ii", 2, 2, "m"], ["iii", 3, 4, "m"], ["IV", 4, 5, ""], ["V", 5, 7, ""], ["vi", 6, 9, "m"], ["vii°", 7, 11, "dim"]]],
    ["7th", [["Imaj7", 1, 0, "maj7"], ["ii7", 2, 2, "m7"], ["iii7", 3, 4, "m7"], ["IVmaj7", 4, 5, "maj7"], ["V7", 5, 7, "7"], ["vi7", 6, 9, "m7"], ["viiø", 7, 11, "m7♭5"]]],
    ["자주 쓰는 코드", [["I/3", 1, 0, "", 3, 4], ["V/7", 5, 7, "", 7, 11], ["IV/5", 4, 5, "", 5, 7], ["I/5", 1, 0, "", 5, 7], ["IV/1", 4, 5, "", 1, 0], ["Isus4", 1, 0, "sus4"], ["Vsus4", 5, 7, "sus4"], ["Iadd9", 1, 0, "add9"], ["IVadd9", 4, 5, "add9"], ["V7sus4", 5, 7, "7sus4"], ["ii7/5", 2, 2, "m7", 5, 7], ["II (V/V)", 2, 2, ""], ["III7 (V/vi)", 3, 4, "7"], ["iv", 4, 5, "m"], ["♭VI", 6, 8, ""], ["♭VII", 7, 10, ""]]],
  ],
  min: [
    ["3화음", [["i", 1, 0, "m"], ["ii°", 2, 2, "dim"], ["♭III", 3, 3, ""], ["iv", 4, 5, "m"], ["v", 5, 7, "m"], ["♭VI", 6, 8, ""], ["♭VII", 7, 10, ""]]],
    ["7th", [["im7", 1, 0, "m7"], ["iiø7", 2, 2, "m7♭5"], ["♭IIImaj7", 3, 3, "maj7"], ["ivm7", 4, 5, "m7"], ["V7", 5, 7, "7"], ["♭VImaj7", 6, 8, "maj7"], ["♭VII7", 7, 10, "7"]]],
    ["자주 쓰는 코드", [["V", 5, 7, ""], ["i/♭3", 1, 0, "m", 3, 3], ["V/7", 5, 7, "", 7, 11], ["i/5", 1, 0, "m", 5, 7], ["iv/1", 4, 5, "m", 1, 0], ["Vsus4", 5, 7, "sus4"], ["V7sus4", 5, 7, "7sus4"], ["iadd9", 1, 0, "madd9"], ["♭VIadd9", 6, 8, "add9"], ["IV", 4, 5, ""], ["♭II", 2, 1, ""]]],
  ],
};
export const keyNote = (mode: Mode, key: number) => parseNote(KEYS[mode][key])!;
export const keyLabel = (mode: Mode, key: number) => keyNote(mode, key).name + (mode === "maj" ? " 장조" : " 단조");
export function fromSpec(k: Note, sp: Spec): Chord {
  const [, d, s, qd, bd, bs] = sp;
  return makeChord(spell(k.li, k.pc, d, s), QD[qd], bd ? spell(k.li, k.pc, bd, bs!) : null);
}

/* ---------- 보이싱 ---------- */
function stack(pcs: number[], lo: number) {
  const out: number[] = [];
  let m = 0;
  pcs.forEach((pc, i) => {
    if (!i) m = lo + (((pc - lo) % 12) + 12) % 12;
    else { m++; while (m % 12 !== pc) m++; }
    out.push(m);
  });
  return out;
}
const above = (m: number, pc: number) => { m++; while (m % 12 !== pc) m++; return m; };
const fin = (a: number[]) => [...new Set(a)].sort((x, y) => x - y);

export function voicings(c: Chord, withBass: boolean): Voicing[] {
  const T = c.tones, P = [...new Set(T.map((t) => t.pc))], slash = !!c.bass;
  const bpc = c.bass ? c.bass.pc : c.rootPc, bn = c.bass ? c.bass.name : T[0].name;
  const b = 36 + bpc, LH = slash || withBass ? [b, b + 12] : [];
  const lhTxt = LH.length ? ` · 왼손 ${bn} 옥타브` : "";
  const INV = ["기본형", "1전위", "2전위", "3전위"], V: Voicing[] = [];
  for (let i = 0; i < Math.min(P.length, 4); i++) {
    const seq = [...P.slice(i), ...P.slice(0, i)], t = T.find((t) => t.pc === seq[0])!;
    V.push({ t: INV[i], d: `맨 아래 ${t.lab} (${t.name})${lhTxt}`, n: fin([...LH, ...stack(seq, 60)]) });
  }
  const sev = T.find((t) => /7$/.test(t.t)), thr = T.find((t) => ["3", "b3", "4", "2"].includes(t.t));
  const lhT = sev || T.find((t) => /5$/.test(t.t));
  if (P.length >= 3 && lhT && lhT.pc !== bpc) {
    const rest = T.filter((t) => t !== lhT && t.pc !== bpc);
    if (rest.length)
      V.push({ t: "양손 펼친 보이싱", d: `왼손 ${bn}+${lhT.lab}, 오른손 ${rest.map((t) => t.lab).join("-")}`, n: fin([b, above(b, lhT.pc), ...stack(rest.map((t) => t.pc), 60)]) });
  }
  if (P.length === 3 && !slash) {
    const r = 48 + c.rootPc, f = T.find((t) => /5$/.test(t.t)) || T[2], m2 = above(r, f.pc), th = thr || T[1];
    V.push({ t: "오픈 보이싱 (R-5-3)", d: "왼손 R-5, 오른손 위로 3도 — 소리가 넓게 퍼져요", n: fin([r, m2, above(m2 + 12, th.pc)]) });
  }
  if (P.length === 4) {
    const cl = stack(P, 60);
    V.push({ t: "드롭2", d: `위에서 두 번째 음을 한 옥타브 내림${lhTxt}`, n: fin([...LH, cl[2] - 12, cl[0], cl[1], cl[3]]) });
  }
  if (sev && thr) {
    const r = 48 + c.rootPc, a3 = above(r, thr.pc);
    V.push({ t: `셸 보이싱 (R-${thr.lab}-${sev.lab})`, d: "왼손으로 잡는 골격 — 오른손은 멜로디나 텐션", n: fin([...(slash ? [b] : []), r, a3, above(a3, sev.pc)]) });
  }
  return V;
}

/* ---------- 코드 인식 ---------- */
export type Detected = { r: number; q: Quality; om: number; sc: number; name: string };
const eq = (a: Set<number>, b: Set<number>) => a.size === b.size && [...a].every((x) => b.has(x));
export function detect(ms: number[]): Detected[] {
  const pcs = [...new Set(ms.map((m) => m % 12))];
  if (pcs.length < 2) return [];
  const bp = ms[0] % 12, out: Detected[] = [];
  pcs.forEach((r) => {
    const rel = new Set(pcs.map((p) => (p - r + 12) % 12));
    Q.forEach((q, qi) => {
      const qs = new Set(q.s.map((s) => s % 12));
      let om = -1;
      if (eq(rel, qs)) om = 0;
      else if (qs.size > 3 && qs.has(7)) { qs.delete(7); if (eq(rel, qs)) om = 1; }
      if (om >= 0) out.push({ r, q, om, sc: (r === bp ? 0 : 10) + om * 4 + qi * 0.1, name: SH[r] + q.d + (r === bp ? "" : "/" + SH[bp]) });
    });
  });
  const seen = new Set<string>();
  return out.sort((a, b) => a.sc - b.sc).filter((x) => !seen.has(x.name) && !!seen.add(x.name));
}

export const octaveName = (m: number) => Math.floor(m / 12) - 1;
