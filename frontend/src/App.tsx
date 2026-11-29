import { BrowserRouter, Routes, Route, NavLink } from "react-router-dom";
import Dashboard from "./pages/Dashboard";
import StationDisplay from "./pages/StationDisplay";
import Simulation from "./pages/Simulation";
import "./index.css";

function Sidebar() {
  const links = [
    { to: "/", label: "📊 Boshqaruv", end: true },
    { to: "/station-display", label: "🖥️ Stansiya monitor" },
    { to: "/simulation", label: "🎮 Simulyatsiya" },
  ];
  return (
    <nav className="w-56 bg-[var(--metro-dark)] border-r border-white/10 p-4 flex flex-col gap-1 shrink-0">
      <h1 className="text-lg font-bold text-[var(--metro-cyan)] mb-4 tracking-tight">
        SMART METRO AI
      </h1>
      {links.map((l) => (
        <NavLink
          key={l.to}
          to={l.to}
          end={l.end}
          className={({ isActive }) =>
            `px-3 py-2 rounded text-sm transition-colors ${
              isActive
                ? "bg-[var(--metro-cyan)]/15 text-[var(--metro-cyan)]"
                : "text-gray-400 hover:text-white hover:bg-white/5"
            }`
          }
        >
          {l.label}
        </NavLink>
      ))}
      <div className="mt-auto text-xs text-gray-600 pt-4">
        Hackathon MVP v0.1
      </div>
    </nav>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Station display is fullscreen — no sidebar */}
        <Route path="/station-display" element={<StationDisplay />} />

        {/* Admin routes with sidebar */}
        <Route
          path="*"
          element={
            <div className="flex h-screen">
              <Sidebar />
              <main className="flex-1 overflow-auto p-6">
                <Routes>
                  <Route path="/" element={<Dashboard />} />
                  <Route path="/simulation" element={<Simulation />} />
                </Routes>
              </main>
            </div>
          }
        />
      </Routes>
    </BrowserRouter>
  );
}
