import { useEffect, useState } from "react";

const CAPACITY = 180;

interface StationCfg {
  id: string;
  name: string;
  lineColor: string;
  dirs: [string, string];
}

const STATIONS: StationCfg[] = [
  { id: "chorsu", name: "Chorsu", lineColor: "#3b82f6", dirs: ["Beruniy", "Do'stlik"] },
  { id: "tinchlik", name: "Tinchlik", lineColor: "#3b82f6", dirs: ["Beruniy", "Do'stlik"] },
  { id: "paxtakor", name: "Paxtakor", lineColor: "#ef4444", dirs: ["Buyuk Ipak Yo'li", "Chinor"] },
  { id: "mustaqillik", name: "Mustaqillik maydoni", lineColor: "#3b82f6", dirs: ["Beruniy", "Do'stlik"] },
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
  etaSeconds: number;
  vagons: { occupancy: number; exitRange: [number, number] }[];
}

function genVagons(): DirData["vagons"] {
  return Array.from({ length: 5 }, () => {
      const occ = rand(85, 172);
      const ranges: [number, number][] = [[5, 10], [10, 15], [15, 20]];
      return { occupancy: occ, exitRange: ranges[rand(0, ranges.length - 1)] };
  });
}

function genDir(): DirData {
  return {
    etaSeconds: rand(90, 240),
    vagons: genVagons(),
  };
}

function formatCountdown(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(remainingSeconds).padStart(2, "0")}`;
}

function PersonIcon({ color, x, y, scale = 1 }: { color: string; x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x},${y}) scale(${scale})`}>
      <circle cx="0" cy="-8" r="3.5" fill={color} />
      <path d="M-4,0 Q-4,-4 0,-4 Q4,-4 4,0 L3,8 L-3,8 Z" fill={color} />
    </g>
  );
}

function TrainSVG({ vagons, direction }: { vagons: DirData["vagons"]; direction: 0 | 1 }) {
  const vW = 130;
  const noseW = 42;
  const trainH = 92;
  const totalW = noseW + vagons.length * vW + noseW;
  const bodyY = 10;
  const bodyH = trainH;
  const forecastStart = -115;
  const forecastEnd = noseW + vagons.length * vW;
  const rearLabel = direction === 0 ? "Orqa" : "Oldi";
  const frontLabel = direction === 0 ? "Oldi" : "Orqa";

  return (
    <svg viewBox={`${forecastStart} 0 ${totalW - forecastStart} ${trainH + 66}`} className="w-full" preserveAspectRatio="xMidYMid meet">
      <defs>
        <clipPath id="forecast-bar-clip">
          <rect x={forecastStart} y={bodyY + bodyH + 17} width={forecastEnd - forecastStart} height="34" rx="17" />
        </clipPath>
      </defs>
      {/* Rear nose */}
      <path
        d={`M${noseW},${bodyY + 4} L16,${bodyY + 4} Q3,${bodyY + 4} 3,${bodyY + 20} L3,${bodyY + bodyH - 20} Q3,${bodyY + bodyH - 4} 16,${bodyY + bodyH - 4} L${noseW},${bodyY + bodyH - 4}`}
        fill="#1a2744" stroke="rgba(255,255,255,0.15)" strokeWidth="2"
      />
      {/* Rear headlight */}
      <circle cx="12" cy={bodyY + 24} r="5.5" fill="#ef4444" opacity="0.6" />
      <circle cx="12" cy={bodyY + bodyH - 24} r="5.5" fill="#ef4444" opacity="0.6" />
      <text x={noseW / 2} y={bodyY + bodyH / 2 + 3} textAnchor="middle"
        fill="rgba(255,255,255,0.62)" fontSize="8" fontWeight="700" fontFamily="system-ui">
        {rearLabel}
      </text>
      {/* Vagon bodies */}
      {vagons.map((v, vi) => {
        const pct = Math.round((v.occupancy / CAPACITY) * 100);
        const color = occColor(pct);
        const vx = noseW + vi * vW;
        const personCount = Math.min(Math.round(pct / 20), 5);
        const [exitMin, exitMax] = v.exitRange;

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
            <text x={vx + vW / 2} y={bodyY + 27} textAnchor="middle" fill={color}
              fontSize="16" fontWeight="800" fontFamily="system-ui">
              {pct}%
            </text>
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

            {/* Forecast cell aligned directly below its carriage. */}
            <rect x={vx} y={bodyY + bodyH + 17} width={vW} height="34"
              fill="rgba(34,211,238,0.07)" stroke="rgba(34,211,238,0.36)" strokeWidth="1"
              clipPath="url(#forecast-bar-clip)" />
            <text x={vx + vW / 2 - 27} y={bodyY + bodyH + 41} textAnchor="middle"
              fill="#67e8f9" fontSize="23" fontWeight="900" fontFamily="system-ui">
              ↓
            </text>
            <text x={vx + vW / 2 + 20} y={bodyY + bodyH + 39} textAnchor="middle"
              fill="#67e8f9" fontSize="12.5" fontWeight="900" fontFamily="system-ui">
              {exitMin}–{exitMax} kishi
            </text>
          </g>
        );
      })}

      {/* One continuous forecast bar keeps every value aligned to its carriage. */}
      <rect x={forecastStart} y={bodyY + bodyH + 17} width={forecastEnd - forecastStart} height="34" rx="17"
        fill="none" stroke="rgba(34,211,238,0.72)" strokeWidth="1.2" />
      <line x1={noseW} y1={bodyY + bodyH + 22} x2={noseW} y2={bodyY + bodyH + 46}
        stroke="rgba(34,211,238,0.5)" strokeWidth="1" />
      <text x={(forecastStart + noseW) / 2} y={bodyY + bodyH + 32} textAnchor="middle"
        fill="#a5f3fc" fontSize="10.5" fontWeight="700" fontFamily="system-ui">
        Tushuvchilar
      </text>
      <text x={(forecastStart + noseW) / 2} y={bodyY + bodyH + 44} textAnchor="middle"
        fill="#a5f3fc" fontSize="10.5" fontWeight="700" fontFamily="system-ui">
        soni
      </text>

      {/* Front nose */}
      <path
        d={`M${noseW + vagons.length * vW},${bodyY + 4} L${totalW - 16},${bodyY + 4} Q${totalW - 3},${bodyY + 4} ${totalW - 3},${bodyY + 20} L${totalW - 3},${bodyY + bodyH - 20} Q${totalW - 3},${bodyY + bodyH - 4} ${totalW - 16},${bodyY + bodyH - 4} L${noseW + vagons.length * vW},${bodyY + bodyH - 4}`}
        fill="#1a2744" stroke="rgba(255,255,255,0.15)" strokeWidth="2"
      />
      {/* Front headlight */}
      <circle cx={totalW - 12} cy={bodyY + 24} r="5.5" fill="#fbbf24" opacity="0.7" />
      <circle cx={totalW - 12} cy={bodyY + bodyH - 24} r="5.5" fill="#fbbf24" opacity="0.7" />
      <text x={totalW - noseW / 2} y={bodyY + bodyH / 2 + 3} textAnchor="middle"
        fill="rgba(255,255,255,0.72)" fontSize="8" fontWeight="700" fontFamily="system-ui">
        {frontLabel}
      </text>
      {/* Windshield */}
      <rect x={totalW - 24} y={bodyY + 14} width="14" height="20" rx="4"
        fill="rgba(100,200,255,0.1)" stroke="rgba(100,200,255,0.2)" strokeWidth="0.8" />
      {/* Rail line */}
      <line x1="0" y1={bodyY + bodyH + 5} x2={totalW} y2={bodyY + bodyH + 5}
        stroke="rgba(255,255,255,0.08)" strokeWidth="3" />
    </svg>
  );
}

export default function Monitoring() {
  const [si, setSi] = useState(0);
  const [dirs, setDirs] = useState<[DirData, DirData]>(() => [genDir(), genDir()]);
  const [now, setNow] = useState(() => new Date());
  const st = STATIONS[si];

  useEffect(() => {
    const iv = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(iv);
  }, []);

  useEffect(() => {
    const countdown = setInterval(() => {
      setDirs((current) => current.map((dir) =>
        dir.etaSeconds <= 1 ? genDir() : { ...dir, etaSeconds: dir.etaSeconds - 1 }
      ) as [DirData, DirData]);
    }, 1000);
    const refreshData = setInterval(() => {
      setDirs((current) => current.map((dir) => ({ ...dir, vagons: genVagons() })) as [DirData, DirData]);
    }, 10000);
    return () => {
      clearInterval(countdown);
      clearInterval(refreshData);
    };
  }, []);

  const timeStr = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;

  return (
    <div className="h-full flex flex-col overflow-hidden" style={{ background: "#070e1a" }}>
      {/* Single task-focused header: select a station, then read the carriages. */}
      <div className="flex items-center gap-2 px-5 py-3 border-b border-cyan-900/30">
        <h1 className="mr-3 text-base font-bold text-white/90">Vagonlar holati</h1>
        <span className="text-xs text-white/35">Stansiya</span>
        {STATIONS.map((s, i) => (
          <button
            key={s.id}
            onClick={() => {
              setSi(i);
              setDirs([genDir(), genDir()]);
            }}
            className={`px-4 py-1.5 rounded-lg text-sm font-semibold transition-all ${
              i === si
                ? "text-cyan-300 bg-cyan-500/10 border border-cyan-500/30"
                : "text-white/25 hover:text-white/40 border border-transparent"
            }`}
          >
            {s.name}
          </button>
        ))}
        <div className="ml-auto flex items-center gap-4 text-xs">
          <div className="flex items-center gap-2 text-white/45">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            <span>Bo‘shroq</span>
            <span className="h-2 w-2 rounded-full bg-amber-400" />
            <span>O‘rtacha</span>
            <span className="h-2 w-2 rounded-full bg-red-400" />
            <span>Gavjum</span>
          </div>
          <span className="text-white/20 tabular-nums">{timeStr}</span>
        </div>
      </div>

      {/* Two direction panels */}
      <div className="flex-1 flex flex-col gap-2 p-3 overflow-auto min-h-0">
        {dirs.map((dir, di) => {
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
              <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 px-5 py-2 shrink-0" style={{ borderBottom: "1px solid rgba(6,182,212,0.08)" }}>
                <div className="flex items-center gap-3">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: st.lineColor }} />
                  <span className="text-white/85 font-bold">{st.dirs[di]} tomonga</span>
                </div>
                <div className="flex items-center gap-3 rounded-xl border border-cyan-400/30 bg-cyan-400/10 px-5 py-1 text-cyan-300 shadow-[0_0_18px_rgba(34,211,238,0.08)]">
                  <span className="text-xs text-cyan-100/55">Keyingi poyezd</span>
                  <span className="font-mono text-xl font-black tabular-nums">{formatCountdown(dir.etaSeconds)}</span>
                </div>
                <div />
              </div>

              {/* The carriage row is the only visual focus in each direction. */}
              <div className="flex-1 flex items-center px-6 py-2">
                <div className="flex-1 flex items-center justify-center">
                  <TrainSVG vagons={dir.vagons} direction={di as 0 | 1} />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
