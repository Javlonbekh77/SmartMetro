import { useEffect, useState } from "react";
import CarriageCard from "../components/CarriageCard";
import { useWebSocket } from "../hooks/useWebSocket";
import type { CarriageDisplay, StationDisplayData } from "../types/metro";

// Demo data for when backend is not connected
function demoData(): StationDisplayData {
  const carriages: CarriageDisplay[] = [1, 2, 3, 4, 5].map((n) => {
    const occ = Math.floor(Math.random() * 160) + 20;
    const cap = 180;
    const avail = Math.max(0, cap - occ);
    const pct = (occ / cap) * 100;
    const level = pct < 50 ? "LOW" : pct < 80 ? "MODERATE" : "HIGH";
    return {
      carriage_number: n,
      estimated_occupancy: occ,
      capacity: cap,
      available_capacity: avail,
      occupancy_pct: pct,
      crowd_level: level as CarriageDisplay["crowd_level"],
      predicted_exits: Math.floor(Math.random() * 15) + 2,
      prediction_status: "EXPERIMENTAL",
      stale: false,
    };
  });
  return {
    train_id: "TRAIN-001",
    train_name: "Poyezd 001",
    destination: "Buyuk Ipak Yo'li",
    next_station: "Tinchlik",
    carriages,
    source_type: "SIMULATION",
    connection_health: "CONNECTED",
    last_update: new Date().toISOString(),
    is_demo: true,
  };
}

export default function StationDisplay() {
  const { connected, lastMessage } = useWebSocket();
  const [data, setData] = useState<StationDisplayData>(demoData);
  const [time, setTime] = useState(new Date());

  // Update time every second
  useEffect(() => {
    const t = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  // Refresh demo data periodically when no backend
  useEffect(() => {
    if (!connected) {
      const t = setInterval(() => setData(demoData()), 3000);
      return () => clearInterval(t);
    }
  }, [connected]);

  // Handle WebSocket updates
  useEffect(() => {
    if (!lastMessage) return;
    // TODO: map real updates to StationDisplayData
  }, [lastMessage]);

  return (
    <div className="min-h-screen bg-[var(--metro-navy)] p-6 flex flex-col">
      {/* Header */}
      <header className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-white tracking-tight">
            🚇 {data.train_name}
          </h1>
          <p className="text-gray-400 text-sm mt-1">
            Keyingi bekat: <span className="text-[var(--metro-cyan)] font-semibold">{data.next_station}</span>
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
                style={{ background: `${color}60`, borderTop: `3px solid ${color}` }}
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
