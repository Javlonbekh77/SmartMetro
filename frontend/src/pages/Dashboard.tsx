import { useWebSocket } from "../hooks/useWebSocket";

export default function Dashboard() {
  const { connected } = useWebSocket();

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Boshqaruv paneli</h1>

      {/* Connection status */}
      <div className="flex items-center gap-2 mb-6">
        <span
          className={`w-3 h-3 rounded-full ${
            connected ? "bg-green-400 animate-pulse" : "bg-red-400"
          }`}
        />
        <span className="text-sm text-gray-400">
          Backend: {connected ? "ulangan" : "ulanmagan"}
        </span>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <StatCard title="Faol kameralar" value="0" icon="📷" />
        <StatCard title="Poyezdlar" value="0" icon="🚇" />
        <StatCard title="Jami yo'lovchilar" value="—" icon="👥" />
        <StatCard title="AI holati" value={connected ? "Tayyor" : "Offline"} icon="🤖" />
      </div>

      {/* Quick actions */}
      <div className="bg-[var(--metro-panel)] rounded-xl p-6">
        <h2 className="text-lg font-semibold mb-4">Tezkor amallar</h2>
        <div className="flex gap-3 flex-wrap">
          <a
            href="/simulation"
            className="px-4 py-2 bg-[var(--metro-cyan)]/15 text-[var(--metro-cyan)] rounded-lg text-sm hover:bg-[var(--metro-cyan)]/25 transition"
          >
            🎮 Simulyatsiyani boshlash
          </a>
          <a
            href="/station-display"
            target="_blank"
            className="px-4 py-2 bg-white/5 text-gray-300 rounded-lg text-sm hover:bg-white/10 transition"
          >
            🖥️ Stansiya monitorini ochish
          </a>
        </div>
      </div>
    </div>
  );
}

function StatCard({ title, value, icon }: { title: string; value: string; icon: string }) {
  return (
    <div className="bg-[var(--metro-panel)] rounded-xl p-4">
      <div className="text-2xl mb-2">{icon}</div>
      <div className="text-2xl font-bold text-white tabular-nums">{value}</div>
      <div className="text-xs text-gray-400 mt-1">{title}</div>
    </div>
  );
}
