import { BrowserRouter, Routes, Route, NavLink, Outlet } from "react-router-dom";
import { useState } from "react";
import Monitoring from "./pages/Monitoring";
import Display from "./pages/Display";
import CameraView from "./pages/CameraView";
import MetroMap from "./pages/MetroMap";
import "./index.css";

const NAV = [
  { to: "/", icon: "◉", label: "Monitoring", end: true },
  { to: "/camera", icon: "◎", label: "Kamera" },
  { to: "/map", icon: "◈", label: "Xarita" },
];

function Sidebar({ collapsed, toggle }: { collapsed: boolean; toggle: () => void }) {
  return (
    <nav
      className={`${collapsed ? "w-16" : "w-56"} bg-[#060d18] flex flex-col shrink-0 transition-all duration-300 border-r border-white/[.04]`}
    >
      <button
        onClick={toggle}
        className="h-14 flex items-center justify-center gap-2.5 border-b border-white/[.04] hover:bg-white/[.02] transition"
      >
        <span className="text-lg text-teal-400">🚇</span>
        {!collapsed && (
          <span className="text-[13px] font-semibold tracking-tight text-white/90">
            Smart Metro
          </span>
        )}
      </button>

      <div className="flex-1 py-3 px-2 flex flex-col gap-0.5">
        {NAV.map((l) => (
          <NavLink
            key={l.to}
            to={l.to}
            end={l.end}
            className={({ isActive }) =>
              `flex items-center gap-2.5 rounded-lg transition-all duration-200 ${
                collapsed ? "justify-center px-0 py-2.5" : "px-3 py-2.5"
              } ${
                isActive
                  ? "bg-teal-500/[.12] text-teal-400"
                  : "text-white/40 hover:text-white/70 hover:bg-white/[.03]"
              }`
            }
          >
            <span className="text-sm font-mono">{l.icon}</span>
            {!collapsed && <span className="text-[13px]">{l.label}</span>}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}

export default function App() {
  const [collapsed, setCollapsed] = useState(true);

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/display" element={<Display />} />
        <Route
          element={
            <div className="flex h-screen bg-[#0a1120] text-white/90 overflow-hidden font-['Inter',system-ui,sans-serif]">
              <Sidebar collapsed={collapsed} toggle={() => setCollapsed((c) => !c)} />
              <main className="flex-1 overflow-auto">
                <Outlet />
              </main>
            </div>
          }
        >
          <Route path="/" element={<Monitoring />} />
          <Route path="/camera" element={<CameraView />} />
          <Route path="/map" element={<MetroMap />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
