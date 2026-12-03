import { BLACK } from "@/lib/theory";

export type KeyInfo = { cls: "mr" | "mt" | "mb"; deg: string; nm: string };
export type LabelMode = "deg" | "name" | "none";

type Props = {
  notes: number[];
  lo: number;
  hi: number;
  info: (m: number) => KeyInfo | null;
  mode: LabelMode;
  big?: boolean;
  onKey?: (m: number) => void;
};

export default function Keyboard({ notes, lo, hi, info, mode, big = false, onKey }: Props) {
  const W = big ? 26 : 14, H = big ? 132 : 72, bw = W * 0.62, bh = H * 0.62;
  const set = new Set(notes);
  const whites: { m: number; x: number }[] = [], blacks: { m: number; x: number }[] = [];
  let x = 0;
  for (let m = lo; m <= hi; m++) {
    if (!BLACK.has(m % 12)) { whites.push({ m, x }); x += W; }
    else blacks.push({ m, x: x - bw / 2 });
  }

  const dot = (m: number, cx: number, cy: number, r: number) => {
    const i = info(m) || { cls: "mt", deg: "", nm: "" };
    const t = mode === "deg" ? i.deg : mode === "name" ? i.nm : "";
    return (
      <g key={"d" + m} className="mk">
        <circle className={i.cls} cx={cx} cy={cy} r={r} />
        {t && (
          <text x={cx} y={cy} dy=".36em" fontSize={(r * (t.length > 2 ? 0.78 : 1.02)).toFixed(1)}>
            {t}
          </text>
        )}
      </g>
    );
  };

  const click = onKey ? (m: number) => () => onKey(m) : () => undefined;

  return (
    <svg viewBox={`0 0 ${x} ${H}`} role="img" aria-label={`건반: ${notes.length}개 음`}>
      {whites.map(({ m, x }) => (
        <rect key={m} className={"w" + (set.has(m) ? " on" : "")} x={x + 0.5} y={0.5} width={W - 1} height={H - 1} rx={3} onClick={click(m)} style={onKey ? { cursor: "pointer" } : undefined} />
      ))}
      {blacks.map(({ m, x }) => (
        <rect key={m} className={"b" + (set.has(m) ? " on" : "")} x={x} y={0} width={bw} height={bh} rx={2} onClick={click(m)} style={onKey ? { cursor: "pointer" } : undefined} />
      ))}
      <g pointerEvents="none">
        {whites.map(({ m, x }) =>
          set.has(m) ? dot(m, x + W / 2, H - W * 0.6, W * 0.38)
          : big && m % 12 === 0 ? <text key={"c" + m} className="cl" x={x + W / 2} y={H - 8} fontSize={9}>C{m / 12 - 1}</text>
          : null
        )}
        {blacks.map(({ m, x }) => (set.has(m) ? dot(m, x + bw / 2, bh - bw * 0.8, bw * 0.45) : null))}
      </g>
    </svg>
  );
}

/** 음 목록을 감싸는 옥타브 범위 (최소 2옥타브) */
export function span(n: number[], min = 23): [number, number] {
  const lo = Math.floor(Math.min(...n) / 12) * 12;
  let hi = Math.ceil((Math.max(...n) + 1) / 12) * 12 - 1;
  if (hi - lo < min) hi = lo + min;
  return [lo, hi];
}
