import { useEffect, useState } from "react";
import CarriageCard from "../components/CarriageCard";
import { useMetroData } from "../hooks/useMetroData";

export default function StationDisplay() {
  const { data, connected } = useMetroData();
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const t = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="min-h-screen bg-[var(--metro-navy)] p-6 flex flex-col">
      {/* Header */}
      <header className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-white tracking-tight">
            🚇 {data.train_name}
          </h1>
          <p className="text-gray-400 text-sm mt-1">
            Keyingi bekat:{" "}
            <span className="text-[var(--metro-cyan)] font-semibold">
              {data.next_station}
            </span>
            {" → "}
            {data.destination}
          </p>
        </div>

        <div className="text-right">
          <div className="text-2xl font-mono text-white tabular-nums">
            {time.toLocaleTimeString("uz-UZ")}
          </div>
          <div className="flex items-center gap-2 justify-end mt-1">
            <span
              className={`w-2 h-2 rounded-full ${
                connected ? "bg-green-400 animate-pulse" : "bg-red-400"
              }`}
            />
            <span className="text-xs text-gray-400">
              {connected ? "Jonli ulanish" : "Offline — demo rejim"}
            </span>
          </div>
        </div>
      </header>

      {/* Demo banner */}
      {data.is_demo && (
        <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg px-4 py-2 mb-6 text-center">
          <span className="text-amber-400 text-sm font-medium">
            ⚠️ DEMO / SIMULYATSIYA REJIMI — haqiqiy metro ma'lumotlari emas
          </span>
        </div>
      )}

      {/* Live simulation banner */}
      {!data.is_demo && (
        <div className="bg-cyan-500/10 border border-cyan-500/30 rounded-lg px-4 py-2 mb-6 text-center">
          <span className="text-cyan-400 text-sm font-medium">
            📡 JONLI SIMULYATSIYA — backend'dan real-time ma'lumot
          </span>
        </div>
      )}

      {/* Carriages */}
      <div className="flex-1 flex items-center justify-center">
        <div className="flex gap-4 flex-wrap justify-center">
          {data.carriages.map((c) => (
            <CarriageCard key={c.carriage_number} c={c} />
          ))}
        </div>
      </div>

      {/* Train illustration */}
      <div className="mt-6 flex justify-center">
        <div className="flex items-end gap-0.5">
          <div className="w-8 h-6 bg-gray-700 rounded-l-full" />
          {data.carriages.map((c) => {
            const color =
              c.crowd_level === "LOW"
                ? "var(--metro-green)"
                : c.crowd_level === "MODERATE"
                ? "var(--metro-amber)"
                : c.crowd_level === "HIGH"
                ? "var(--metro-red)"
                : "var(--metro-gray)";
            return (
              <div
                key={c.carriage_number}
                className="w-24 h-8 rounded-sm flex items-center justify-center text-xs font-bold transition-colors"
                style={{
                  background: `${color}60`,
                  borderTop: `3px solid ${color}`,
                }}
              >
                V{c.carriage_number}
              </div>
            );
          })}
          <div className="w-8 h-6 bg-gray-700 rounded-r-full" />
        </div>
      </div>

      {/* Footer */}
      <footer className="text-center text-xs text-gray-600 mt-6">
        SMART METRO AI — Hackathon MVP | Oxirgi yangilanish:{" "}
        {new Date(data.last_update).toLocaleTimeString("uz-UZ")}
      </footer>
    </div>
  );
}
