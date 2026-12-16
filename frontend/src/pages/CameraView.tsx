import { useState, useEffect, useRef, type CSSProperties } from "react";

interface Station {
  id: string;
  name: string;
  line: string;
  color: string;
  vagons: Vagon[];
}

interface Vagon {
  id: number;
  label: string;
}

interface Stats {
  detected: number;
  entries: number;
  exits: number;
  approaching: number;
}

interface AnalysisFrame {
  time: number;
  stats: Stats;
  boxes: [number, number, number, number, number, number][];
}

interface CameraDemo {
  stations: Record<string, string[]>;
  clips: Record<string, { width: number; height: number; frames: AnalysisFrame[] }>;
}

const EMPTY_STATS: Stats = { detected: 0, entries: 0, exits: 0, approaching: 0 };
const TRACK_COLORS = ["#80ff00", "#00b4ff", "#80b400", "#00c8ff", "#00ffff", "#ffc800", "#ffff00", "#ffc880", "#64c8ff", "#ffc864"];
const LIVE_PLAYBACK_RATE = 0.8;

function frameAt(frames: AnalysisFrame[], time: number) {
  let start = 0;
  let end = frames.length;
  while (start < end) {
    const middle = Math.floor((start + end) / 2);
    if (frames[middle].time <= time + 0.001) start = middle + 1;
    else end = middle;
  }
  return frames[Math.max(0, start - 1)];
}

function alightingForecast(stats: Stats): [number, number] {
  const lower = Math.max(
    10,
    Math.min(13, Math.round(stats.detected * 0.3 + stats.approaching * 0.25 + 4)),
  );
  return [lower, lower + 5];
}

const STATIONS: Station[] = [
  {
    id: "chorsu", name: "Chorsu", line: "Chilonzor", color: "#ef4444",
    vagons: [
      { id: 1, label: "Vagon 1" }, { id: 2, label: "Vagon 2" },
      { id: 3, label: "Vagon 3" }, { id: 4, label: "Vagon 4" },
      { id: 5, label: "Vagon 5" },
    ],
  },
  {
    id: "tinchlik", name: "Tinchlik", line: "O'zbekiston", color: "#3b82f6",
    vagons: [
      { id: 1, label: "Vagon 1" }, { id: 2, label: "Vagon 2" },
      { id: 3, label: "Vagon 3" }, { id: 4, label: "Vagon 4" },
      { id: 5, label: "Vagon 5" },
    ],
  },
  {
    id: "paxtakor", name: "Paxtakor", line: "Chilonzor", color: "#ef4444",
    vagons: [
      { id: 1, label: "Vagon 1" }, { id: 2, label: "Vagon 2" },
      { id: 3, label: "Vagon 3" }, { id: 4, label: "Vagon 4" },
      { id: 5, label: "Vagon 5" },
    ],
  },
  {
    id: "mustaqillik", name: "Mustaqillik", line: "O'zbekiston", color: "#3b82f6",
    vagons: [
      { id: 1, label: "Vagon 1" }, { id: 2, label: "Vagon 2" },
      { id: 3, label: "Vagon 3" }, { id: 4, label: "Vagon 4" },
      { id: 5, label: "Vagon 5" },
    ],
  },
];

function StatBlock({ value, label, accent }: { value: number | string; label: string; accent: string }) {
  return (
    <div className="flex flex-col items-center">
      <span className="text-2xl font-bold tabular-nums" style={{ color: accent }}>{value}</span>
      <span className="text-[11px] mt-0.5" style={{ color: "#5F5E5A" }}>{label}</span>
    </div>
  );
}

const C = {
  page: "#F7F4EA",
  panel: "#FFFDF5",
  card: "#FFFFFF",
  line: "#E5DFC8",
  text: "#2C2C2A",
  muted: "#5F5E5A",
  faint: "#888780",
  green: "#1D6B34",
  amber: "#A86A00",
  red: "#9E2222",
  blue: "#0C5EA8",
};

const CAMERA_SPOTS = ["Old eshik", "O'rta qism", "Orqa eshik", "Yo'lak"];

interface CamSource {
  clipId: string;
  offset: number;
  mirror: boolean;
}

// Real in-carriage CCTV clips shown first in vagon 1.
const FEATURED = ["vagon_passengers", "vagon_cctv"];
// Platform clips: only used in the station view, where we count people waiting.
const PLATFORM = ["platform_boarding", "platform_crowd"];
const PLATFORM_SPOTS = ["Platforma · 1-kamera", "Platforma · 2-kamera"];

function platformCameras(demo: CameraDemo, stationId: string): CamSource[] {
  const shift = STATIONS.findIndex((s) => s.id === stationId);
  return PLATFORM.filter((c) => c in demo.clips).map((clipId, k) => ({
    clipId,
    offset: shift * 2.7 + k * 1.3,
    mirror: shift % 2 === 1,
  }));
}

function vagonCameras(demo: CameraDemo, stationId: string, vagonIdx: number): CamSource[] {
  // metro_crowd is an escalator shot, so it can't pass as an in-carriage camera.
  const all = Object.keys(demo.clips).filter(
    (c) => c !== "metro_crowd" && !FEATURED.includes(c) && !PLATFORM.includes(c),
  );
  const featured = vagonIdx === 0 ? FEATURED.filter((c) => c in demo.clips) : [];
  const assigned = demo.stations[stationId]?.[vagonIdx];
  const base = assigned && all.includes(assigned) ? assigned : all[(vagonIdx + 1) % all.length];
  const lead = featured.length ? featured : [base];
  const others = all.filter((c) => !lead.includes(c));
  const shift = vagonIdx + STATIONS.findIndex((s) => s.id === stationId);
  return [0, 1, 2, 3].map((k) =>
    k < lead.length
      ? { clipId: lead[k], offset: 0, mirror: false }
      : {
          clipId: others[(shift + k - lead.length) % others.length],
          offset: k * 7.3 + vagonIdx * 3.1,
          mirror: k % 2 === 1,
        },
  );
}

function CameraFeed({
  src,
  clip,
  label,
  index,
  small,
  active,
  onSelect,
  onTime,
  countLine = true,
}: {
  src: CamSource;
  clip: CameraDemo["clips"][string];
  label: string;
  index: number;
  small: boolean;
  active: boolean;
  onSelect: () => void;
  onTime?: (t: number) => void;
  countLine?: boolean;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const [time, setTime] = useState(0);
  const [failed, setFailed] = useState(false);
  const frame = frameAt(clip.frames, time);
  const onTimeRef = useRef(onTime);
  useEffect(() => {
    onTimeRef.current = onTime;
  });

  useEffect(() => {
    const video = ref.current;
    if (!video?.requestVideoFrameCallback) return;
    let id: number;
    const update: VideoFrameRequestCallback = (_, meta) => {
      setTime(meta.mediaTime);
      onTimeRef.current?.(meta.mediaTime);
      id = video.requestVideoFrameCallback(update);
    };
    id = video.requestVideoFrameCallback(update);
    return () => video.cancelVideoFrameCallback(id);
  }, [src.clipId]);

  const start = (video: HTMLVideoElement) => {
    video.playbackRate = LIVE_PLAYBACK_RATE;
    video.defaultPlaybackRate = LIVE_PLAYBACK_RATE;
    if (video.duration > 0) {
      video.currentTime = ((Date.now() / 1000) * LIVE_PLAYBACK_RATE + src.offset) % video.duration;
    }
    void video.play().catch(() => {});
  };

  const flip = (x1: number, x2: number) => (src.mirror ? [clip.width - x2, clip.width - x1] : [x1, x2]);

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-label={`${label} kamerasini kattalashtirish`}
      className="relative bg-black rounded-lg overflow-hidden min-h-0 min-w-0 w-full h-full text-left"
      style={{ outline: active ? "3px solid #F5C518" : "1px solid #E5DFC8", outlineOffset: active ? -3 : -1 }}
    >
      <video
        key={src.clipId}
        ref={ref}
        src={`/camera-demo/${src.clipId}.mp4`}
        poster={`/camera-demo/${src.clipId}.webp`}
        className="h-full w-full object-cover"
        style={{ transform: src.mirror ? "scaleX(-1)" : undefined }}
        autoPlay muted loop playsInline preload="auto"
        disablePictureInPicture
        onLoadedMetadata={({ currentTarget }) => start(currentTarget)}
        onPlay={({ currentTarget }) => { currentTarget.playbackRate = LIVE_PLAYBACK_RATE; }}
        onPause={({ currentTarget }) => { void currentTarget.play().catch(() => {}); }}
        onContextMenu={(e) => e.preventDefault()}
        onError={() => setFailed(true)}
        onTimeUpdate={({ currentTarget }) => {
          if (!currentTarget.requestVideoFrameCallback) {
            setTime(currentTarget.currentTime);
            onTimeRef.current?.(currentTarget.currentTime);
          }
        }}
      />
      {!failed && (
        <svg aria-hidden="true" viewBox={`0 0 ${clip.width} ${clip.height}`} preserveAspectRatio="xMidYMid slice" className="pointer-events-none absolute inset-0 h-full w-full">
          {countLine && <path d={`M0 ${Math.floor(clip.height * 0.65)}H${clip.width}`} stroke="#22c55e" strokeWidth="2" />}
          {frame.boxes.map(([x1, y1, x2, y2, id, confidence]) => {
            const color = TRACK_COLORS[id % TRACK_COLORS.length];
            const [a, b] = flip(x1, x2);
            return (
              <g key={id} fill={color}>
                <rect x={a} y={y1} width={b - a} height={y2 - y1} stroke={color} strokeWidth={small ? 3 : 2} fill="none" />
                {!small && (
                  <text x={a} y={Math.max(16, y1 - 4)} fontSize="16" paintOrder="stroke" stroke="#000" strokeWidth="3">#{id} · {confidence}%</text>
                )}
              </g>
            );
          })}
        </svg>
      )}
      {failed && <div className="absolute inset-0 grid place-items-center text-xs text-white/70">Video yuklanmadi</div>}
      <div className="absolute top-2 left-2 flex items-center gap-1.5">
        <span className="rounded px-1.5 py-0.5 text-[11px] font-bold" style={{ background: "#F5C518", color: "#412402" }}>
          {index + 1}
        </span>
        <span className="rounded bg-black/65 px-1.5 py-0.5 text-[11px] text-white/90">{label}</span>
      </div>
      <div className="absolute bottom-2 left-2 flex items-center gap-1 rounded bg-black/65 px-1.5 py-0.5 text-[11px] text-white/90">
        <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
        {frame.stats.detected} kishi
      </div>
    </button>
  );
}

export default function CameraView() {
  const [station, setStation] = useState(STATIONS[0]);
  const [vagonIdx, setVagonIdx] = useState(0);
  const [demo, setDemo] = useState<CameraDemo>();
  const [loadError, setLoadError] = useState(false);
  const [liveClock, setLiveClock] = useState(() => new Date());
  const [activeCam, setActiveCam] = useState(0);
  const [focused, setFocused] = useState(false);
  const [time, setTime] = useState(0);
  const [mode, setMode] = useState<"vagon" | "platform">("vagon");
  const isPlatform = mode === "platform";
  const spots = isPlatform ? PLATFORM_SPOTS : CAMERA_SPOTS;

  const cams = demo ? (isPlatform ? platformCameras(demo, station.id) : vagonCameras(demo, station.id, vagonIdx)) : [];
  const activeSrc = cams[activeCam];
  const activeClip = activeSrc && demo?.clips[activeSrc.clipId];
  const stats = activeClip ? frameAt(activeClip.frames, time).stats : EMPTY_STATS;
  const [forecastMin, forecastMax] = alightingForecast(stats);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/camera-demo/analysis.json", { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error("Camera demo unavailable");
        return response.json();
      })
      .then(setDemo)
      .catch(() => { if (!controller.signal.aborted) setLoadError(true); });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const clock = window.setInterval(() => setLiveClock(new Date()), 1000);
    return () => window.clearInterval(clock);
  }, []);

  const resetCams = () => {
    setActiveCam(0);
    setFocused(false);
    setTime(0);
  };

  const selectMode = (m: "vagon" | "platform") => {
    if (m === mode) return;
    setMode(m);
    setVagonIdx(0);
    resetCams();
  };

  const selectStation = (s: Station) => {
    if (s.id === station.id && vagonIdx === 0) return;
    setStation(s);
    setVagonIdx(0);
    resetCams();
  };

  const selectCam = (k: number) => {
    setActiveCam(k);
    setFocused(true);
  };

  const occPct = Math.min(100, Math.round((stats.detected / 40) * 100));
  const occColor = stats.detected > 30 ? "#E03A3A" : stats.detected > 15 ? "#F2A30F" : "#2E9E4F";
  const occLabel = stats.detected > 30 ? "Gavjum" : stats.detected > 15 ? "O'rtacha" : isPlatform ? "Kam" : "Bo'sh";

  const thumbs = cams.map((_, k) => k).filter((k) => k !== activeCam);
  const cellStyle = (k: number): CSSProperties => {
    if (!focused) return {};
    if (k === activeCam) return { gridColumn: "1 / -1", gridRow: 2 };
    return { gridColumn: thumbs.indexOf(k) + 1, gridRow: 1 };
  };

  return (
    <div className="h-full flex flex-col gap-0 overflow-hidden" style={{ background: C.page, color: C.text }}>
      {/* Top bar */}
      <div className="flex items-center justify-between flex-wrap gap-2 px-5 py-3" style={{ borderBottom: `1px solid ${C.line}`, background: C.panel }}>
        <div className="flex items-center gap-3">
          <h1 className="text-base font-bold" style={{ color: C.text }}>AI kamera</h1>
          <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full" style={{ background: "#FCEBEB" }}>
            <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: "#E03A3A" }} />
            <span className="text-[11px] font-semibold" style={{ color: C.red }}>Jonli</span>
          </div>
        </div>
        <span className="text-[11px]" style={{ color: C.faint }}>YOLO v11 bosh aniqlash</span>
      </div>

      <div className="flex-1 flex min-h-0">
        {/* Left — station + vagon selector */}
        <div className="w-48 shrink-0 flex flex-col" style={{ borderRight: `1px solid ${C.line}`, background: C.panel }}>
          <div className="px-2 pt-3 pb-2">
            <div className="grid grid-cols-2 gap-1 rounded-lg p-1" style={{ background: "#EDE7D0" }} role="tablist" aria-label="Kamera turi">
              {([["vagon", "Vagonlar"], ["platform", "Stansiyalar"]] as const).map(([m, label]) => (
                <button
                  key={m}
                  role="tab"
                  aria-selected={mode === m}
                  onClick={() => selectMode(m)}
                  className="rounded-md py-1.5 text-[12px] font-semibold transition-colors"
                  style={mode === m ? { background: C.card, color: C.text, boxShadow: "0 1px 2px rgba(0,0,0,.08)" } : { color: C.muted }}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          <div className="flex-1 overflow-y-auto px-2 space-y-0.5">
            {STATIONS.map((s) => {
              const isActive = s.id === station.id;
              return (
                <div key={s.id}>
                  <button
                    onClick={() => selectStation(s)}
                    className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-[13px] transition-colors"
                    style={isActive ? { background: "#F5C518", color: "#412402", fontWeight: 600 } : { color: C.muted }}
                  >
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: s.color }} />
                    <span className="truncate">{s.name}</span>
                    <span className="text-[10px] ml-auto" style={{ color: isActive ? "#633806" : C.faint }}>{s.line}</span>
                  </button>

                  {isActive && !isPlatform && (
                    <div className="ml-4 mt-1 mb-2 space-y-0.5">
                      {s.vagons.map((v, vi) => (
                        <button
                          key={v.id}
                          onClick={() => {
                            if (vi === vagonIdx) return;
                            setVagonIdx(vi);
                            resetCams();
                          }}
                          className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md text-[12px] transition-colors"
                          style={vi === vagonIdx ? { background: C.text, color: "#FFFFFF", fontWeight: 600 } : { color: C.muted }}
                        >
                          <svg width="12" height="12" viewBox="0 0 12 12" className="shrink-0 opacity-70">
                            <rect x="1" y="2" width="10" height="7" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1" />
                            <line x1="3" y1="10" x2="3" y2="11" stroke="currentColor" strokeWidth="1" strokeLinecap="round" />
                            <line x1="9" y1="10" x2="9" y2="11" stroke="currentColor" strokeWidth="1" strokeLinecap="round" />
                          </svg>
                          <span>{v.label}</span>
                          <span className="ml-auto text-[10px] opacity-70">4 kam.</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Center — camera wall + stats */}
        <div className="flex-1 flex flex-col min-w-0 p-3 gap-3">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="px-2 py-0.5 rounded text-[12px] font-semibold text-white" style={{ background: station.color }}>{station.name}</span>
            <span className="px-2 py-0.5 rounded text-[12px] font-semibold" style={{ background: "#F5C518", color: "#412402" }}>
              {isPlatform ? "Platforma" : station.vagons[vagonIdx].label}
            </span>
            <span className="text-[12px]" style={{ color: C.muted }}>
              {focused
                ? `${activeCam + 1}-kamera · ${spots[activeCam]}`
                : `${cams.length || (isPlatform ? 2 : 4)} ta kamera — kattalashtirish uchun bittasini bosing`}
            </span>
            <span className="ml-auto font-mono text-[11px] tabular-nums" style={{ color: C.muted }}>
              {liveClock.toLocaleDateString("uz-UZ")} · {liveClock.toLocaleTimeString("uz-UZ", { hour12: false })}
            </span>
            {focused && (
              <button
                onClick={() => setFocused(false)}
                className="px-3 py-1 rounded-lg text-[12px] font-semibold"
                style={{ background: C.text, color: "#fff" }}
              >
                ⊞ Hammasi
              </button>
            )}
          </div>

          <div
            className="flex-1 min-h-0 grid gap-2"
            style={
              focused
                ? { gridTemplateColumns: `repeat(${Math.max(1, cams.length - 1)}, minmax(0, 1fr))`, gridTemplateRows: "minmax(0, 24%) minmax(0, 1fr)" }
                : { gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gridTemplateRows: `repeat(${isPlatform ? 1 : 2}, minmax(0, 1fr))` }
            }
          >
            {demo &&
              cams.map((src, k) => (
                <div key={k} className="min-h-0 min-w-0" style={cellStyle(k)}>
                  <CameraFeed
                    src={src}
                    clip={demo.clips[src.clipId]}
                    label={spots[k]}
                    countLine={!isPlatform}
                    index={k}
                    small={focused && k !== activeCam}
                    active={k === activeCam}
                    onSelect={() => selectCam(k)}
                    onTime={k === activeCam ? setTime : undefined}
                  />
                </div>
              ))}
            {!demo && (
              <div role="status" className="col-span-full row-span-full grid place-items-center rounded-lg bg-black text-sm text-white/70">
                {loadError ? "Video yuklanmadi" : "Video yuklanmoqda…"}
              </div>
            )}
          </div>

          {/* Stats bar */}
          {isPlatform ? (
            <div className="h-20 shrink-0 rounded-xl flex items-center justify-center gap-4 px-6" style={{ background: C.card, border: `1px solid ${C.line}` }}>
              <span className="text-[13px] font-semibold" style={{ color: C.muted }}>Platformada hozir</span>
              <span className="text-4xl font-bold tabular-nums" style={{ color: occColor }}>{stats.detected}</span>
              <span className="text-[13px] font-semibold" style={{ color: C.muted }}>kishi</span>
            </div>
          ) : (
          <div className="h-20 shrink-0 rounded-xl flex items-center justify-around px-6" style={{ background: C.card, border: `1px solid ${C.line}` }}>
            <StatBlock value={stats.detected} label="Aniqlangan" accent={C.green} />
            <div className="w-px h-8" style={{ background: C.line }} />
            <StatBlock value={stats.entries} label="Kirganlar" accent={C.blue} />
            <div className="w-px h-8" style={{ background: C.line }} />
            <StatBlock value={stats.exits} label="Chiqqanlar" accent={C.amber} />
            <div className="w-px h-8" style={{ background: C.line }} />
            <StatBlock value={`↓ ${forecastMin}–${forecastMax}`} label="Taxminiy tushish prognozi" accent={C.red} />
          </div>
          )}
        </div>

        {/* Right — detail panel */}
        <div className="w-56 shrink-0 flex flex-col" style={{ borderLeft: `1px solid ${C.line}`, background: C.panel }}>
          <div className="px-4 py-3" style={{ borderBottom: `1px solid ${C.line}` }}>
            <div className="flex items-center gap-2 mb-1">
              <span className="w-2.5 h-2.5 rounded-full" style={{ background: station.color }} />
              <span className="text-[15px] font-bold" style={{ color: C.text }}>{station.name}</span>
            </div>
            <div className="text-[12px]" style={{ color: C.muted }}>
              {station.line} liniyasi · {isPlatform ? "Platforma" : station.vagons[vagonIdx].label}
            </div>
            <div className="text-[12px] mt-0.5 font-semibold" style={{ color: C.text }}>
              {spots[activeCam]}
            </div>
          </div>

          <div className="px-4 py-3 space-y-3">
            <div className="text-[11px] font-semibold" style={{ color: C.faint }}>AI natijalar</div>

            <div className="rounded-lg p-3" style={{ background: "#EAF3DE" }}>
              <div className="text-[11px] mb-1" style={{ color: C.green }}>{isPlatform ? "Platformadagi odamlar" : "Aniqlangan odamlar"}</div>
              <div className="text-3xl font-bold tabular-nums" style={{ color: C.green }}>{stats.detected}</div>
            </div>
            {!isPlatform && (<>

            <div className="rounded-lg p-3" style={{ background: "#FCEBEB" }}>
              <div className="text-[11px] mb-1" style={{ color: C.red }}>Taxminiy tushish prognozi</div>
              <div className="flex items-center gap-2 text-3xl font-bold tabular-nums" style={{ color: C.red }}>
                <span aria-hidden="true" className="text-4xl leading-none">↓</span>
                <span>{forecastMin}–{forecastMax}</span>
              </div>
              <div className="text-[10px] mt-1" style={{ color: "#B04A4A" }}>kishi · harakat tahlili asosida</div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-lg p-2.5" style={{ background: "#E6F1FB" }}>
                <div className="text-[10px] mb-0.5" style={{ color: C.blue }}>Kirish</div>
                <div className="text-xl font-bold tabular-nums" style={{ color: C.blue }}>{stats.entries}</div>
              </div>
              <div className="rounded-lg p-2.5" style={{ background: "#FAEEDA" }}>
                <div className="text-[10px] mb-0.5" style={{ color: C.amber }}>Chiqish</div>
                <div className="text-xl font-bold tabular-nums" style={{ color: C.amber }}>{stats.exits}</div>
              </div>
            </div>
            </>)}
          </div>

          <div className="px-4 py-3 mt-auto" style={{ borderTop: `1px solid ${C.line}` }}>
            <div className="text-[11px] font-semibold mb-2" style={{ color: C.faint }}>{isPlatform ? "Platforma holati" : "Vagon holati"}</div>
            <div className="flex items-center gap-2">
              <div className="flex-1 h-2.5 rounded-full overflow-hidden" style={{ background: "#EDE7D0" }}>
                <div className="h-full rounded-full transition-all duration-700" style={{ width: `${occPct}%`, background: occColor }} />
              </div>
              <span className="text-[12px] font-semibold tabular-nums" style={{ color: C.text }}>{occPct}%</span>
            </div>
            <div className="text-[12px] font-semibold mt-1" style={{ color: occColor }}>
              {occLabel}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
