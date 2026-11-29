import type { CarriageDisplay } from "../types/metro";

const crowdColors: Record<string, string> = {
  LOW: "var(--metro-green)",
  MODERATE: "var(--metro-amber)",
  HIGH: "var(--metro-red)",
  UNKNOWN: "var(--metro-gray)",
};

const crowdLabels: Record<string, string> = {
  LOW: "Past",
  MODERATE: "O'rtacha",
  HIGH: "Gavjum",
  UNKNOWN: "Noma'lum",
};

export default function CarriageCard({ c }: { c: CarriageDisplay }) {
  const color = crowdColors[c.crowd_level] ?? crowdColors.UNKNOWN;
  const label = crowdLabels[c.crowd_level] ?? "—";
  const pct = Math.round(c.occupancy_pct);

  return (
    <div
      className="rounded-xl p-5 flex flex-col items-center gap-2 min-w-[160px] transition-all"
      style={{
        background: `linear-gradient(135deg, var(--metro-panel), ${color}15)`,
        border: `2px solid ${color}40`,
      }}
    >
      {/* Carriage number */}
      <div className="text-xs text-gray-400 font-medium uppercase tracking-wider">
        Vagon {c.carriage_number}
      </div>

      {/* Occupancy big number */}
      <div className="text-4xl font-bold tabular-nums" style={{ color }}>
        {c.stale ? "—" : c.estimated_occupancy}
      </div>

      {/* Capacity bar */}
      <div className="w-full h-2 bg-white/10 rounded-full overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{
            width: `${Math.min(pct, 100)}%`,
            background: color,
          }}
        />
      </div>

      {/* Stats */}
      <div className="text-xs text-gray-400">
        {c.stale ? "Ma'lumot eskirgan" : `${c.estimated_occupancy} / ${c.capacity}`}
      </div>

      {/* Crowd badge */}
      <span
        className="px-2 py-0.5 rounded-full text-xs font-semibold"
        style={{ background: `${color}25`, color }}
      >
        {label} {!c.stale && `${pct}%`}
      </span>

      {/* Available capacity */}
      {!c.stale && (
        <div className="text-sm text-gray-300 mt-1">
          <span className="text-[var(--metro-cyan)] font-semibold">{c.available_capacity}</span> joy bor
        </div>
      )}

      {/* Predicted exits */}
      {c.predicted_exits !== null && c.prediction_status !== "UNAVAILABLE" && (
        <div className="text-xs text-gray-500 border-t border-white/5 pt-1 mt-1">
          ~{c.predicted_exits} tushishi kutilmoqda
          <span className="ml-1 text-[8px] text-amber-400 uppercase">tajribaviy</span>
        </div>
      )}
    </div>
  );
}
