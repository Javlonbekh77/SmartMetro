"""MJPEG video streams with YOLO detection overlays for multiple stations."""
from __future__ import annotations

import time
import cv2
import numpy as np
from fastapi import APIRouter
from fastapi.responses import StreamingResponse

from app.cv.detector import PersonDetector
from app.tracking.tracker import MultiObjectTracker
from app.counting.line_counter import LineCounter, LineDef
from app.config import DEFAULT_MODEL, DEFAULT_CONFIDENCE, DEFAULT_IOU

router = APIRouter(prefix="/api/video", tags=["video"])

_detector: PersonDetector | None = None

import pathlib
_PROJECT_ROOT = pathlib.Path(__file__).resolve().parents[3]
_VIDEOS = _PROJECT_ROOT / "test_videos"

STATION_VIDEOS = {
    "chorsu": str(_VIDEOS / "station_chorsu.mp4"),
    "tinchlik": str(_VIDEOS / "station_tinchlik.mp4"),
    "paxtakor": str(_VIDEOS / "station_paxtakor.mp4"),
    "mustaqillik": str(_VIDEOS / "station_mustaqillik.mp4"),
    "default": str(_VIDEOS / "metro_passengers.mp4"),
}

_ALL_VIDEOS = [
    str(_VIDEOS / "station_chorsu.mp4"),
    str(_VIDEOS / "station_tinchlik.mp4"),
    str(_VIDEOS / "metro_passengers.mp4"),
    str(_VIDEOS / "station_paxtakor.mp4"),
    str(_VIDEOS / "station_mustaqillik.mp4"),
    str(_VIDEOS / "metro_crowd.mp4"),
    str(_VIDEOS / "metro_station.mp4"),
]


def _resolve_video(station: str, vagon: int) -> str:
    base = STATION_VIDEOS.get(station, STATION_VIDEOS["default"])
    if vagon <= 1:
        return base
    idx = (list(STATION_VIDEOS.keys()).index(station) * 5 + vagon) % len(_ALL_VIDEOS)
    return _ALL_VIDEOS[idx]

COLORS = [
    (0, 255, 128), (255, 180, 0), (128, 0, 255), (0, 200, 255),
    (255, 0, 128), (128, 255, 0), (255, 255, 0), (0, 128, 255),
    (200, 100, 255), (100, 255, 200),
]

def _get_detector() -> PersonDetector:
    global _detector
    if _detector is None:
        _detector = PersonDetector(
            model_path=DEFAULT_MODEL,
            confidence=DEFAULT_CONFIDENCE,
            iou_nms=DEFAULT_IOU,
            imgsz=960,
        )
    return _detector


def _draw_overlays(frame: np.ndarray, tracked: list, tracker: MultiObjectTracker,
                   entries: int, exits: int, approaching: int, station: str) -> np.ndarray:
    h, w = frame.shape[:2]
    overlay = frame.copy()

    line_y = int(h * 0.65)
    cv2.line(overlay, (0, line_y), (w, line_y), (0, 255, 0), 1)

    for det, track_id in tracked:
        x1, y1, x2, y2 = [int(v) for v in det.bbox]
        color = COLORS[track_id % len(COLORS)]

        cv2.rectangle(overlay, (x1, y1), (x2, y2), color, 2)

        label = f"#{track_id}"
        (tw, th), _ = cv2.getTextSize(label, cv2.FONT_HERSHEY_SIMPLEX, 0.38, 1)
        cv2.rectangle(overlay, (x1, y1 - th - 4), (x1 + tw + 4, y1), color, -1)
        cv2.putText(overlay, label, (x1 + 2, y1 - 2),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.38, (0, 0, 0), 1)

        conf_text = f"{det.confidence:.0%}"
        cv2.putText(overlay, conf_text, (x1, y2 + 12),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.3, color, 1)

        cx, cy = int(det.center[0]), int(det.center[1])
        cv2.circle(overlay, (cx, cy), 2, (255, 255, 255), -1)

    active = tracker.get_active_count()

    panel_w, panel_h = 240, 110
    pts = np.array([
        [w - panel_w - 10, 5],
        [w - 5, 5],
        [w - 5, panel_h + 5],
        [w - panel_w - 10, panel_h + 5],
    ])
    cv2.fillPoly(overlay, [pts], (10, 10, 10))
    cv2.polylines(overlay, [pts], True, (0, 220, 120), 1)

    y0 = 24
    cv2.putText(overlay, "SMART METRO AI", (w - panel_w - 2, y0),
                cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 220, 120), 1)
    cv2.putText(overlay, f"Aniqlangan: {active}", (w - panel_w - 2, y0 + 22),
                cv2.FONT_HERSHEY_SIMPLEX, 0.45, (255, 255, 255), 1)
    cv2.putText(overlay, f"Kirish: {entries}  |  Chiqish: {exits}", (w - panel_w - 2, y0 + 44),
                cv2.FONT_HERSHEY_SIMPLEX, 0.38, (180, 200, 180), 1)
    cv2.putText(overlay, f"Tushishga harakat: ~{approaching}", (w - panel_w - 2, y0 + 66),
                cv2.FONT_HERSHEY_SIMPLEX, 0.42, (0, 200, 255), 1)
    cv2.putText(overlay, f"Head detect | IoU track", (w - panel_w - 2, y0 + 84),
                cv2.FONT_HERSHEY_SIMPLEX, 0.3, (100, 100, 100), 1)

    cv2.putText(overlay, station.upper(), (10, h - 15),
                cv2.FONT_HERSHEY_SIMPLEX, 0.55, (0, 220, 120), 2)

    cv2.circle(overlay, (22, 22), 7, (0, 0, 255), -1)
    cv2.putText(overlay, "REC", (34, 27), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 0, 255), 2)

    count_text = f"{active} odam"
    (tw2, _), _ = cv2.getTextSize(count_text, cv2.FONT_HERSHEY_SIMPLEX, 0.6, 2)
    cv2.putText(overlay, count_text, (10, h - 40),
                cv2.FONT_HERSHEY_SIMPLEX, 0.6, (255, 255, 255), 2)

    return overlay


_stream_stats: dict[str, dict] = {}


def analyze_frame(frame, detector, tracker, counter, line_y):
    detections, _ = detector.detect(frame)
    tracked = tracker.update(detections)
    active_tracks = {tid: tracker.tracks[tid] for _, tid in tracked}
    counter.update([(t, 0) for t in active_tracks.values()])

    approaching = 0
    for _, tid in tracked:
        info = tracker.get_track(tid)
        if info and len(info.positions) >= 3:
            recent = list(info.positions)[-3:]
            dy = recent[-1][1] - recent[0][1]
            if dy > 2 and recent[-1][1] > line_y * 0.7:
                approaching += 1

    stats = {
        "detected": tracker.get_active_count(),
        "entries": counter.total_in,
        "exits": counter.total_out,
        "approaching": approaching,
    }

    return tracked, stats


def _generate_frames(station: str, vagon: int = 1):
    video_path = _resolve_video(station, vagon)
    detector = _get_detector()
    tracker = MultiObjectTracker(iou_threshold=0.15, max_missed=15)
    cap = cv2.VideoCapture(video_path)
    if not cap.isOpened():
        return

    w = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    h = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    line_y = int(h * 0.65)
    counter = LineCounter(LineDef(0, line_y, w, line_y))

    while True:
        ok, frame = cap.read()
        if not ok:
            cap.set(cv2.CAP_PROP_POS_FRAMES, 0)
            tracker.reset()
            counter.reset()
            ok, frame = cap.read()
            if not ok:
                break

        tracked, stats = analyze_frame(frame, detector, tracker, counter, line_y)
        _stream_stats[station] = stats
        approaching = stats["approaching"]

        overlay = _draw_overlays(frame, tracked, tracker,
                                 counter.total_in, counter.total_out,
                                 approaching, station)

        _, jpeg = cv2.imencode(".jpg", overlay, [cv2.IMWRITE_JPEG_QUALITY, 70])
        yield (b"--frame\r\n"
               b"Content-Type: image/jpeg\r\n\r\n" + jpeg.tobytes() + b"\r\n")
        time.sleep(1 / 12)

    cap.release()


@router.get("/feed")
def video_feed(station: str = "default", vagon: int = 1):
    return StreamingResponse(
        _generate_frames(station, vagon),
        media_type="multipart/x-mixed-replace; boundary=frame",
    )


@router.get("/stats")
def stream_stats(station: str = "default"):
    return _stream_stats.get(station, {
        "detected": 0, "entries": 0, "exits": 0, "approaching": 0,
    })


@router.get("/stations")
def list_stations():
    return [
        {"id": "chorsu", "name": "Chorsu", "line": "Chilonzor"},
        {"id": "tinchlik", "name": "Tinchlik", "line": "O'zbekiston"},
        {"id": "paxtakor", "name": "Paxtakor", "line": "Chilonzor"},
        {"id": "mustaqillik", "name": "Mustaqillik maydoni", "line": "O'zbekiston"},
    ]
