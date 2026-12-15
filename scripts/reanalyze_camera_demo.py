"""Re-run the static camera demo analysis with a pose model for face-accurate boxes.

The live backend keeps the fast nano detector; this offline pass uses a larger
pose model so every visible face gets its own box in the demo clips.

Usage: PYTHONPATH=backend:shared:scripts .venv/bin/python scripts/reanalyze_camera_demo.py [clip ...]
"""
import json
import sys
import time

import cv2
import numpy as np
import torch
from ultralytics import YOLO

from app.cv.detector import Detection
from build_camera_demo import OUTPUT, analyze_video

MODEL = "yolo11m-pose.pt"
FACE_POINTS = slice(0, 5)  # nose, eyes, ears
POINT_CONF = 0.35


class PoseHeadDetector:
    def __init__(self, conf=0.25, imgsz=1280):
        self.model = YOLO(MODEL)
        self.conf = conf
        self.imgsz = imgsz
        self.device = "mps" if torch.backends.mps.is_available() else "cpu"

    def detect(self, frame: np.ndarray) -> tuple[list[Detection], float]:
        start = time.perf_counter()
        result = self.model.predict(
            frame, conf=self.conf, iou=0.5, imgsz=self.imgsz,
            device=self.device, verbose=False, max_det=150,
        )[0]
        detections = []
        if result.keypoints is None:
            return detections, 0.0
        boxes = result.boxes.xyxy.cpu().numpy()
        confs = result.boxes.conf.cpu().numpy()
        kpts = result.keypoints.data.cpu().numpy()
        for (x1, y1, x2, y2), score, points in zip(boxes, confs, kpts):
            box = head_box(points, x1, y1, x2, y2)
            if score < 0.4 and box[2] - box[0] < 24:
                continue
            cx, cy = (box[0] + box[2]) / 2, (box[1] + box[3]) / 2
            detections.append(Detection(bbox=box, confidence=float(score), class_id=0, center=(cx, cy)))
        return detections, (time.perf_counter() - start) * 1000


def head_box(points: np.ndarray, x1, y1, x2, y2):
    width = x2 - x1
    face = points[FACE_POINTS]
    visible = face[face[:, 2] >= POINT_CONF]
    left, right = points[5], points[6]
    shoulders = min(left[2], right[2]) >= POINT_CONF
    shoulder_w = abs(left[0] - right[0]) if shoulders else 0.0

    if len(visible) >= 2:
        xs, ys = visible[:, 0], visible[:, 1]
        span = max(xs.max() - xs.min(), ys.max() - ys.min())
        size = max(span * 1.9, shoulder_w * 0.5, 14.0)
        size = min(size, shoulder_w * 0.7 if shoulder_w > 8 else width * 0.6)
        cx, cy = float(xs.mean()), float(ys.mean()) - size * 0.08
        return (cx - size / 2, cy - size * 0.6, cx + size / 2, cy + size * 0.55)
    if shoulders and shoulder_w > 8:
        # Face turned away: the head sits centred just above the shoulder line.
        size = shoulder_w * 0.6
        cx = float(left[0] + right[0]) / 2
        bottom = float(min(left[1], right[1])) - size * 0.1
        if len(visible):
            cx = float(visible[0, 0])
        return (cx - size / 2, bottom - size * 1.15, cx + size / 2, bottom)
    size = max(min(width * 0.35, (y2 - y1) * 0.16), 14.0)
    cx = (x1 + x2) / 2
    return (cx - size / 2, float(y1), cx + size / 2, float(y1) + size * 1.15)


def main(only: list[str]) -> None:
    detector = PoseHeadDetector()
    print(f"device: {detector.device}", flush=True)
    path = OUTPUT / "analysis.json"
    data = json.loads(path.read_text(encoding="utf-8"))
    for name in sorted(data["clips"]):
        if only and name not in only:
            continue
        started = time.perf_counter()
        data["clips"][name] = analyze_video(OUTPUT / f"{name}.mp4", detector)
        frames = data["clips"][name]["frames"]
        counts = [f["stats"]["detected"] for f in frames]
        print(f"{name}: {len(frames)} frames, {min(counts)}-{max(counts)} people, {time.perf_counter() - started:.0f}s", flush=True)
        path.write_text(json.dumps(data, separators=(",", ":"), sort_keys=True), encoding="utf-8")


if __name__ == "__main__":
    cv2.setNumThreads(4)
    main(sys.argv[1:])
