"""
Simple IoU-based multi-object tracker.
Assigns persistent IDs to detected persons across frames.
No external tracking library required.
"""
from __future__ import annotations

from collections import deque
from dataclasses import dataclass, field

import numpy as np

from app.cv.detector import Detection


@dataclass
class TrackInfo:
    """Per-track state accumulated over frames."""
    track_id: int
    positions: deque = field(default_factory=lambda: deque(maxlen=60))
    last_bbox: tuple[float, float, float, float] = (0, 0, 0, 0)
    last_center: tuple[float, float] = (0, 0)
    frames_seen: int = 0
    frames_missed: int = 0
    is_active: bool = True


def _iou(a: tuple[float, ...], b: tuple[float, ...]) -> float:
    """Intersection over Union of two (x1,y1,x2,y2) boxes."""
    x1 = max(a[0], b[0])
    y1 = max(a[1], b[1])
    x2 = min(a[2], b[2])
    y2 = min(a[3], b[3])
    inter = max(0, x2 - x1) * max(0, y2 - y1)
    area_a = (a[2] - a[0]) * (a[3] - a[1])
    area_b = (b[2] - b[0]) * (b[3] - b[1])
    union = area_a + area_b - inter
    return inter / union if union > 0 else 0.0


class MultiObjectTracker:
    """IoU-based nearest-neighbor tracker."""

    def __init__(self, max_history: int = 60, iou_threshold: float = 0.25,
                 max_missed: int = 30):
        self.max_history = max_history
        self.iou_threshold = iou_threshold
        self.max_missed = max_missed
        self.tracks: dict[int, TrackInfo] = {}
        self._next_id = 1
        self._frame_count = 0

    def update(self, detections: list[Detection]) -> list[tuple[Detection, int]]:
        """
        Feed new detections, get back (detection, track_id) pairs.
        Uses greedy IoU matching.
        """
        self._frame_count += 1

        if not detections:
            # Increment missed count for all active tracks
            for info in self.tracks.values():
                if info.is_active:
                    info.frames_missed += 1
                    if info.frames_missed > self.max_missed:
                        info.is_active = False
            return []

        # Greedy IoU matching: match detections to existing tracks
        active_tracks = [(tid, info) for tid, info in self.tracks.items() if info.is_active]
        matched_dets: set[int] = set()
        matched_tracks: set[int] = set()
        results: list[tuple[Detection, int]] = []

        if active_tracks:
            # Build IoU matrix
            for di, det in enumerate(detections):
                best_iou = 0.0
                best_tid = -1
                for tid, info in active_tracks:
                    if tid in matched_tracks:
                        continue
                    score = _iou(det.bbox, info.last_bbox)
                    if score > best_iou:
                        best_iou = score
                        best_tid = tid

                if best_iou >= self.iou_threshold and best_tid >= 0:
                    matched_dets.add(di)
                    matched_tracks.add(best_tid)

                    info = self.tracks[best_tid]
                    info.positions.append(det.center)
                    info.last_bbox = det.bbox
                    info.last_center = det.center
                    info.frames_seen += 1
                    info.frames_missed = 0
                    info.is_active = True
                    results.append((det, best_tid))

        # Create new tracks for unmatched detections
        for di, det in enumerate(detections):
            if di in matched_dets:
                continue
            tid = self._next_id
            self._next_id += 1
            info = TrackInfo(track_id=tid)
            info.positions.append(det.center)
            info.last_bbox = det.bbox
            info.last_center = det.center
            info.frames_seen = 1
            self.tracks[tid] = info
            results.append((det, tid))

        # Update unmatched tracks
        for tid, info in active_tracks:
            if tid not in matched_tracks:
                info.frames_missed += 1
                if info.frames_missed > self.max_missed:
                    info.is_active = False

        return results

    def get_track(self, track_id: int) -> TrackInfo | None:
        return self.tracks.get(track_id)

    def get_active_count(self) -> int:
        return sum(1 for t in self.tracks.values() if t.is_active)

    def reset(self):
        self.tracks.clear()
        self._next_id = 1
        self._frame_count = 0
