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

// Toshkent metro topology based on the official-style passenger map.
const LINES: Line[] = [
  {
    id: "chilonzor",
    name: "Chilonzor yo‘li",
    color: "#dc2626",
    stations: [
      { name: "Buyuk Ipak Yo‘li", x: 825, y: 95, labelDir: "r" },
      { name: "Pushkin", x: 825, y: 140, labelDir: "r" },
      { name: "Hamid Olimjon", x: 825, y: 185, labelDir: "r" },
      { name: "Amir Temur xiyoboni", x: 670, y: 250, labelDir: "br" },
      { name: "Mustaqillik maydoni", x: 555, y: 250, labelDir: "t" },
      { name: "Paxtakor", x: 420, y: 250, labelDir: "br" },
      { name: "Xalqlar do‘stligi", x: 300, y: 340, labelDir: "l" },
      { name: "Milliy bog‘", x: 240, y: 385, labelDir: "l" },
      { name: "Novza", x: 240, y: 420, labelDir: "r" },
      { name: "Mirzo Ulug‘bek", x: 240, y: 455, labelDir: "r" },
      { name: "Chilonzor", x: 240, y: 490, labelDir: "r" },
      { name: "Olmazor", x: 240, y: 525, labelDir: "r" },
      { name: "Choshtepa", x: 240, y: 560, labelDir: "r" },
      { name: "O‘zgarish", x: 240, y: 595, labelDir: "r" },
      { name: "Sergeli", x: 240, y: 630, labelDir: "r" },
      { name: "Yangihayot", x: 240, y: 665, labelDir: "r" },
      { name: "Chinor", x: 240, y: 700, labelDir: "tl" },
    ],
  },
  {
    id: "uzbekiston",
    name: "O‘zbekiston yo‘li",
    color: "#2563eb",
    stations: [
      { name: "Beruniy", x: 300, y: 65, labelDir: "r" },
      { name: "Tinchlik", x: 300, y: 115, labelDir: "r" },
      { name: "Chorsu", x: 300, y: 165, labelDir: "r" },
      { name: "G‘afur G‘ulom", x: 350, y: 215, labelDir: "tr" },
      { name: "Alisher Navoiy", x: 405, y: 250, labelDir: "tl" },
      { name: "O‘zbekiston", x: 420, y: 320, labelDir: "r" },
      { name: "Kosmonavtlar", x: 420, y: 390, labelDir: "b" },
      { name: "Oybek", x: 630, y: 390, labelDir: "bl" },
      { name: "Toshkent", x: 770, y: 420, labelDir: "r" },
      { name: "Mashinasozlar", x: 770, y: 465, labelDir: "r" },
      { name: "Do‘stlik", x: 770, y: 510, labelDir: "l" },
    ],
  },
  {
    id: "yunusobod",
    name: "Yunusobod yo‘li",
    color: "#16a34a",
    stations: [
      { name: "Turkiston", x: 650, y: 50, labelDir: "l" },
      { name: "Yunusobod", x: 650, y: 85, labelDir: "l" },
      { name: "Shahriston", x: 650, y: 120, labelDir: "l" },
      { name: "Bodomzor", x: 650, y: 155, labelDir: "l" },
      { name: "Minor", x: 650, y: 190, labelDir: "l" },
      { name: "Abdulla Qodiriy", x: 650, y: 225, labelDir: "l" },
      { name: "Yunus Rajabiy", x: 650, y: 250, labelDir: "tr" },
      { name: "Ming O‘rik", x: 650, y: 390, labelDir: "tr" },
    ],
  },
  {
    id: "mustaqillik",
    name: "30 yillik yo‘li",
    color: "#D9A400",
    stations: [
      { name: "Texnopark", x: 790, y: 525, labelDir: "r" },
      { name: "Yashnobod", x: 790, y: 555, labelDir: "r" },
      { name: "Tuzel", x: 790, y: 585, labelDir: "r" },
      { name: "Olmos", x: 790, y: 615, labelDir: "r" },
      { name: "Rohat", x: 790, y: 645, labelDir: "r" },
      { name: "Yangiobod", x: 780, y: 675, labelDir: "r" },
      { name: "Qo‘yliq", x: 730, y: 700, labelDir: "b" },
      { name: "Matonat", x: 660, y: 700, labelDir: "b" },
      { name: "Qiyot", x: 590, y: 700, labelDir: "b" },
      { name: "Tolariq", x: 520, y: 700, labelDir: "b" },
      { name: "Xonobod", x: 450, y: 700, labelDir: "b" },
      { name: "Quruvchilar", x: 380, y: 700, labelDir: "b" },
      { name: "Turon", x: 310, y: 700, labelDir: "b" },
      { name: "Qipchoq", x: 260, y: 700, labelDir: "tr" },
    ],
  },
];

const TRANSFERS = [
  { names: ["Paxtakor", "Alisher Navoiy"], points: [[420, 250], [405, 250]] },
  { names: ["Amir Temur xiyoboni", "Yunus Rajabiy"], points: [[670, 250], [650, 250]] },
  { names: ["Oybek", "Ming O‘rik"], points: [[630, 390], [650, 390]] },
  { names: ["Do‘stlik", "Texnopark"], points: [[770, 510], [790, 525]] },
  { names: ["Chinor", "Qipchoq"], points: [[240, 700], [260, 700]] },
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
    { id: "P-01", line: "chilonzor", fromIdx: 1, toIdx: 2, progress: 0.25, passengers: 142, dir: 1 },
    { id: "P-02", line: "chilonzor", fromIdx: 5, toIdx: 6, progress: 0.65, passengers: 105, dir: 1 },
    { id: "P-03", line: "chilonzor", fromIdx: 10, toIdx: 9, progress: 0.4, passengers: 87, dir: -1 },
    { id: "P-04", line: "chilonzor", fromIdx: 15, toIdx: 14, progress: 0.72, passengers: 126, dir: -1 },
    { id: "P-05", line: "uzbekiston", fromIdx: 0, toIdx: 1, progress: 0.35, passengers: 165, dir: 1 },
    { id: "P-06", line: "uzbekiston", fromIdx: 3, toIdx: 4, progress: 0.55, passengers: 118, dir: 1 },
    { id: "P-07", line: "uzbekiston", fromIdx: 7, toIdx: 6, progress: 0.3, passengers: 130, dir: -1 },
    { id: "P-08", line: "uzbekiston", fromIdx: 10, toIdx: 9, progress: 0.62, passengers: 94, dir: -1 },
    { id: "P-09", line: "yunusobod", fromIdx: 0, toIdx: 1, progress: 0.28, passengers: 73, dir: 1 },
    { id: "P-10", line: "yunusobod", fromIdx: 3, toIdx: 4, progress: 0.7, passengers: 118, dir: 1 },
    { id: "P-11", line: "yunusobod", fromIdx: 7, toIdx: 6, progress: 0.48, passengers: 98, dir: -1 },
    { id: "P-12", line: "yunusobod", fromIdx: 5, toIdx: 4, progress: 0.2, passengers: 84, dir: -1 },
    { id: "P-13", line: "mustaqillik", fromIdx: 0, toIdx: 1, progress: 0.32, passengers: 56, dir: 1 },
    { id: "P-14", line: "mustaqillik", fromIdx: 4, toIdx: 5, progress: 0.68, passengers: 74, dir: 1 },
    { id: "P-15", line: "mustaqillik", fromIdx: 9, toIdx: 8, progress: 0.45, passengers: 61, dir: -1 },
    { id: "P-16", line: "mustaqillik", fromIdx: 13, toIdx: 12, progress: 0.58, passengers: 44, dir: -1 },
    { id: "P-17", line: "chilonzor", fromIdx: 8, toIdx: 9, progress: 0.38, passengers: 112, dir: 1 },
    { id: "P-18", line: "chilonzor", fromIdx: 16, toIdx: 15, progress: 0.22, passengers: 79, dir: -1 },
    { id: "P-19", line: "uzbekiston", fromIdx: 5, toIdx: 6, progress: 0.74, passengers: 137, dir: 1 },
    { id: "P-20", line: "uzbekiston", fromIdx: 2, toIdx: 1, progress: 0.46, passengers: 101, dir: -1 },
    { id: "P-21", line: "yunusobod", fromIdx: 2, toIdx: 3, progress: 0.52, passengers: 89, dir: 1 },
    { id: "P-22", line: "yunusobod", fromIdx: 6, toIdx: 5, progress: 0.64, passengers: 108, dir: -1 },
    { id: "P-23", line: "mustaqillik", fromIdx: 6, toIdx: 7, progress: 0.42, passengers: 68, dir: 1 },
    { id: "P-24", line: "mustaqillik", fromIdx: 12, toIdx: 11, progress: 0.76, passengers: 52, dir: -1 },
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
          let d = t.dir;
          if (p >= 1) {
            p = 0;
            from = to;
            let next = from + d;
            if (next < 0 || next >= line.stations.length) {
              d = d === 1 ? -1 : 1;
              next = from + d;
            }
            to = next;
          }
          return { ...t, progress: p, fromIdx: from, toIdx: to, dir: d };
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

  return (
    <div className="h-full flex flex-col overflow-hidden" style={{ background: "#F7F4EA", color: "#2C2C2A" }}>
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-2 px-5 py-3 shrink-0" style={{ borderBottom: "1px solid #E5DFC8", background: "#FFFDF5" }}>
        <div className="flex items-center gap-3">
          <h1 className="text-base font-bold" style={{ color: "#2C2C2A" }}>Metro xaritasi</h1>
          <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full" style={{ background: "#EAF3DE" }}>
            <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: "#2E9E4F" }} />
            <span className="text-[11px] font-semibold" style={{ color: "#27500A" }}>Jonli</span>
          </div>
        </div>
        <div className="flex items-center flex-wrap gap-4">
          {LINES.map((l) => (
            <div key={l.id} className="flex items-center gap-1.5">
              <span className="w-6 h-1 rounded-full" style={{ background: l.color }} />
              <span className="text-xs" style={{ color: "#5F5E5A" }}>{l.name}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="flex-1 flex min-h-0">
        {/* Map */}
        <div className="flex-1 relative overflow-hidden" style={{ background: "#FFFDF5" }}>
          <svg viewBox="100 35 820 710" className="w-full h-full">
            <defs>
              <pattern id="dots" width="30" height="30" patternUnits="userSpaceOnUse">
                <circle cx="15" cy="15" r="0.4" fill="rgba(0,0,0,0.06)" />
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
            <rect x="100" y="35" width="820" height="710" fill="url(#dots)" />

            {/* Line paths — glow layer */}
            {LINES.map((line) => (
              <g key={`glow-${line.id}`} opacity={0.12}>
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
                      stroke={line.color} strokeWidth={5} strokeLinecap="round" />
                  );
                })}
              </g>
            ))}

            {/* Transfer indicators */}
            {TRANSFERS.map((t) => {
              const [[x1, y1], [x2, y2]] = t.points;
              return (
                <g key={`tr-${t.names.join("-")}`}>
                  <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#2C2C2A" strokeWidth="3" />
                  <circle cx={x1} cy={y1} r={8} fill="#fff" stroke="#2C2C2A" strokeWidth="2.5" />
                  <circle cx={x2} cy={y2} r={8} fill="#fff" stroke="#2C2C2A" strokeWidth="2.5" />
                </g>
              );
            })}

            {/* Station dots + labels */}
            {LINES.map((line) =>
              line.stations.map((s, i) => {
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
                      <circle cx={s.x} cy={s.y} r={11} fill={line.color} fillOpacity={0.15}
                        stroke={line.color} strokeWidth={1.5} strokeOpacity={0.6} />
                    )}
                    <circle cx={s.x} cy={s.y} r={5} fill="#fff"
                      stroke={line.color} strokeWidth={2.5} />
                    <text
                      x={s.x + lo.dx} y={s.y + lo.dy}
                      textAnchor={lo.anchor}
                      fill={isHov || isSel ? "#2C2C2A" : "#5F5E5A"}
                      fontSize={isSel ? 10.5 : 9}
                      fontWeight={isSel || isHov ? "700" : "500"}
                      fontFamily="system-ui, sans-serif"
                    >
                      {s.name}
                    </text>
                  </g>
                );
              })
            )}

            {/* Trains */}
            {trains.map((t) => {
              const line = LINES.find((l) => l.id === t.line)!;
              const from = line.stations[t.fromIdx];
              const to = line.stations[t.toIdx];
              if (!from || !to) return null;
              const x = from.x + (to.x - from.x) * t.progress;
              const y = from.y + (to.y - from.y) * t.progress;
              const segmentLength = Math.hypot(to.x - from.x, to.y - from.y) || 1;
              const ux = (to.x - from.x) / segmentLength;
              const uy = (to.y - from.y) / segmentLength;
              const frontX = x + ux * 17;
              const frontY = y + uy * 17;
              const rearX = x - ux * 17;
              const rearY = y - uy * 17;
              const isHov = hoveredTrain === t.id;
              return (
                <g key={t.id} className="cursor-pointer"
                  onMouseEnter={() => setHoveredTrain(t.id)}
                  onMouseLeave={() => setHoveredTrain(null)}
                  onClick={() => setSelected(null)}>
                  <line x1={rearX} y1={rearY} x2={frontX} y2={frontY}
                    stroke={line.color} strokeWidth={5} strokeLinecap="round" />
                  <circle cx={x} cy={y} r={14} fill={line.color} fillOpacity={0.12} />
                  <circle cx={x} cy={y} r={7} fill={line.color} fillOpacity={0.25}
                    stroke={line.color} strokeWidth={1.5}>
                    <animate attributeName="r" values="6;8;6" dur="2s" repeatCount="indefinite" />
                  </circle>
                  <circle cx={x} cy={y} r={3} fill="#fff" stroke={line.color} strokeWidth={1.5} />
                  {isHov && (
                    <g>
                      <rect x={x - 52} y={y - 35} width={104} height={24} rx={6}
                        fill="#2C2C2A" stroke={line.color} strokeWidth={1.5} />
                      <text x={x} y={y - 19} textAnchor="middle" fill="white" fontSize={9}
                        fontWeight="700" fontFamily="system-ui">
                        {t.id} · {t.passengers} yo‘lovchi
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
                      ? (sIdx >= t.toIdx
                          ? sIdx - t.toIdx
                          : (line.stations.length - 1 - t.toIdx) + (line.stations.length - 1 - sIdx))
                      : (sIdx <= t.toIdx ? t.toIdx - sIdx : t.toIdx + sIdx);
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
                    fill="#FFFFFF" stroke="#D9D4C4" strokeWidth={1.2} style={{ filter: "drop-shadow(0 4px 10px rgba(0,0,0,0.12))" }} />
                  <text x={st.x} y={st.y - popH + 4} textAnchor="middle" fill="#2C2C2A"
                    fontSize={9.5} fontWeight="700" fontFamily="system-ui">
                    {selected}
                  </text>
                  <text x={st.x} y={st.y - popH + 18} textAnchor="middle" fill="#1D6B34"
                    fontSize={11} fontWeight="800" fontFamily="system-ui">
                    ~{people} odam
                  </text>
                  <text x={st.x} y={st.y - popH + 29} textAnchor="middle" fill="#888780"
                    fontSize={7} fontFamily="system-ui">
                    {stLines.map((l) => l.name).join(" · ")}
                  </text>
                  {/* Arrival info */}
                  {arrivals.map((a, ai) => (
                    <g key={ai}>
                      <circle cx={st.x - 58} cy={st.y - popH + 38 + ai * 14} r={3} fill={a.lineColor} />
                      <text x={st.x - 50} y={st.y - popH + 41 + ai * 14} fill="#5F5E5A"
                        fontSize={7.5} fontFamily="system-ui">
                        {a.trainId}
                      </text>
                      <text x={st.x + 60} y={st.y - popH + 41 + ai * 14} textAnchor="end"
                        fill={a.status === "Stansiyada" ? "#1D6B34" : "#A86A00"}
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
      </div>
    </div>
  );
}
