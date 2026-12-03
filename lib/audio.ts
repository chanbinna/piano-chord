// 피아노 소리: Salamander Grand Piano 샘플(public/samples), 로딩 전엔 합성음으로 대체
const SN = ["A1", "C2", "Ds2", "Fs2", "A2", "C3", "Ds3", "Fs3", "A3", "C4", "Ds4", "Fs4", "A4", "C5", "Ds5", "Fs5", "A5", "C6", "Ds6", "Fs6", "A6", "C7"];
const PC: Record<string, number> = { C: 0, Ds: 3, Fs: 6, A: 9 };
const smpMidi = (n: string) => PC[n.slice(0, -1)] + 12 * (+n.slice(-1) + 1);

let ac: AudioContext | null = null;
const SMP = new Map<number, AudioBuffer>();
let loading = false;

function ctx() {
  if (!ac) {
    const C = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ac = new C();
  }
  if (ac.state === "suspended") ac.resume();
  return ac;
}

export function loadSamples() {
  if (loading || typeof window === "undefined") return;
  loading = true;
  const a = ctx();
  SN.forEach((n) =>
    fetch(`/samples/${n}.mp3`)
      .then((r) => { if (!r.ok) throw new Error(n); return r.arrayBuffer(); })
      .then((b) => a.decodeAudioData(b))
      .then((buf) => SMP.set(smpMidi(n), buf))
      .catch(() => {})
  );
}

function sample(m: number, t: number, dur: number, n: number) {
  if (!SMP.size) return false;
  const a = ctx();
  const k = [...SMP.keys()].reduce((p, c) => (Math.abs(c - m) < Math.abs(p - m) ? c : p));
  const src = a.createBufferSource(), g = a.createGain(), v = 0.9 / Math.sqrt(n);
  src.buffer = SMP.get(k)!;
  src.playbackRate.value = 2 ** ((m - k) / 12);
  g.gain.setValueAtTime(v, t);
  g.gain.setValueAtTime(v, t + dur - 0.6);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  src.connect(g).connect(a.destination);
  src.start(t);
  src.stop(t + dur + 0.05);
  return true;
}

function synth(m: number, t: number, dur: number, n: number) {
  const a = ctx(), f = 440 * 2 ** ((m - 69) / 12), g = a.createGain(), lp = a.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.setValueAtTime(Math.min(9000, f * 7), t);
  lp.frequency.exponentialRampToValueAtTime(Math.max(f * 1.5, 300), t + dur);
  ([[1, "triangle", 0.55], [2, "sine", 0.2], [3, "sine", 0.07]] as const).forEach(([k, ty, v]) => {
    const o = a.createOscillator(), og = a.createGain();
    o.type = ty; o.frequency.value = f * k; og.gain.value = v;
    o.connect(og).connect(lp); o.start(t); o.stop(t + dur + 0.05);
  });
  lp.connect(g).connect(a.destination);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(0.4 / Math.sqrt(n), t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
}

export function play(ms: number[], arp = false) {
  try {
    const t = ctx().currentTime + 0.03, s = [...ms].sort((a, b) => a - b);
    s.forEach((m, i) => {
      const tt = t + (arp ? i * 0.14 : i * 0.004), d = arp ? 3 : 2.8, n = arp ? 2 : s.length;
      if (!sample(m, tt, d, n)) synth(m, tt, d, n);
    });
  } catch {}
}
