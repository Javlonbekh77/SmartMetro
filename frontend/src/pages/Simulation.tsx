import { useState, useCallback } from "react";

const API = "http://localhost:8000";

export default function Simulation() {
  const [running, setRunning] = useState(false);
  const [log, setLog] = useState<string[]>([]);

  const addLog = (msg: string) =>
    setLog((prev) => [...prev.slice(-19), `${new Date().toLocaleTimeString()} — ${msg}`]);

  const api = useCallback(
    async (path: string, method = "POST") => {
      try {
        const res = await fetch(`${API}${path}`, { method });
        const data = await res.json();
        addLog(`${method} ${path} → ${res.status}`);
        return data;
      } catch (e) {
        addLog(`❌ ${path} — ${e instanceof Error ? e.message : "xato"}`);
        return null;
      }
    },
    []
  );

  const startSim = async () => {
    await api("/api/simulation/start");
    setRunning(true);
  };

  const stopSim = async () => {
    await api("/api/simulation/stop");
    setRunning(false);
  };

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">🎮 Simulyatsiya</h1>

      <div className="flex gap-3 mb-6">
        {!running ? (
          <button
            onClick={startSim}
            className="px-4 py-2 bg-green-600 hover:bg-green-500 rounded-lg text-sm font-medium transition"
          >
            ▶️ Boshlash
          </button>
        ) : (
          <button
            onClick={stopSim}
            className="px-4 py-2 bg-red-600 hover:bg-red-500 rounded-lg text-sm font-medium transition"
          >
            ⏹️ To'xtatish
          </button>
        )}
      </div>

      {running && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
          <SimButton
            label="Kirish +1"
            emoji="🚶‍♂️➡️"
            color="green"
            onClick={() => api("/api/simulation/entry")}
          />
          <SimButton
            label="Chiqish +1"
            emoji="🚶‍♂️⬅️"
            color="amber"
            onClick={() => api("/api/simulation/exit")}
          />
          <SimButton
            label="Eshikka yaqinlashish"
            emoji="🚪"
            color="cyan"
            onClick={() => api("/api/simulation/approach")}
          />
          <SimButton
            label="Holat"
            emoji="📊"
            color="gray"
            onClick={() => api("/api/simulation/status", "GET")}
          />
        </div>
      )}

      {/* Event log */}
      <div className="bg-[var(--metro-panel)] rounded-xl p-4">
        <h2 className="text-sm font-semibold text-gray-400 mb-3">Voqealar jurnali</h2>
        <div className="font-mono text-xs space-y-1 max-h-64 overflow-y-auto">
          {log.length === 0 ? (
            <p className="text-gray-600">Simulyatsiya boshlanmagan...</p>
          ) : (
            log.map((l, i) => (
              <div key={i} className="text-gray-400">
                {l}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

function SimButton({
  label,
  emoji,
  color,
  onClick,
}: {
  label: string;
  emoji: string;
  color: string;
  onClick: () => void;
}) {
  const bg = `bg-${color}-600/20 hover:bg-${color}-600/30`;
  const text = `text-${color}-400`;
  return (
    <button
      onClick={onClick}
      className={`${bg} ${text} rounded-xl p-4 text-center transition`}
    >
      <div className="text-2xl mb-1">{emoji}</div>
      <div className="text-xs font-medium">{label}</div>
    </button>
  );
}
