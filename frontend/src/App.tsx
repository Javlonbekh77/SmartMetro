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
      className={`${collapsed ? "w-16" : "w-56"} flex flex-col shrink-0 transition-all duration-300`}
      style={{ background: "#FFFDF5", borderRight: "1px solid #E5DFC8" }}
    >
      <button
        onClick={toggle}
        className="h-14 flex items-center justify-center gap-2.5 transition hover:bg-black/[.03]"
        style={{ borderBottom: "1px solid #E5DFC8" }}
      >
        <span className="text-lg">🚇</span>
        {!collapsed && (
          <span className="text-[13px] font-bold tracking-tight" style={{ color: "#2C2C2A" }}>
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
                  ? "bg-[#F5C518] text-[#412402] font-semibold"
                  : "text-[#5F5E5A] hover:text-[#2C2C2A] hover:bg-black/[.04]"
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
            <div className="flex h-screen bg-[#F7F4EA] text-[#2C2C2A] overflow-hidden font-['Inter',system-ui,sans-serif]">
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
