import { useEffect, useState } from "react";

const CAPACITY = 180;

interface StationCfg {
  id: string;
  name: string;
  lineNum: number;
  lineColor: string;
  dirs: [string, string];
}

const STATIONS: StationCfg[] = [
  { id: "chorsu", name: "Chorsu", lineNum: 2, lineColor: "#3b82f6", dirs: ["Beruniy", "Do'stlik"] },
  { id: "tinchlik", name: "Tinchlik", lineNum: 2, lineColor: "#3b82f6", dirs: ["Beruniy", "Do'stlik"] },
  { id: "paxtakor", name: "Paxtakor", lineNum: 1, lineColor: "#ef4444", dirs: ["Buyuk Ipak Yo'li", "Chinor"] },
  { id: "mustaqillik", name: "Mustaqillik maydoni", lineNum: 2, lineColor: "#3b82f6", dirs: ["Beruniy", "Do'stlik"] },
];

function rand(a: number, b: number) {
  return Math.floor(Math.random() * (b - a + 1)) + a;
}

function occColor(pct: number) {
  if (pct < 60) return "#34d399";
  if (pct < 80) return "#fbbf24";
  return "#f87171";
}

interface DirData {
  trainId: string;
  eta: number;
  vagons: { occupancy: number; exits: number }[];
}

function genDir(seed: number): DirData {
  return {
    trainId: `P-${String(seed).padStart(3, "0")}`,
    eta: rand(1, 4),
    vagons: Array.from({ length: 5 }, () => {
      const occ = rand(85, 172);
      return { occupancy: occ, exits: rand(3, Math.round(occ * 0.18)) };
    }),
  };
}

function PersonIcon({ color, x, y, scale = 1 }: { color: string; x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x},${y}) scale(${scale})`}>
      <circle cx="0" cy="-8" r="3.5" fill={color} />
      <path d="M-4,0 Q-4,-4 0,-4 Q4,-4 4,0 L3,8 L-3,8 Z" fill={color} />
    </g>
  );
}

function TrainSVG({ vagons, dir }: { vagons: DirData["vagons"]; dir: 0 | 1 }) {
  const vW = 130;
  const noseW = 42;
  const trainH = 100;
  const totalW = noseW + vagons.length * vW + noseW;
  const y0 = 6;
  const bodyY = y0;
  const bodyH = trainH;

  return (
    <svg viewBox={`0 0 ${totalW} ${trainH + 58}`} className="w-full" preserveAspectRatio="xMidYMid meet">
      {/* Rear nose */}
      <path
        d={`M${noseW},${bodyY + 4} L16,${bodyY + 4} Q3,${bodyY + 4} 3,${bodyY + 20} L3,${bodyY + bodyH - 20} Q3,${bodyY + bodyH - 4} 16,${bodyY + bodyH - 4} L${noseW},${bodyY + bodyH - 4}`}
        fill="#1a2744" stroke="rgba(255,255,255,0.15)" strokeWidth="2"
      />
      {/* Rear headlight */}
      <circle cx="12" cy={bodyY + 24} r="5.5" fill="#ef4444" opacity="0.6" />
      <circle cx="12" cy={bodyY + bodyH - 24} r="5.5" fill="#ef4444" opacity="0.6" />
      {/* Rear label */}
      <text x={noseW / 2} y={bodyY + bodyH + 18} textAnchor="middle" fill="rgba(255,255,255,0.35)" fontSize="12" fontWeight="600" fontFamily="system-ui">
        {dir === 0 ? "Orqa" : "Old"}
      </text>

      {/* Vagon bodies */}
      {vagons.map((v, vi) => {
        const pct = Math.round((v.occupancy / CAPACITY) * 100);
        const color = occColor(pct);
        const vx = noseW + vi * vW;
        const personCount = Math.min(Math.round(pct / 20), 5);

        return (
          <g key={vi}>
            {/* Vagon body */}
            <rect x={vx} y={bodyY + 4} width={vW} height={bodyH - 8} rx="4"
              fill={`${color}18`} stroke={color} strokeWidth="2" />
            {/* Connector between vagons */}
            {vi > 0 && (
              <rect x={vx - 2} y={bodyY + 28} width="4" height={bodyH - 60} rx="2" fill="rgba(255,255,255,0.12)" />
            )}
            {/* Windows */}
            <rect x={vx + 10} y={bodyY + 12} width={vW - 20} height="20" rx="4"
              fill={`${color}12`} stroke={`${color}40`} strokeWidth="1" />
            {/* Door indicators */}
            <rect x={vx + vW / 2 - 10} y={bodyY + bodyH - 16} width="20" height="8" rx="2"
              fill={`${color}25`} stroke={`${color}50`} strokeWidth="0.8" />

            {/* Person icons inside vagon */}
            {Array.from({ length: personCount }).map((_, pi) => {
              const spacing = vW / (personCount + 1);
              return (
                <PersonIcon
                  key={pi}
                  color={color}
                  x={vx + spacing * (pi + 1)}
                  y={bodyY + 62}
                  scale={1.3}
                />
              );
            })}

            {/* Wheels */}
            <circle cx={vx + 22} cy={bodyY + bodyH - 1} r="7" fill="#0c1626" stroke="rgba(255,255,255,0.12)" strokeWidth="1.5" />
            <circle cx={vx + vW - 22} cy={bodyY + bodyH - 1} r="7" fill="#0c1626" stroke="rgba(255,255,255,0.12)" strokeWidth="1.5" />

            {/* Pct + exit count below */}
            <text x={vx + vW / 2} y={bodyY + bodyH + 22} textAnchor="middle" fill={color}
              fontSize="18" fontWeight="800" fontFamily="system-ui">
              {pct}%
            </text>
            {v.exits > 0 && (
              <text x={vx + vW / 2} y={bodyY + bodyH + 36} textAnchor="middle" fill="rgba(255,255,255,0.35)"
                fontSize="11" fontFamily="system-ui">
                ~{v.exits} tushadi
              </text>
            )}
          </g>
        );
      })}

      {/* Front nose */}
      <path
        d={`M${noseW + vagons.length * vW},${bodyY + 4} L${totalW - 16},${bodyY + 4} Q${totalW - 3},${bodyY + 4} ${totalW - 3},${bodyY + 20} L${totalW - 3},${bodyY + bodyH - 20} Q${totalW - 3},${bodyY + bodyH - 4} ${totalW - 16},${bodyY + bodyH - 4} L${noseW + vagons.length * vW},${bodyY + bodyH - 4}`}
        fill="#1a2744" stroke="rgba(255,255,255,0.15)" strokeWidth="2"
      />
      {/* Front headlight */}
      <circle cx={totalW - 12} cy={bodyY + 24} r="5.5" fill="#fbbf24" opacity="0.7" />
      <circle cx={totalW - 12} cy={bodyY + bodyH - 24} r="5.5" fill="#fbbf24" opacity="0.7" />
      {/* Windshield */}
      <rect x={totalW - 24} y={bodyY + 14} width="14" height="20" rx="4"
        fill="rgba(100,200,255,0.1)" stroke="rgba(100,200,255,0.2)" strokeWidth="0.8" />
      {/* Front label */}
      <text x={noseW + vagons.length * vW + noseW / 2} y={bodyY + bodyH + 18} textAnchor="middle" fill="rgba(255,255,255,0.35)" fontSize="12" fontWeight="600" fontFamily="system-ui">
        {dir === 0 ? "Old" : "Orqa"}
      </text>

      {/* Rail line */}
      <line x1="0" y1={bodyY + bodyH + 5} x2={totalW} y2={bodyY + bodyH + 5}
        stroke="rgba(255,255,255,0.08)" strokeWidth="3" />
    </svg>
  );
}

export default function Monitoring() {
  const [si, setSi] = useState(0);
  const [dirs, setDirs] = useState<[DirData, DirData]>(() => [genDir(1), genDir(2)]);
  const [now, setNow] = useState(new Date());
  const st = STATIONS[si];

  useEffect(() => {
    const iv = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(iv);
  }, []);

  useEffect(() => {
    setDirs([genDir(si * 2 + 1), genDir(si * 2 + 2)]);
    const iv = setInterval(() => setDirs([genDir(si * 2 + 1), genDir(si * 2 + 2)]), 10000);
    return () => clearInterval(iv);
  }, [si]);

  const timeStr = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;

  return (
    <div className="h-full flex flex-col overflow-hidden" style={{ background: "#070e1a" }}>
      {/* Station selector */}
      <div className="flex items-center gap-1.5 px-5 py-2.5 border-b border-cyan-900/30">
        {STATIONS.map((s, i) => (
          <button
            key={s.id}
            onClick={() => setSi(i)}
            className={`px-4 py-1.5 rounded-lg text-sm font-semibold transition-all ${
              i === si
                ? "text-cyan-300 bg-cyan-500/10 border border-cyan-500/30"
                : "text-white/25 hover:text-white/40 border border-transparent"
            }`}
          >
            {s.name}
          </button>
        ))}
        <span className="ml-auto text-white/15 text-xs tabular-nums">{timeStr}</span>
      </div>

      {/* Two direction panels */}
      <div className="flex-1 flex flex-col gap-2 p-3 overflow-auto min-h-0">
        {dirs.map((dir, di) => {
          const totalOcc = dir.vagons.reduce((s, v) => s + v.occupancy, 0);
          const totalExits = dir.vagons.reduce((s, v) => s + v.exits, 0);

          return (
            <div
              key={di}
              className="flex-1 min-h-[220px] rounded-2xl overflow-hidden flex flex-col"
              style={{
                border: "1px solid rgba(6,182,212,0.12)",
                background: "linear-gradient(180deg, #0c1a2e 0%, #08101e 100%)",
              }}
            >
              {/* Header */}
              <div className="flex items-center gap-3 px-5 py-2 shrink-0" style={{ borderBottom: "1px solid rgba(6,182,212,0.08)" }}>
                <span
                  className="px-2.5 py-0.5 rounded-full text-[11px] font-bold"
                  style={{ background: `${st.lineColor}20`, color: st.lineColor }}
                >
                  {st.lineNum}-yo'nalish
                </span>
                <span className="text-white font-bold">{st.name}</span>
                <span className="text-white/15">|</span>
                <span className="text-cyan-400 font-semibold text-sm">
                  {di === 0 ? "→" : "←"} {st.dirs[di]}
                </span>
                <div className="ml-auto flex items-center gap-4 text-xs text-white/30">
                  <span>Poyezd <span className="text-white/60 font-bold">{dir.trainId}</span></span>
                  <span>Kelish <span className="text-white font-black text-base">~{dir.eta}</span> daq</span>
                </div>
              </div>

              {/* Train SVG + summary */}
              <div className="flex-1 flex items-center px-4 py-2 gap-4">
                <div className="flex-1 flex items-center justify-center">
                  <TrainSVG vagons={dir.vagons} dir={di as 0 | 1} />
                </div>

                {/* Summary column */}
                <div className="w-px h-3/4 bg-white/[.04]" />
                <div className="w-[110px] shrink-0 flex flex-col gap-2.5 text-right">
                  <div>
                    <div className="text-white/25 text-[10px]">Jami</div>
                    <div className="text-white text-2xl font-black tabular-nums">{totalOcc}</div>
                  </div>
                  <div>
                    <div className="text-white/25 text-[10px]">Bo'sh joy</div>
                    <div className="text-emerald-400 text-lg font-bold tabular-nums">{CAPACITY * 5 - totalOcc}</div>
                  </div>
                  <div>
                    <div className="text-white/25 text-[10px]">Tushish</div>
                    <div className="text-cyan-400 text-lg font-bold tabular-nums">~{totalExits}</div>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
