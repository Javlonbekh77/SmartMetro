import { useState, useEffect } from "react";

interface Station {
  name: string;
  x: number;
  y: number;
  labelDir?: "l" | "r" | "t" | "b" | "tl" | "tr" | "bl" | "br";
}

interface Line {
  id: string;
  name: string;
  color: string;
  stations: Station[];
}

// Schematic metro map — clean horizontal/vertical/diagonal lines
const LINES: Line[] = [
  {
    id: "chilonzor",
    name: "Chilonzor",
    color: "#ef4444",
    stations: [
      { name: "Buyuk Ipak Yo'li", x: 160, y: 70, labelDir: "l" },
      { name: "Pushkin", x: 200, y: 110, labelDir: "l" },
      { name: "Hamid Olimjon", x: 240, y: 150, labelDir: "l" },
      { name: "Oybek", x: 280, y: 190, labelDir: "l" },
      { name: "Kosmonavtlar", x: 320, y: 230, labelDir: "l" },
      { name: "O'zbekiston", x: 360, y: 270, labelDir: "bl" },
      { name: "Paxtakor", x: 400, y: 310, labelDir: "l" },
      { name: "Xalqlar Do'stligi", x: 400, y: 360, labelDir: "l" },
      { name: "Milliy Bog'", x: 400, y: 400, labelDir: "l" },
      { name: "Novza", x: 400, y: 440, labelDir: "l" },
      { name: "Mirzo Ulug'bek", x: 400, y: 480, labelDir: "l" },
      { name: "Chilonzor", x: 400, y: 520, labelDir: "l" },
      { name: "Olmazor", x: 400, y: 560, labelDir: "l" },
      { name: "Choshtepa", x: 400, y: 600, labelDir: "l" },
    ],
  },
  {
    id: "uzbekiston",
    name: "O'zbekiston",
    color: "#3b82f6",
    stations: [
      { name: "Beruniy", x: 80, y: 310, labelDir: "b" },
      { name: "Tinchlik", x: 140, y: 310, labelDir: "b" },
      { name: "Chorsu", x: 200, y: 310, labelDir: "b" },
      { name: "G'afur G'ulom", x: 270, y: 310, labelDir: "b" },
      { name: "Alisher Navoiy", x: 340, y: 310, labelDir: "b" },
      { name: "Paxtakor", x: 400, y: 310, labelDir: "r" },
      { name: "Mustaqillik", x: 470, y: 310, labelDir: "b" },
      { name: "Amir Temur", x: 540, y: 310, labelDir: "b" },
      { name: "Yunus Rajabiy", x: 610, y: 310, labelDir: "b" },
      { name: "Oybek", x: 650, y: 270, labelDir: "r" },
      { name: "Kosmonavtlar", x: 690, y: 230, labelDir: "r" },
      { name: "Toshkent", x: 730, y: 190, labelDir: "r" },
      { name: "Mashinasozlar", x: 770, y: 150, labelDir: "r" },
      { name: "Do'stlik", x: 810, y: 110, labelDir: "r" },
    ],
  },
  {
    id: "yunusobod",
    name: "Yunusobod",
    color: "#22c55e",
    stations: [
      { name: "Turkiston", x: 540, y: 70, labelDir: "r" },
      { name: "Yunusobod", x: 540, y: 110, labelDir: "r" },
      { name: "Shahriston", x: 540, y: 150, labelDir: "r" },
      { name: "Bodomzor", x: 540, y: 190, labelDir: "r" },
      { name: "Minor", x: 540, y: 230, labelDir: "r" },
      { name: "Abdulla Qodiriy", x: 540, y: 270, labelDir: "r" },
      { name: "Amir Temur", x: 540, y: 310, labelDir: "t" },
    ],
  },
  {
    id: "sirgali",
    name: "Sirg'ali",
    color: "#eab308",
    stations: [
      { name: "Choshtepa", x: 400, y: 600, labelDir: "r" },
      { name: "O'zgarish", x: 340, y: 600, labelDir: "b" },
      { name: "Sergeli", x: 280, y: 600, labelDir: "b" },
      { name: "Yangihayot", x: 220, y: 600, labelDir: "b" },
      { name: "Chinor", x: 160, y: 600, labelDir: "b" },
    ],
  },
];

const TRANSFERS = [
  { name: "Paxtakor", x: 400, y: 310, lines: ["chilonzor", "uzbekiston"] },
  { name: "Amir Temur", x: 540, y: 310, lines: ["uzbekiston", "yunusobod"] },
  { name: "Choshtepa", x: 400, y: 600, lines: ["chilonzor", "sirgali"] },
];

interface Train {
  id: string;
  line: string;
  fromIdx: number;
  toIdx: number;
  progress: number;
  passengers: number;
  dir: 1 | -1;
}

export default function MetroMap() {
  const [trains, setTrains] = useState<Train[]>([
    { id: "P-01", line: "chilonzor", fromIdx: 2, toIdx: 3, progress: 0.3, passengers: 142, dir: 1 },
    { id: "P-02", line: "chilonzor", fromIdx: 10, toIdx: 9, progress: 0.4, passengers: 105, dir: -1 },
    { id: "P-03", line: "chilonzor", fromIdx: 9, toIdx: 10, progress: 0.6, passengers: 87, dir: 1 },
    { id: "P-04", line: "uzbekiston", fromIdx: 1, toIdx: 2, progress: 0.5, passengers: 165, dir: 1 },
    { id: "P-05", line: "uzbekiston", fromIdx: 8, toIdx: 7, progress: 0.3, passengers: 130, dir: -1 },
    { id: "P-06", line: "uzbekiston", fromIdx: 7, toIdx: 8, progress: 0.4, passengers: 94, dir: 1 },
    { id: "P-07", line: "yunusobod", fromIdx: 1, toIdx: 2, progress: 0.7, passengers: 73, dir: 1 },
    { id: "P-08", line: "yunusobod", fromIdx: 5, toIdx: 4, progress: 0.5, passengers: 98, dir: -1 },
    { id: "P-09", line: "yunusobod", fromIdx: 5, toIdx: 6, progress: 0.3, passengers: 118, dir: 1 },
    { id: "P-10", line: "sirgali", fromIdx: 1, toIdx: 2, progress: 0.5, passengers: 56, dir: 1 },
    { id: "P-11", line: "sirgali", fromIdx: 3, toIdx: 2, progress: 0.6, passengers: 44, dir: -1 },
  ]);

  const [selected, setSelected] = useState<string | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  const [hoveredTrain, setHoveredTrain] = useState<string | null>(null);

  const [stationPeople] = useState<Record<string, number>>(() => {
    const map: Record<string, number> = {};
    LINES.forEach((l) =>
      l.stations.forEach((s) => {
        if (!map[s.name]) map[s.name] = Math.floor(40 + Math.random() * 260);
      })
    );
    return map;
  });

  useEffect(() => {
    const iv = setInterval(() => {
      setTrains((prev) =>
        prev.map((t) => {
          const line = LINES.find((l) => l.id === t.line)!;
          let p = t.progress + 0.003 + Math.random() * 0.002;
          let from = t.fromIdx;
          let to = t.toIdx;
          const d = t.dir;
          if (p >= 1) {
            p = 0;
            from = to;
            if (d === 1) {
              to = to + 1 >= line.stations.length ? 0 : to + 1;
            } else {
              to = to - 1 < 0 ? line.stations.length - 1 : to - 1;
            }
          }
          return { ...t, progress: p, fromIdx: from, toIdx: to };
        })
      );
    }, 80);
    return () => clearInterval(iv);
  }, []);

  function labelOffset(dir: string) {
    switch (dir) {
      case "l": return { dx: -8, dy: 4, anchor: "end" as const };
      case "r": return { dx: 8, dy: 4, anchor: "start" as const };
      case "t": return { dx: 0, dy: -8, anchor: "middle" as const };
      case "b": return { dx: 0, dy: 14, anchor: "middle" as const };
      case "tl": return { dx: -8, dy: -4, anchor: "end" as const };
      case "tr": return { dx: 8, dy: -4, anchor: "start" as const };
      case "bl": return { dx: -8, dy: 14, anchor: "end" as const };
      case "br": return { dx: 8, dy: 14, anchor: "start" as const };
      default: return { dx: 8, dy: 4, anchor: "start" as const };
    }
  }

  const isTransfer = (name: string) => TRANSFERS.some((t) => t.name === name);
  const totalPassengers = trains.reduce((s, t) => s + t.passengers, 0);

  return (
    <div className="h-full flex flex-col overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-3 border-b border-white/[.04] shrink-0">
        <div className="flex items-center gap-3">
          <h1 className="text-[15px] font-semibold text-white/90 tracking-tight">Metro Xaritasi</h1>
          <div className="flex items-center gap-1.5 bg-emerald-500/8 px-2 py-0.5 rounded-full">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-emerald-400 text-[10px] font-semibold">LIVE</span>
          </div>
        </div>
        <div className="flex items-center gap-4">
          {LINES.map((l) => (
            <div key={l.id} className="flex items-center gap-1.5">
              <span className="w-5 h-[3px] rounded-full" style={{ background: l.color }} />
              <span className="text-[10px] text-white/35">{l.name}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="flex-1 flex min-h-0">
        {/* Map */}
        <div className="flex-1 relative overflow-hidden bg-[#050a14]">
          <svg viewBox="30 30 830 620" className="w-full h-full">
            <defs>
              <pattern id="dots" width="30" height="30" patternUnits="userSpaceOnUse">
                <circle cx="15" cy="15" r="0.4" fill="rgba(255,255,255,0.025)" />
              </pattern>
              {LINES.map((l) => (
                <filter key={l.id} id={`glow-${l.id}`}>
                  <feGaussianBlur stdDeviation="3" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              ))}
            </defs>
            <rect x="30" y="30" width="830" height="620" fill="url(#dots)" />

            {/* Line paths — glow layer */}
            {LINES.map((line) => (
              <g key={`glow-${line.id}`} opacity={0.15}>
                {line.stations.slice(0, -1).map((s, i) => {
                  const next = line.stations[i + 1];
                  return (
                    <line key={i} x1={s.x} y1={s.y} x2={next.x} y2={next.y}
                      stroke={line.color} strokeWidth={12} strokeLinecap="round" />
                  );
                })}
              </g>
            ))}

            {/* Line paths */}
            {LINES.map((line) => (
              <g key={line.id}>
                {line.stations.slice(0, -1).map((s, i) => {
                  const next = line.stations[i + 1];
                  return (
                    <line key={i} x1={s.x} y1={s.y} x2={next.x} y2={next.y}
                      stroke={line.color} strokeWidth={4} strokeLinecap="round" strokeOpacity={0.7} />
                  );
                })}
              </g>
            ))}

            {/* Transfer indicators */}
            {TRANSFERS.map((t) => {
              const colors = t.lines.map((lid) => LINES.find((l) => l.id === lid)!.color);
              return (
                <g key={`tr-${t.name}`}>
                  <circle cx={t.x} cy={t.y} r={10} fill="#050a14" stroke="rgba(255,255,255,0.2)" strokeWidth={1.5} />
                  <circle cx={t.x - 3} cy={t.y} r={3} fill={colors[0]} />
                  <circle cx={t.x + 3} cy={t.y} r={3} fill={colors[1]} />
                </g>
              );
            })}

            {/* Station dots + labels */}
            {LINES.map((line) =>
              line.stations.map((s, i) => {
                if (isTransfer(s.name)) return null;
                const lo = labelOffset(s.labelDir || "r");
                const isHov = hovered === s.name;
                const isSel = selected === s.name;
                return (
                  <g key={`${line.id}-${i}`}
                    onMouseEnter={() => setHovered(s.name)}
                    onMouseLeave={() => setHovered(null)}
                    onClick={() => setSelected(s.name === selected ? null : s.name)}
                    className="cursor-pointer"
                  >
                    {(isHov || isSel) && (
                      <circle cx={s.x} cy={s.y} r={10} fill={line.color} fillOpacity={0.1}
                        stroke={line.color} strokeWidth={1} strokeOpacity={0.3} />
                    )}
                    <circle cx={s.x} cy={s.y} r={4.5} fill={line.color}
                      stroke="#050a14" strokeWidth={1.5} />
                    <text
                      x={s.x + lo.dx} y={s.y + lo.dy}
                      textAnchor={lo.anchor}
                      fill={isHov || isSel ? "rgba(255,255,255,0.9)" : "rgba(255,255,255,0.35)"}
                      fontSize={isSel ? 9 : 7.5}
                      fontWeight={isSel ? "600" : "400"}
                      fontFamily="system-ui, sans-serif"
                    >
                      {s.name}
                    </text>
                  </g>
                );
              })
            )}

            {/* Transfer labels */}
            {TRANSFERS.map((t) => {
              const isHov = hovered === t.name;
              const isSel = selected === t.name;
              return (
                <g key={`tl-${t.name}`}
                  onMouseEnter={() => setHovered(t.name)}
                  onMouseLeave={() => setHovered(null)}
                  onClick={() => setSelected(t.name === selected ? null : t.name)}
                  className="cursor-pointer"
                >
                  <text
                    x={t.x} y={t.y - 15}
                    textAnchor="middle"
                    fill={isHov || isSel ? "rgba(255,255,255,0.9)" : "rgba(255,255,255,0.45)"}
                    fontSize={isSel ? 9 : 8}
                    fontWeight="600"
                    fontFamily="system-ui, sans-serif"
                  >
                    {t.name}
                  </text>
                </g>
              );
            })}

            {/* Trains */}
            {trains.map((t) => {
              const line = LINES.find((l) => l.id === t.line)!;
              const from = line.stations[t.fromIdx];
              const to = line.stations[t.toIdx];
              if (!from || !to) return null;
              const x = from.x + (to.x - from.x) * t.progress;
              const y = from.y + (to.y - from.y) * t.progress;
              const isHov = hoveredTrain === t.id;
              return (
                <g key={t.id} className="cursor-pointer"
                  onMouseEnter={() => setHoveredTrain(t.id)}
                  onMouseLeave={() => setHoveredTrain(null)}
                  onClick={() => setSelected(null)}>
                  <circle cx={x} cy={y} r={14} fill={line.color} fillOpacity={0.08} />
                  <circle cx={x} cy={y} r={7} fill={line.color} fillOpacity={0.25}
                    stroke={line.color} strokeWidth={1.5}>
                    <animate attributeName="r" values="6;8;6" dur="2s" repeatCount="indefinite" />
                  </circle>
                  <circle cx={x} cy={y} r={3} fill={line.color} />
                  <rect x={x - 14} y={y - 22} width={28} height={13} rx={3}
                    fill="rgba(0,0,0,0.75)" stroke={line.color} strokeWidth={0.5} />
                  <text x={x} y={y - 13} textAnchor="middle" fill="white" fontSize={7}
                    fontWeight="600" fontFamily="system-ui">{t.id}</text>
                  {isHov && (
                    <g>
                      <rect x={x - 40} y={y - 48} width={80} height={22} rx={5}
                        fill="rgba(0,0,0,0.9)" stroke={line.color} strokeWidth={1} />
                      <text x={x} y={y - 33} textAnchor="middle" fill="white" fontSize={9}
                        fontWeight="700" fontFamily="system-ui">
                        👥 {t.passengers} yo'lovchi
                      </text>
                    </g>
                  )}
                </g>
              );
            })}
            {/* Station info popup */}
            {selected && (() => {
              const st = LINES.flatMap((l) => l.stations).find((s) => s.name === selected);
              if (!st) return null;
              const people = stationPeople[selected] ?? 0;
              const stLines = LINES.filter((l) => l.stations.some((s) => s.name === selected));

              const arrivals: { trainId: string; lineName: string; lineColor: string; status: string }[] = [];
              for (const line of stLines) {
                const sIdx = line.stations.findIndex((s) => s.name === selected);
                if (sIdx < 0) continue;
                const lineTrains = trains.filter((t) => t.line === line.id);
                for (const t of lineTrains) {
                  if (t.toIdx === sIdx) {
                    const remaining = 1 - t.progress;
                    const mins = Math.max(1, Math.round(remaining * 3));
                    arrivals.push({ trainId: t.id, lineName: line.name, lineColor: line.color, status: `~${mins} daq` });
                  } else if (t.fromIdx === sIdx && t.progress < 0.15) {
                    arrivals.push({ trainId: t.id, lineName: line.name, lineColor: line.color, status: "Stansiyada" });
                  }
                }
              }
              if (arrivals.length === 0) {
                for (const line of stLines) {
                  const sIdx = line.stations.findIndex((s) => s.name === selected);
                  if (sIdx < 0) continue;
                  const lineTrains = trains.filter((t) => t.line === line.id);
                  let best: { trainId: string; dist: number } | null = null;
                  for (const t of lineTrains) {
                    const stationsAway = t.dir === 1
                      ? (sIdx >= t.toIdx ? sIdx - t.toIdx : line.stations.length - t.toIdx + sIdx)
                      : (sIdx <= t.toIdx ? t.toIdx - sIdx : t.toIdx + line.stations.length - sIdx);
                    const d = stationsAway + (1 - t.progress);
                    if (!best || d < best.dist) best = { trainId: t.id, dist: d };
                  }
                  if (best) {
                    const mins = Math.max(1, Math.round(best.dist * 2.5));
                    arrivals.push({ trainId: best.trainId, lineName: line.name, lineColor: line.color, status: `~${mins} daq` });
                  }
                }
              }

              const popH = 48 + arrivals.length * 14;

              return (
                <g>
                  <rect x={st.x - 75} y={st.y - popH - 12} width={150} height={popH} rx={8}
                    fill="rgba(5,10,20,0.95)" stroke="rgba(6,182,212,0.4)" strokeWidth={1.2} />
                  <text x={st.x} y={st.y - popH + 4} textAnchor="middle" fill="rgba(255,255,255,0.9)"
                    fontSize={9} fontWeight="700" fontFamily="system-ui">
                    {selected}
                  </text>
                  <text x={st.x} y={st.y - popH + 18} textAnchor="middle" fill="#34d399"
                    fontSize={11} fontWeight="800" fontFamily="system-ui">
                    ~{people} odam
                  </text>
                  <text x={st.x} y={st.y - popH + 29} textAnchor="middle" fill="rgba(255,255,255,0.25)"
                    fontSize={7} fontFamily="system-ui">
                    {stLines.map((l) => l.name).join(" · ")}
                  </text>
                  {/* Arrival info */}
                  {arrivals.map((a, ai) => (
                    <g key={ai}>
                      <circle cx={st.x - 58} cy={st.y - popH + 38 + ai * 14} r={3} fill={a.lineColor} />
                      <text x={st.x - 50} y={st.y - popH + 41 + ai * 14} fill="rgba(255,255,255,0.5)"
                        fontSize={7.5} fontFamily="system-ui">
                        {a.trainId}
                      </text>
                      <text x={st.x + 60} y={st.y - popH + 41 + ai * 14} textAnchor="end"
                        fill={a.status === "Stansiyada" ? "#34d399" : "#fbbf24"}
                        fontSize={8} fontWeight="700" fontFamily="system-ui">
                        {a.status}
                      </text>
                    </g>
                  ))}
                </g>
              );
            })()}
          </svg>
        </div>

        {/* Right panel */}
        <div className="w-56 shrink-0 border-l border-white/[.04] flex flex-col bg-[#060d18]/50">
          <div className="px-4 pt-4 pb-3 border-b border-white/[.04]">
            <span className="text-[9px] text-white/20 uppercase tracking-widest">Umumiy</span>
          </div>

          {/* Stats overview */}
          <div className="px-4 py-3 border-b border-white/[.04] space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-white/30">Faol poyezdlar</span>
              <span className="text-[13px] font-semibold text-white/80 tabular-nums">{trains.length}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-white/30">Jami yo'lovchilar</span>
              <span className="text-[13px] font-semibold text-emerald-400 tabular-nums">~{totalPassengers}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-white/30">Stansiyalar</span>
              <span className="text-[13px] font-semibold text-white/80 tabular-nums">
                {new Set(LINES.flatMap((l) => l.stations.map((s) => s.name))).size}
              </span>
            </div>
          </div>

          {/* Train list */}
          <div className="px-4 pt-3 pb-2 border-b border-white/[.04]">
            <span className="text-[9px] text-white/20 uppercase tracking-widest">Poyezdlar</span>
          </div>
          <div className="flex-1 overflow-y-auto px-3 py-2 space-y-1.5">
            {trains.map((t) => {
              const line = LINES.find((l) => l.id === t.line)!;
              const from = line.stations[t.fromIdx];
              const to = line.stations[t.toIdx];
              const load = t.passengers > 140 ? "high" : t.passengers > 80 ? "mid" : "low";
              const loadColor = load === "high" ? "#ef4444" : load === "mid" ? "#eab308" : "#10b981";
              return (
                <div key={t.id} className="rounded-lg bg-white/[.02] border border-white/[.04] p-2.5 hover:bg-white/[.03] transition">
                  <div className="flex items-center gap-2 mb-1.5">
                    <span className="w-2 h-2 rounded-full" style={{ background: line.color }} />
                    <span className="text-[11px] font-semibold text-white/70">{t.id}</span>
                    <span className="text-[9px] text-white/20 ml-auto">{line.name}</span>
                  </div>
                  <div className="text-[10px] text-white/25 mb-1.5">
                    {from?.name} → {to?.name}
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-1 rounded-full bg-white/[.04] overflow-hidden">
                      <div className="h-full rounded-full" style={{
                        width: `${Math.round((t.passengers / 180) * 100)}%`,
                        background: loadColor,
                      }} />
                    </div>
                    <span className="text-[9px] tabular-nums" style={{ color: loadColor }}>
                      {t.passengers}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Legend */}
          <div className="px-4 py-3 border-t border-white/[.04] space-y-2">
            <div className="flex items-center gap-2 text-[9px] text-white/25">
              <span className="w-3 h-3 rounded-full border-[1.5px] border-white/20 bg-transparent shrink-0" />
              <span>O'tkazma stansiya</span>
            </div>
            <div className="flex items-center gap-2 text-[9px] text-white/25">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-500 animate-pulse shrink-0" />
              <span>Poyezd harakatda</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
