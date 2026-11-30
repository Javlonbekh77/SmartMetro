import { useState, useEffect, useRef } from "react";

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
      <span className="text-[10px] text-white/30 mt-0.5">{label}</span>
    </div>
  );
}

export default function CameraView() {
  const [station, setStation] = useState(STATIONS[0]);
  const [vagonIdx, setVagonIdx] = useState(0);
  const [demo, setDemo] = useState<CameraDemo>();
  const [time, setTime] = useState(0);
  const [loadError, setLoadError] = useState(false);
  const [videoError, setVideoError] = useState(false);
  const [liveClock, setLiveClock] = useState(() => new Date());
  const videoRef = useRef<HTMLVideoElement>(null);
  const clipId = demo?.stations[station.id]?.[vagonIdx];
  const clip = clipId ? demo?.clips[clipId] : undefined;
  const frame = clip && frameAt(clip.frames, time);
  const stats = frame?.stats ?? EMPTY_STATS;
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
    const video = videoRef.current;
    if (!video?.requestVideoFrameCallback) return;
    let callbackId: number;
    const updateFrame: VideoFrameRequestCallback = (_, metadata) => {
      setTime(metadata.mediaTime);
      callbackId = video.requestVideoFrameCallback(updateFrame);
    };
    callbackId = video.requestVideoFrameCallback(updateFrame);
    return () => video.cancelVideoFrameCallback(callbackId);
  }, [clipId, station.id, vagonIdx]);

  useEffect(() => {
    const clock = window.setInterval(() => setLiveClock(new Date()), 1000);
    return () => window.clearInterval(clock);
  }, []);

  const startLivePlayback = (video: HTMLVideoElement) => {
    video.playbackRate = LIVE_PLAYBACK_RATE;
    video.defaultPlaybackRate = LIVE_PLAYBACK_RATE;
    if (video.duration > 0) {
      video.currentTime = ((Date.now() / 1000) * LIVE_PLAYBACK_RATE) % video.duration;
    }
    void video.play().catch(() => {});
  };

  const selectStation = (s: Station) => {
    if (s.id === station.id && vagonIdx === 0) return;
    setStation(s);
    setVagonIdx(0);
    setTime(0);
    setVideoError(false);
  };

  return (
    <div className="h-full flex flex-col gap-0 overflow-hidden">
      {/* Top bar */}
      <div className="flex items-center justify-between px-5 py-3 border-b border-white/[.04]">
        <div className="flex items-center gap-3">
          <h1 className="text-[15px] font-semibold text-white/90 tracking-tight">AI Kamera</h1>
          <div className="flex items-center gap-1.5 bg-red-500/8 px-2 py-0.5 rounded-full">
            <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
            <span className="text-red-400 text-[10px] font-semibold">LIVE</span>
          </div>
        </div>
        <span className="text-[10px] text-white/15 tracking-wide">YOLO v11 · HEAD DETECT · SMART METRO AI</span>
      </div>

      <div className="flex-1 flex min-h-0">
        {/* Left — station + vagon selector */}
        <div className="w-48 shrink-0 border-r border-white/[.04] flex flex-col">
          <div className="px-3 pt-3 pb-2">
            <span className="text-[9px] text-white/20 uppercase tracking-widest">Stansiyalar</span>
          </div>
          <div className="flex-1 overflow-y-auto px-2 space-y-0.5">
            {STATIONS.map((s) => {
              const isActive = s.id === station.id;
              return (
                <div key={s.id}>
                  <button
                    onClick={() => selectStation(s)}
                    className={`w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-[12px] transition-all ${
                      isActive
                        ? "bg-white/[.05] text-white/90"
                        : "text-white/30 hover:text-white/50 hover:bg-white/[.02]"
                    }`}
                  >
                    <span className="w-2 h-2 rounded-full shrink-0" style={{ background: s.color }} />
                    <span className="truncate">{s.name}</span>
                    <span className="text-[9px] text-white/15 ml-auto">{s.line}</span>
                  </button>

                  {/* Vagons */}
                  {isActive && (
                    <div className="ml-4 mt-1 mb-2 space-y-0.5">
                      {s.vagons.map((v, vi) => (
                        <button
                          key={v.id}
                          onClick={() => {
                            if (vi === vagonIdx) return;
                            setVagonIdx(vi);
                            setTime(0);
                            setVideoError(false);
                          }}
                          className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md text-[11px] transition-all ${
                            vi === vagonIdx
                              ? "text-white/80 bg-white/[.04]"
                              : "text-white/20 hover:text-white/40 hover:bg-white/[.02]"
                          }`}
                        >
                          <svg width="12" height="12" viewBox="0 0 12 12" className="shrink-0 opacity-40">
                            <rect x="1" y="2" width="10" height="7" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1" />
                            <line x1="3" y1="10" x2="3" y2="11" stroke="currentColor" strokeWidth="1" strokeLinecap="round" />
                            <line x1="9" y1="10" x2="9" y2="11" stroke="currentColor" strokeWidth="1" strokeLinecap="round" />
                          </svg>
                          <span>{v.label}</span>
                          {vi === vagonIdx && (
                            <span className="ml-auto w-1 h-1 rounded-full" style={{ background: s.color }} />
                          )}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Center — video + stats */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Video feed */}
          <div className="flex-1 relative bg-black min-h-0">
            {clip && clipId && (
              <>
                <video
                  key={`${station.id}-${vagonIdx}`}
                  ref={videoRef}
                  src={`/camera-demo/${clipId}.mp4`}
                  poster={`/camera-demo/${clipId}.webp`}
                  aria-label={`${station.name} Vagon ${vagonIdx + 1}`}
                  className="h-full w-full object-contain"
                  autoPlay muted loop playsInline preload="auto"
                  disablePictureInPicture
                  controlsList="nodownload noplaybackrate nofullscreen"
                  onLoadedMetadata={({ currentTarget }) => startLivePlayback(currentTarget)}
                  onPlay={({ currentTarget }) => {
                    currentTarget.playbackRate = LIVE_PLAYBACK_RATE;
                  }}
                  onPause={({ currentTarget }) => {
                    void currentTarget.play().catch(() => {});
                  }}
                  onContextMenu={(event) => event.preventDefault()}
                  onError={() => setVideoError(true)}
                  onTimeUpdate={({ currentTarget }) => {
                    if (!currentTarget.requestVideoFrameCallback) setTime(currentTarget.currentTime);
                  }}
                />
                {frame && !videoError && (
                  <svg aria-hidden="true" viewBox={`0 0 ${clip.width} ${clip.height}`} className="pointer-events-none absolute inset-0 h-full w-full">
                    <path d={`M0 ${Math.floor(clip.height * 0.65)}H${clip.width}`} stroke="#22c55e" strokeWidth="2" />
                    {frame.boxes.map(([x1, y1, x2, y2, id, confidence]) => {
                      const color = TRACK_COLORS[id % TRACK_COLORS.length];
                      return (
                        <g key={id} fill={color}>
                          <rect x={x1} y={y1} width={x2 - x1} height={y2 - y1} stroke={color} strokeWidth="2" fill="none" />
                          <text x={x1} y={Math.max(16, y1 - 4)} fontSize="16" paintOrder="stroke" stroke="#000" strokeWidth="3">#{id} · {confidence}%</text>
                        </g>
                      );
                    })}
                  </svg>
                )}
              </>
            )}
            {(!clip || videoError) && (
              <div role="status" className="absolute inset-0 grid place-items-center text-sm text-white/70">
                {loadError || videoError ? "Video yuklanmadi" : "Video yuklanmoqda…"}
              </div>
            )}

            {/* Top-left badge */}
            <div className="absolute top-3 left-3 flex items-center gap-1.5">
              <div className="px-2 py-0.5 rounded text-[10px] font-semibold text-white" style={{ background: station.color }}>
                {station.name}
              </div>
              <div className="px-2 py-0.5 rounded bg-black/70 text-[10px] text-white/60">
                {station.vagons[vagonIdx].label}
              </div>
            </div>
            <div className="absolute top-3 right-3 rounded bg-black/65 px-2 py-1 font-mono text-[10px] tabular-nums text-white/75">
              {liveClock.toLocaleDateString("uz-UZ")} · {liveClock.toLocaleTimeString("uz-UZ", { hour12: false })}
            </div>

          </div>

          {/* Stats bar */}
          <div className="h-20 shrink-0 border-t border-white/[.04] bg-[#060d18] flex items-center justify-around px-6">
            <StatBlock value={stats.detected} label="Aniqlangan" accent="#10b981" />
            <div className="w-px h-8 bg-white/[.06]" />
            <StatBlock value={stats.entries} label="Kirganlar" accent="#22d3ee" />
            <div className="w-px h-8 bg-white/[.06]" />
            <StatBlock value={stats.exits} label="Chiqqanlar" accent="#f59e0b" />
            <div className="w-px h-8 bg-white/[.06]" />
            <StatBlock value={`↓ ${forecastMin}–${forecastMax}`} label="Taxminiy tushish prognozi" accent="#f87171" />
          </div>
        </div>

        {/* Right — detail panel */}
        <div className="w-56 shrink-0 border-l border-white/[.04] flex flex-col bg-[#060d18]/50">
          <div className="px-4 pt-4 pb-3 border-b border-white/[.04]">
            <span className="text-[9px] text-white/20 uppercase tracking-widest">Tafsilotlar</span>
          </div>

          {/* Station info */}
          <div className="px-4 py-3 border-b border-white/[.04]">
            <div className="flex items-center gap-2 mb-2">
              <span className="w-2.5 h-2.5 rounded-full" style={{ background: station.color }} />
              <span className="text-[13px] font-medium text-white/80">{station.name}</span>
            </div>
            <div className="text-[11px] text-white/25">
              {station.line} liniyasi · {station.vagons[vagonIdx].label}
            </div>
          </div>

          {/* AI Detection stats */}
          <div className="px-4 py-3 space-y-3">
            <div className="text-[9px] text-white/20 uppercase tracking-widest mb-2">AI Natijalar</div>

            <div className="rounded-lg bg-emerald-500/[.06] border border-emerald-500/10 p-3">
              <div className="text-[10px] text-emerald-400/60 mb-1">Aniqlangan odamlar</div>
              <div className="text-3xl font-bold tabular-nums text-emerald-400">{stats.detected}</div>
            </div>

            <div className="rounded-lg bg-red-500/[.07] border border-red-400/15 p-3">
              <div className="text-[10px] text-red-300/65 mb-1">Taxminiy tushish prognozi</div>
              <div className="flex items-center gap-2 text-3xl font-bold tabular-nums text-red-300">
                <span aria-hidden="true" className="text-4xl leading-none">↓</span>
                <span>{forecastMin}–{forecastMax}</span>
              </div>
              <div className="text-[9px] text-red-300/35 mt-1">kishi · harakat tahlili asosida</div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-lg bg-cyan-500/[.06] border border-cyan-500/10 p-2.5">
                <div className="text-[9px] text-cyan-400/50 mb-0.5">Kirish</div>
                <div className="text-xl font-bold tabular-nums text-cyan-400">{stats.entries}</div>
              </div>
              <div className="rounded-lg bg-amber-500/[.06] border border-amber-500/10 p-2.5">
                <div className="text-[9px] text-amber-400/50 mb-0.5">Chiqish</div>
                <div className="text-xl font-bold tabular-nums text-amber-400">{stats.exits}</div>
              </div>
            </div>
          </div>

          {/* Vagon occupancy estimate */}
          <div className="px-4 py-3 border-t border-white/[.04] mt-auto">
            <div className="text-[9px] text-white/20 uppercase tracking-widest mb-2">Vagon holati</div>
            <div className="flex items-center gap-2">
              <div className="flex-1 h-2 rounded-full bg-white/[.04] overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-700"
                  style={{
                    width: `${Math.min(100, Math.round((stats.detected / 40) * 100))}%`,
                    background: stats.detected > 30 ? "#ef4444" : stats.detected > 15 ? "#eab308" : "#10b981",
                  }}
                />
              </div>
              <span className="text-[10px] tabular-nums text-white/30">
                {Math.min(100, Math.round((stats.detected / 40) * 100))}%
              </span>
            </div>
            <div className="text-[9px] text-white/15 mt-1">
              {stats.detected > 30 ? "Gavjum" : stats.detected > 15 ? "O'rtacha" : "Bo'sh"}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
