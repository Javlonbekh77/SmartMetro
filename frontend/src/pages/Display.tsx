import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { STATIONS, StationBoard, useStationSim } from "../components/StationBoard";

export default function Display() {
  const [params] = useSearchParams();
  const st = STATIONS.find((s) => s.id === params.get("station")) ?? STATIONS[0];
  const [dir, setDir] = useState<0 | 1>(params.get("dir") === "1" ? 1 : 0);
  const { dirs, now } = useStationSim(st.id);
  const navigate = useNavigate();

  const exit = () => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    navigate("/");
  };

  return (
    <div className="h-screen w-screen" style={{ background: "#FFFDF5" }}>
      <StationBoard
        station={st}
        data={dirs[dir]}
        dir={dir}
        onDir={setDir}
        now={now}
        full
        corner={
          <button
            onClick={exit}
            aria-label="To'liq ekrandan chiqish"
            title="Chiqish"
            style={{
              width: "1.9em",
              height: "1.9em",
              borderRadius: "0.5em",
              background: "rgba(65,36,2,0.12)",
              color: "#412402",
              fontSize: "1em",
              cursor: "pointer",
            }}
          >
            ✕
          </button>
        }
      />
    </div>
  );
}
