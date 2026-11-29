"""
Multi-object tracker using supervision's ByteTrack.
Assigns persistent IDs to detected persons across frames.
"""
from __future__ import annotations

from collections import defaultdict, deque
from dataclasses import dataclass, field

import numpy as np

try:
    import supervision as sv
except ImportError:
    sv = None  # type: ignore

from app.cv.detector import Detection


@dataclass
class TrackInfo:
    """Per-track state accumulated over frames."""
    track_id: int
    positions: deque = field(default_factory=lambda: deque(maxlen=60))
    last_bbox: tuple[float, float, float, float] = (0, 0, 0, 0)
    last_center: tuple[float, float] = (0, 0)
    frames_seen: int = 0
    is_active: bool = True


class MultiObjectTracker:
    """Wraps supervision ByteTrack for person tracking."""

    def __init__(self, max_history: int = 60):
        if sv is None:
            raise ImportError("supervision package is required for tracking")
        self.byte_tracker = sv.ByteTrack(
            lost_track_buffer=30,
            track_activation_threshold=0.25,
            minimum_matching_threshold=0.8,
            frame_rate=30,
        )
        self.max_history = max_history
        self.tracks: dict[int, TrackInfo] = {}
        self._frame_count = 0

    def update(self, detections: list[Detection]) -> list[tuple[Detection, int]]:
        """
        Feed new detections, get back (detection, track_id) pairs.
        """
        self._frame_count += 1

        if not detections:
            # Mark all tracks inactive after a gap
            return []

        # Build supervision Detections array
        xyxy = np.array([d.bbox for d in detections], dtype=np.float32)
        confs = np.array([d.confidence for d in detections], dtype=np.float32)

        sv_dets = sv.Detections(
            xyxy=xyxy,
            confidence=confs,
        )

        # Run ByteTrack
        tracked = self.byte_tracker.update_with_detections(sv_dets)

        results: list[tuple[Detection, int]] = []
        active_ids = set()

        for i in range(len(tracked)):
            if tracked.tracker_id is None:
                continue
            tid = int(tracked.tracker_id[i])
            active_ids.add(tid)

            # Find matching detection by bbox overlap
            tx1, ty1, tx2, ty2 = tracked.xyxy[i]
            center = ((tx1 + tx2) / 2, (ty1 + ty2) / 2)

            # Create or update TrackInfo
            if tid not in self.tracks:
                self.tracks[tid] = TrackInfo(track_id=tid)
            info = self.tracks[tid]
            info.positions.append(center)
            info.last_bbox = (float(tx1), float(ty1), float(tx2), float(ty2))
            info.last_center = center
            info.frames_seen += 1
            info.is_active = True

            # Build detection with tracked bbox
            det = Detection(
                bbox=info.last_bbox,
                confidence=float(tracked.confidence[i]) if tracked.confidence is not None else 0.0,
                class_id=0,
                center=center,
            )
            results.append((det, tid))

        # Mark disappeared tracks
        for tid, info in self.tracks.items():
            if tid not in active_ids:
                info.is_active = False

        return results

    def get_track(self, track_id: int) -> TrackInfo | None:
        return self.tracks.get(track_id)

    def get_active_count(self) -> int:
        return sum(1 for t in self.tracks.values() if t.is_active)

    def reset(self):
        self.tracks.clear()
        self.byte_tracker = sv.ByteTrack(
            lost_track_buffer=30,
            track_activation_threshold=0.25,
            minimum_matching_threshold=0.8,
            frame_rate=30,
        )
        self._frame_count = 0
