import { useState, useCallback, useEffect } from "react";

const API = "/api";

interface SimCarriage {
  carriage_id: string;
  occupancy: { estimated_occupancy: number; capacity: number; total_entries: number; total_exits: number; crowd_level: string };
  movement: { approach_count: number; moving_toward_count: number };
  prediction: { prediction_status: string; experimental_estimated_alighting: number };
}

export default function Simulation() {
  const [running, setRunning] = useState(false);
  const [carriages, setCarriages] = useState<Record<string, SimCarriage>>({});
  const [selectedCarriage, setSelectedCarriage] = useState<string>("");
  const [log, setLog] = useState<string[]>([]);
  const [trainCreated, setTrainCreated] = useState(false);

  const addLog = (msg: string) =>
    setLog((prev) => [...prev.slice(-29), `${new Date().toLocaleTimeString()} — ${msg}`]);

  const api = useCallback(
    async (path: string, method = "POST", body?: unknown) => {
      try {
        const opts: RequestInit = { method, headers: { "Content-Type": "application/json" } };
        if (body) opts.body = JSON.stringify(body);
        const res = await fetch(`${API}${path}`, opts);
        const data = await res.json();
        if (!res.ok) {
          addLog(`❌ ${path} → ${res.status}: ${data.detail || JSON.stringify(data)}`);
          return null;
        }
        addLog(`✅ ${method} ${path} → ${res.status}`);
        return data;
      } catch (e) {
        addLog(`❌ ${path} — ${e instanceof Error ? e.message : "xato"}`);
        return null;
      }
    },
    []
  );

  // Ensure demo train exists
  const ensureTrain = useCallback(async () => {
    if (trainCreated) return true;
    // Try creating, ignore 409 (already exists)
    const res = await fetch(`${API}/trains`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        train_id: "T001",
        name: "Poyezd 001",
        destination: "Buyuk Ipak Yo'li",
        current_station: "Chorsu",
        next_station: "Tinchlik",
        carriages: [
          { carriage_id: "C1", carriage_number: 1, capacity: 180 },
          { carriage_id: "C2", carriage_number: 2, capacity: 180 },
          { carriage_id: "C3", carriage_number: 3, capacity: 180 },
          { carriage_id: "C4", carriage_number: 4, capacity: 180 },
          { carriage_id: "C5", carriage_number: 5, capacity: 180 },
        ],
      }),
    });
    if (res.ok || res.status === 409) {
      setTrainCreated(true);
      addLog("🚇 Poyezd T001 tayyor");
      return true;
    }
    addLog("❌ Poyezd yaratib bo'lmadi");
    return false;
  }, [trainCreated]);

  const startSim = async () => {
    if (!(await ensureTrain())) return;
    const data = await api("/simulation/start", "POST", { train_id: "T001", initial_occupancy: 50 });
    if (data) {
      setRunning(true);
      setCarriages(data.carriages || {});
      if (!selectedCarriage && data.carriages) {
        setSelectedCarriage(Object.keys(data.carriages)[0] || "");
      }
    }
  };

  const stopSim = async () => {
    await api("/simulation/stop");
    setRunning(false);
    setCarriages({});
  };

  const simEvent = async (type: "entry" | "exit" | "approach", count = 1) => {
    if (!selectedCarriage) {
      addLog("⚠️ Avval vagonni tanlang");
      return;
    }
    const data = await api(`/simulation/${type}`, "POST", { carriage_id: selectedCarriage, count });
    if (data?.carriages) setCarriages(data.carriages);
  };

  const refreshStatus = async () => {
    const data = await api("/simulation/status", "GET");
    if (data) {
      setRunning(data.is_running);
      if (data.carriages) setCarriages(data.carriages);
    }
  };

  // Poll status every 2s while running
  useEffect(() => {
    if (!running) return;
    const t = setInterval(refreshStatus, 2000);
    return () => clearInterval(t);
  }, [running]);

  const carriageList = Object.entries(carriages);
  const sel = carriages[selectedCarriage];

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">🎮 Simulyatsiya</h1>

      <div className="flex gap-3 mb-6">
        {!running ? (
          <button
            onClick={startSim}
            className="px-5 py-2.5 bg-green-600 hover:bg-green-500 rounded-lg text-sm font-medium transition"
          >
            ▶️ Boshlash
          </button>
        ) : (
          <button
            onClick={stopSim}
            className="px-5 py-2.5 bg-red-600 hover:bg-red-500 rounded-lg text-sm font-medium transition"
          >
            ⏹️ To'xtatish
          </button>
        )}
        <button
          onClick={refreshStatus}
          className="px-4 py-2 bg-white/5 hover:bg-white/10 rounded-lg text-sm text-gray-300 transition"
        >
          🔄 Yangilash
        </button>
        <a
          href="/station-display"
          target="_blank"
          className="px-4 py-2 bg-cyan-600/20 text-cyan-400 rounded-lg text-sm hover:bg-cyan-600/30 transition"
        >
          🖥️ Monitorni ochish
        </a>
      </div>

      {running && (
        <>
          {/* Carriage selector */}
          <div className="mb-4">
            <label className="text-xs text-gray-400 block mb-2">Vagonni tanlang:</label>
            <div className="flex gap-2">
              {carriageList.map(([id, c]) => {
                const occ = c.occupancy.estimated_occupancy;
                const cap = c.occupancy.capacity;
                const level = c.occupancy.crowd_level;
                const color = level === "LOW" ? "green" : level === "MODERATE" ? "amber" : level === "HIGH" ? "red" : "gray";
                const isSelected = id === selectedCarriage;
                return (
                  <button
                    key={id}
                    onClick={() => setSelectedCarriage(id)}
                    className={`px-3 py-2 rounded-lg text-sm transition border ${
                      isSelected
                        ? `border-${color}-400 bg-${color}-600/20 text-white`
                        : "border-white/10 bg-white/5 text-gray-400 hover:bg-white/10"
                    }`}
                  >
                    <div className="font-semibold">{id}</div>
                    <div className="text-xs">{occ}/{cap}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Event buttons */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
            <EventButton
              label="Kirish +1"
              emoji="🚶➡️"
              onClick={() => simEvent("entry")}
              color="green"
            />
            <EventButton
              label="Kirish +5"
              emoji="🚶🚶➡️"
              onClick={() => simEvent("entry", 5)}
              color="green"
            />
            <EventButton
              label="Chiqish -1"
              emoji="🚶⬅️"
              onClick={() => simEvent("exit")}
              color="amber"
            />
            <EventButton
              label="Chiqish -5"
              emoji="🚶🚶⬅️"
              onClick={() => simEvent("exit", 5)}
              color="amber"
            />
            <EventButton
              label="Yaqinlashish +1"
              emoji="🚪"
              onClick={() => simEvent("approach")}
              color="cyan"
            />
            <EventButton
              label="Yaqinlashish +3"
              emoji="🚪🚪"
              onClick={() => simEvent("approach", 3)}
              color="cyan"
            />
          </div>

          {/* Selected carriage details */}
          {sel && (
            <div className="bg-[var(--metro-panel)] rounded-xl p-4 mb-6">
              <h2 className="text-sm font-semibold text-gray-400 mb-3">
                📊 {selectedCarriage} holati
              </h2>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-center">
                <MiniStat label="Yo'lovchilar" value={sel.occupancy.estimated_occupancy} />
                <MiniStat label="Kirish" value={sel.occupancy.total_entries} color="green" />
                <MiniStat label="Chiqish" value={sel.occupancy.total_exits} color="amber" />
                <MiniStat label="Yaqinlashish" value={sel.movement.approach_count} color="cyan" />
                <MiniStat label="Joy qoldi" value={Math.max(0, sel.occupancy.capacity - sel.occupancy.estimated_occupancy)} />
                <MiniStat label="Sig'im" value={sel.occupancy.capacity} />
                <MiniStat label="Bashorat" value={sel.prediction.experimental_estimated_alighting} color="purple" />
                <MiniStat label="Bashorat holati" value={sel.prediction.prediction_status} small />
              </div>
            </div>
          )}
        </>
      )}

      {/* Event log */}
      <div className="bg-[var(--metro-panel)] rounded-xl p-4">
        <h2 className="text-sm font-semibold text-gray-400 mb-3">Voqealar jurnali</h2>
        <div className="font-mono text-xs space-y-0.5 max-h-48 overflow-y-auto">
          {log.length === 0 ? (
            <p className="text-gray-600">Simulyatsiya boshlanmagan...</p>
          ) : (
            [...log].reverse().map((l, i) => (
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

function EventButton({ label, emoji, onClick, color }: {
  label: string; emoji: string; onClick: () => void; color: string;
}) {
  return (
    <button
      onClick={onClick}
      className={`bg-${color}-600/20 hover:bg-${color}-600/30 text-${color}-400 rounded-xl p-3 text-center transition`}
    >
      <div className="text-xl mb-1">{emoji}</div>
      <div className="text-xs font-medium">{label}</div>
    </button>
  );
}

function MiniStat({ label, value, color, small }: {
  label: string; value: number | string; color?: string; small?: boolean;
}) {
  const textColor = color ? `text-${color}-400` : "text-white";
  return (
    <div>
      <div className={`${small ? "text-xs" : "text-xl font-bold tabular-nums"} ${textColor}`}>
        {value}
      </div>
      <div className="text-[10px] text-gray-500">{label}</div>
    </div>
  );
}
