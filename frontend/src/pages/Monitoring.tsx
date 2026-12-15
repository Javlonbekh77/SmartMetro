import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { STATIONS, StationBoard, useStationSim } from "../components/StationBoard";

export default function Monitoring() {
  const [si, setSi] = useState(0);
  const [dir, setDir] = useState<0 | 1>(0);
  const st = STATIONS[si];
  const { dirs, now } = useStationSim(st.id);
  const navigate = useNavigate();

  const openDisplay = () => {
    document.documentElement.requestFullscreen?.().catch(() => {});
    navigate(`/display?station=${st.id}&dir=${dir}`);
  };

  return (
    <div className="h-full flex flex-col" style={{ background: "#F7F4EA", color: "#2C2C2A" }}>
      <div className="flex items-center flex-wrap gap-2 px-5 py-3" style={{ borderBottom: "1px solid #E5DFC8", background: "#FFFDF5" }}>
        <h1 className="mr-3 text-base font-bold" style={{ color: "#2C2C2A" }}>Vagonlar holati</h1>
        {STATIONS.map((s, i) => (
          <button
            key={s.id}
            onClick={() => setSi(i)}
            className="px-4 py-1.5 rounded-lg text-sm font-semibold transition-colors"
            style={
              i === si
                ? { background: "#F5C518", color: "#412402" }
                : { background: "transparent", color: "#5F5E5A", border: "1px solid #E5DFC8" }
            }
          >
            {s.name}
          </button>
        ))}
        <button
          onClick={openDisplay}
          className="ml-auto flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-colors"
          style={{ background: "#2C2C2A", color: "#FFFFFF" }}
        >
          <span aria-hidden>⛶</span> To'liq ekran
        </button>
      </div>

      <div className="flex-1 min-h-0 overflow-auto p-5 flex items-center justify-center">
        <div className="w-full max-w-[1400px] m-auto">
          <StationBoard station={st} data={dirs[dir]} dir={dir} onDir={setDir} now={now} />
        </div>
      </div>
    </div>
  );
}
