"""Generate static camera demo assets using the backend's YOLO analysis."""
import json
from pathlib import Path
import shutil

import cv2
import torch

from app.api.video_stream import STATION_VIDEOS, _get_detector, _resolve_video, analyze_frame
from app.counting.line_counter import LineCounter, LineDef
from app.tracking.tracker import MultiObjectTracker

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "frontend" / "public" / "camera-demo"
SAMPLE_RATE = 8


def analyze_video(path, detector):
    tracker = MultiObjectTracker(iou_threshold=0.15, max_missed=15)
    capture = cv2.VideoCapture(str(path))
    try:
        fps = capture.get(cv2.CAP_PROP_FPS)
        width = int(capture.get(cv2.CAP_PROP_FRAME_WIDTH))
        height = int(capture.get(cv2.CAP_PROP_FRAME_HEIGHT))
        if not capture.isOpened() or fps <= 0 or min(width, height) <= 0:
            raise ValueError(f"Cannot read {path.name}")

        line_y = int(height * 0.65)
        counter = LineCounter(LineDef(0, line_y, width, line_y))
        frames = []
        index = 0
        while capture.grab():
            time = index / fps
            index += 1
            if time < len(frames) / SAMPLE_RATE:
                continue
            ok, frame = capture.retrieve()
            if not ok:
                break
            tracked, stats = analyze_frame(frame, detector, tracker, counter, line_y)
            boxes = [
                [*map(round, detection.bbox), track_id, round(detection.confidence * 100)]
                for detection, track_id in tracked
            ]
            frames.append({"time": round(time, 4), "stats": stats, "boxes": boxes})
        if not frames:
            raise ValueError(f"No decodable frames in {path.name}")
        return {"width": width, "height": height, "frames": frames}
    finally:
        capture.release()


def main():
    torch.set_num_threads(4)
    detector = _get_detector()
    if detector.model is None:
        raise RuntimeError("YOLO model could not be loaded")

    OUTPUT.mkdir(parents=True, exist_ok=True)
    tracks = {}
    clips = {}
    for station in sorted(STATION_VIDEOS.keys() - {"default"}):
        tracks[station] = []
        for vagon in range(1, 6):
            path = Path(_resolve_video(station, vagon))
            # The bundled metro_station clip is truncated. Use the same station's playable feed.
            if path.name == "metro_station.mp4":
                path = Path(STATION_VIDEOS[station])
            tracks[station].append(path.stem)
            if path.stem not in clips:
                analysis = analyze_video(path, detector)
                shutil.copyfile(path, OUTPUT / path.name)
                clips[path.stem] = analysis
                print(f"{path.name}: {len(analysis['frames'])} analyzed frames", flush=True)

    (OUTPUT / "analysis.json").write_text(
        json.dumps({"stations": tracks, "clips": clips}, separators=(",", ":"), sort_keys=True),
        encoding="utf-8",
    )


if __name__ == "__main__":
    main()
