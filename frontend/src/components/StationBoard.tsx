import { useEffect, useState, type ReactNode } from "react";

export interface StationCfg {
  id: string;
  name: string;
  lineName: string;
  lineColor: string;
  dirs: [string, string];
}

export const STATIONS: StationCfg[] = [
  { id: "chorsu", name: "Chorsu", lineName: "O'zbekiston liniyasi", lineColor: "#378ADD", dirs: ["Beruniy", "Do'stlik"] },
  { id: "tinchlik", name: "Tinchlik", lineName: "O'zbekiston liniyasi", lineColor: "#378ADD", dirs: ["Beruniy", "Do'stlik"] },
  { id: "paxtakor", name: "Paxtakor", lineName: "Chilonzor liniyasi", lineColor: "#E24B4A", dirs: ["Buyuk Ipak Yo'li", "Chinor"] },
  { id: "mustaqillik", name: "Mustaqillik maydoni", lineName: "O'zbekiston liniyasi", lineColor: "#378ADD", dirs: ["Beruniy", "Do'stlik"] },
];

const CARS = 6;
const DWELL = 25;

export interface DirState {
  cars: number[];
  /** Estimated number of people leaving each car at this station (simulated). */
  off: number[];
  atStation: boolean;
  etaSeconds: number;
  dwellLeft: number;
  headway: number;
}

function rand(a: number, b: number) {
  return Math.floor(Math.random() * (b - a + 1)) + a;
}

function genCars(): number[] {
  return Array.from({ length: CARS }, () => {
    const r = Math.random();
    if (r < 0.12) return rand(0, 2);
    if (r < 0.35) return rand(3, 10);
    if (r < 0.75) return rand(11, 40);
    return rand(41, 60);
  });
}

// Roughly 5–35% of a car gets off at a given station.
function genOff(cars: number[]): number[] {
  return cars.map((n) => Math.round(n * (0.05 + Math.random() * 0.3)));
}

function genDir(atStation = Math.random() < 0.3): DirState {
  const cars = genCars();
  return {
    cars,
    off: genOff(cars),
    atStation,
    etaSeconds: atStation ? 0 : rand(60, 240),
    dwellLeft: atStation ? rand(8, DWELL) : 0,
    headway: rand(180, 300),
  };
}

function tick(d: DirState): DirState {
  if (d.atStation) {
    if (d.dwellLeft > 1) return { ...d, dwellLeft: d.dwellLeft - 1 };
    const cars = genCars();
    return { ...d, atStation: false, etaSeconds: d.headway, headway: rand(180, 300), cars, off: genOff(cars) };
  }
  if (d.etaSeconds > 1) return { ...d, etaSeconds: d.etaSeconds - 1 };
  return { ...d, atStation: true, etaSeconds: 0, dwellLeft: DWELL };
}

function drift(cars: number[]) {
  return cars.map((n) => Math.max(0, Math.min(60, n + rand(-4, 4))));
}

// Kept outside React so the page and the fullscreen display show the same trains.
const simCache = new Map<string, [DirState, DirState]>();

function getSim(id: string): [DirState, DirState] {
  let s = simCache.get(id);
  if (!s) {
    s = [genDir(), genDir()];
    simCache.set(id, s);
  }
  return s;
}

export function useStationSim(stationId: string) {
  const [dirs, setDirs] = useState<[DirState, DirState]>(() => getSim(stationId));
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    setDirs(getSim(stationId));
    const update = (fn: (d: DirState) => DirState) => {
      const next = getSim(stationId).map(fn) as [DirState, DirState];
      simCache.set(stationId, next);
      setDirs(next);
    };
    const t = setInterval(() => {
      setNow(new Date());
      update(tick);
    }, 1000);
    const d = setInterval(() => update((x) => ({ ...x, cars: drift(x.cars) })), 10000);
    return () => {
      clearInterval(t);
      clearInterval(d);
    };
  }, [stationId]);

  return { dirs, now };
}

const level = (n: number) => (n <= 10 ? 1 : n <= 40 ? 2 : 3);
const FILL: Record<number, string> = { 1: "#2E9E4F", 2: "#F2A30F", 3: "#E03A3A" };
const DARK: Record<number, string> = { 1: "#1D6B34", 2: "#A86A00", 3: "#9E2222" };

// Alighting estimate shown as a range in the car's top strip.
// White strip with red figures: stands out on green, amber and red cars alike.
const OFF_RED = "#D42020";
const OFF_RANGES: [number, string][] = [
  [0, "0–1"],
  [3, "1–3"],
  [5, "3–5"],
  [10, "5–10"],
  [15, "10–15"],
  [Infinity, "15+"],
];
const offRange = (n: number) => OFF_RANGES.find(([max]) => n <= max)![1];

function Person({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <circle cx={x} cy={y + 15} r={16} fill="#fff" />
      <rect x={x - 20} y={y + 36} width={40} height={60} rx={17} fill="#fff" />
    </g>
  );
}

function Nose({ a, y, h, s, front }: { a: number; y: number; h: number; s: 1 | -1; front: boolean }) {
  const t = front ? 66 : 30;
  const p = (dx: number) => a + s * dx;
  const d = `M${a},${y} L${a},${y + h} L${p(t - 18)},${y + h} Q${p(t)},${y + h} ${p(t)},${y + h - 24} L${p(t)},${y + (front ? 70 : 34)} Q${p(t)},${y + 4} ${p(front ? 22 : 8)},${y} Z`;
  return (
    <g>
      <path d={d} fill={front ? "#F5C518" : "#D9D4C4"} stroke="#5F5E5A" strokeWidth={2} />
      {front ? (
        <>
          <path d={`M${p(14)},${y + 14} L${p(34)},${y + 14} Q${p(56)},${y + 24} ${p(58)},${y + 72} L${p(14)},${y + 72} Z`} fill="#2C2C2A" />
          <circle cx={p(50)} cy={y + h - 34} r={8} fill="#fff" stroke="#5F5E5A" />
        </>
      ) : (
        <circle cx={p(17)} cy={y + h - 34} r={7} fill="#E24B4A" />
      )}
    </g>
  );
}

function Train({ cars, off, dir }: { cars: number[]; off: number[]; dir: 0 | 1 }) {
  const W = 180, G = 4, y = 14, h = 222, startX = 68;
  const endX = startX + cars.length * (W + G) - G;
  return (
    <svg viewBox="0 0 1240 300" className="w-full h-auto max-h-full" preserveAspectRatio="xMidYMid meet">
      <rect x={0} y={y + h + 22} width={1240} height={5} fill="#B4B2A9" />
      {cars.map((n, k) => {
        const x = startX + k * (W + G);
        const lv = level(n);
        const o = Math.min(off[k] ?? 0, n);
        const sp = 48;
        const st = x + W / 2 - ((lv - 1) * sp) / 2;
        return (
          <g key={k}>
            <rect x={x} y={y} width={W} height={h} rx={12} fill={FILL[lv]} stroke={DARK[lv]} strokeWidth={3} className="transition-colors duration-700" />
            <rect x={x + 12} y={y + 10} width={W - 24} height={52} rx={9} fill="#FFFFFF" />
            <circle cx={x + 40} cy={y + 36} r={17} fill={OFF_RED} />
            <text x={x + 40} y={y + 44} textAnchor="middle" fontSize={24} fontWeight={700} fill="#FFFFFF">↓</text>
            <text
              x={x + 108}
              y={y + 47}
              textAnchor="middle"
              fontSize={32}
              fontWeight={800}
              fill={OFF_RED}
              style={{ fontVariantNumeric: "tabular-nums" }}
            >
              {offRange(o)}
            </text>
            {[8, W - 14].map((dx) => (
              <rect key={dx} x={x + dx} y={y + 68} width={6} height={h - 84} rx={3} fill={DARK[lv]} opacity={0.55} />
            ))}
            {Array.from({ length: lv }).map((_, j) => <Person key={j} x={st + j * sp} y={y + 74} />)}
            <circle cx={x + 38} cy={y + h + 16} r={12} fill="#444441" />
            <circle cx={x + W - 38} cy={y + h + 16} r={12} fill="#444441" />
            <text x={x + W / 2} y={y + h + 56} textAnchor="middle" fontSize={20} fill="#888780">
              {k + 1}
            </text>
          </g>
        );
      })}
      <Nose a={startX - 2} y={y} h={h} s={-1} front={dir === 0} />
      <Nose a={endX + 2} y={y} h={h} s={1} front={dir === 1} />
    </svg>
  );
}

function MiniPerson() {
  return (
    <svg viewBox="0 0 20 48" style={{ width: "0.7em", height: "1.3em" }}>
      <circle cx={10} cy={7} r={8} fill="#fff" />
      <rect x={0} y={18} width={20} height={30} rx={9} fill="#fff" />
    </svg>
  );
}

function Legend() {
  const items = [
    { n: 1, label: "Kam", range: "10 gacha" },
    { n: 2, label: "O'rtacha", range: "10–40" },
    { n: 3, label: "Gavjum", range: "40+" },
  ];
  return (
    <div className="flex justify-center items-center flex-wrap" style={{ gap: "1em" }}>
      {items.map((it) => (
        <span
          key={it.n}
          className="flex items-center"
          style={{ gap: "0.45em", padding: "0.35em 0.9em", borderRadius: "0.55em", background: FILL[it.n], color: "#fff", fontSize: "1.2em", fontWeight: 600 }}
        >
          <span className="flex items-center" style={{ gap: "0.2em" }}>
            {Array.from({ length: it.n }).map((_, j) => <MiniPerson key={j} />)}
          </span>
          {it.label}
          <span style={{ fontSize: "0.8em", fontWeight: 400, opacity: 0.92 }}>{it.range}</span>
        </span>
      ))}
      <span
        className="flex items-center"
        style={{ gap: "0.45em", padding: "0.35em 0.9em", borderRadius: "0.55em", background: "#fff", color: OFF_RED, border: `2px solid ${OFF_RED}`, fontSize: "1.2em", fontWeight: 600 }}
      >
        <span style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: "1.2em", height: "1.2em", borderRadius: "50%", background: OFF_RED, color: "#fff", fontSize: "0.85em" }}>↓</span>
        5–10
        <span style={{ fontSize: "0.8em", fontWeight: 400, opacity: 0.92 }}>shu bekatda tushadi (taxmin)</span>
      </span>
    </div>
  );
}

function mins(sec: number) {
  return Math.max(1, Math.ceil(sec / 60));
}

export function StationBoard({
  station,
  data,
  dir,
  onDir,
  now,
  full = false,
  corner,
}: {
  station: StationCfg;
  data: DirState;
  dir: 0 | 1;
  onDir: (d: 0 | 1) => void;
  now: Date;
  full?: boolean;
  corner?: ReactNode;
}) {
  const time = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  const nextSec = data.atStation ? data.headway : data.etaSeconds + data.headway;
  const pill = data.atStation
    ? { text: "Poyezd stansiyada", bg: "#EAF3DE", fg: "#27500A" }
    : { text: `Poyezd yo'lda, ~${mins(data.etaSeconds)} daqiqada keladi`, bg: "#FAEEDA", fg: "#633806" };

  return (
    <div
      className="flex flex-col overflow-hidden h-full"
      style={{
        background: "#FFFDF5",
        color: "#2C2C2A",
        fontSize: full ? "clamp(14px, 1.3vw, 30px)" : "15px",
        borderRadius: full ? 0 : 14,
        border: full ? "none" : "1px solid #E5DFC8",
      }}
    >
      <div className="flex items-center" style={{ background: "#F5C518", padding: "0.7em 1.3em", gap: "1em" }}>
        <span style={{ width: "0.8em", height: "0.8em", borderRadius: "50%", background: station.lineColor }} />
        <div>
          <div style={{ fontSize: "1.8em", fontWeight: 700, color: "#412402", lineHeight: 1.1 }}>{station.name}</div>
          <div style={{ fontSize: "0.85em", color: "#633806" }}>{station.lineName}</div>
        </div>
        <div className="ml-auto flex items-center" style={{ gap: "1em" }}>
          <span className="tabular-nums" style={{ fontSize: "1.8em", fontWeight: 700, color: "#412402" }}>{time}</span>
          {corner}
        </div>
      </div>

      <div className="flex items-center flex-wrap" style={{ padding: "0.8em 1.3em 0", gap: "0.8em" }}>
        <div className="flex" style={{ background: "#EDE7D0", borderRadius: "0.65em", padding: "0.2em", gap: "0.2em" }}>
          {([0, 1] as const).map((d) => (
            <button
              key={d}
              onClick={() => onDir(d)}
              className="transition-colors"
              style={{
                padding: "0.5em 1.1em",
                borderRadius: "0.5em",
                fontSize: "1em",
                cursor: "pointer",
                background: dir === d ? "#2C2C2A" : "transparent",
                color: dir === d ? "#FFFFFF" : "#444441",
                fontWeight: dir === d ? 600 : 400,
              }}
            >
              {d === 0 ? `← ${station.dirs[0]} tomon` : `${station.dirs[1]} tomon →`}
            </button>
          ))}
        </div>
        <div className="ml-auto flex items-center" style={{ gap: "0.8em" }}>
          <span style={{ padding: "0.3em 0.9em", borderRadius: "2em", fontWeight: 600, background: pill.bg, color: pill.fg }}>
            {pill.text}
          </span>
          <span style={{ color: "#5F5E5A" }}>
            Keyingisi{" "}
            <b className="tabular-nums" style={{ fontSize: "1.2em", color: "#2C2C2A" }}>~{mins(nextSec)} daq</b>
          </span>
        </div>
      </div>

      <div className={`${full ? "flex-1 min-h-0" : ""} flex items-center`} style={{ padding: "1em 0.8em" }}>
        <Train cars={data.cars} off={data.off} dir={dir} />
      </div>

      <div style={{ borderTop: "1px solid #EDE7D3", background: "#FFFFFF", padding: "0.7em 1.3em 0.8em" }}>
        <Legend />
      </div>
    </div>
  );
}
