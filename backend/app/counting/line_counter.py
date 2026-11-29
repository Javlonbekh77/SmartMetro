"""
Line-crossing counter for entry/exit counting.
Uses a virtual line defined by two points.
Tracks which direction each person crossed.
"""
from __future__ import annotations

from dataclasses import dataclass, field
from enum import Enum

from app.tracking.tracker import TrackInfo


class CrossingDirection(str, Enum):
    IN = "IN"
    OUT = "OUT"


@dataclass
class LineDef:
    """Virtual counting line defined by two endpoints."""
    x1: float
    y1: float
    x2: float
    y2: float

    @property
    def midpoint(self) -> tuple[float, float]:
        return ((self.x1 + self.x2) / 2, (self.y1 + self.y2) / 2)


@dataclass
class CrossingEvent:
    track_id: int
    direction: CrossingDirection
    frame_number: int
    position: tuple[float, float]


class LineCounter:
    """
    Counts people crossing a virtual line.

    The line divides the frame. We track which side each person is on
    and register a crossing when they switch sides.

    'in_direction' specifies which side-transition counts as IN.
    Convention: positive cross product = IN, negative = OUT.
    Flip with flip_direction=True.
    """

    def __init__(self, line: LineDef, flip_direction: bool = False,
                 cooldown_frames: int = 15):
        self.line = line
        self.flip = flip_direction
        self.cooldown_frames = cooldown_frames

        self.total_in = 0
        self.total_out = 0
        self.initial_occupancy = 0

        # track_id -> last known side (-1 or +1)
        self._track_sides: dict[int, int] = {}
        # track_id -> last crossing frame (cooldown)
        self._last_crossing: dict[int, int] = {}
        self._events: list[CrossingEvent] = []
        self._frame_count = 0

    def _side_of_point(self, px: float, py: float) -> int:
        """Which side of the line is point (px, py) on? Returns -1 or +1."""
        # Cross product of line vector and point vector
        dx = self.line.x2 - self.line.x1
        dy = self.line.y2 - self.line.y1
        cross = dx * (py - self.line.y1) - dy * (px - self.line.x1)
        return 1 if cross >= 0 else -1

    def update(self, tracks: list[tuple[TrackInfo, int]]) -> list[CrossingEvent]:
        """
        Check tracked persons for line crossings.
        tracks: list of (TrackInfo, frame_number)
        Returns new crossing events this frame.
        """
        self._frame_count += 1
        new_events: list[CrossingEvent] = []

        for track_info, _frame in tracks:
            tid = track_info.track_id
            if len(track_info.positions) < 2:
                # Need at least 2 positions to detect crossing
                cx, cy = track_info.last_center
                self._track_sides[tid] = self._side_of_point(cx, cy)
                continue

            cx, cy = track_info.last_center
            current_side = self._side_of_point(cx, cy)
            prev_side = self._track_sides.get(tid)

            if prev_side is not None and current_side != prev_side:
                # Check cooldown
                last_frame = self._last_crossing.get(tid, -self.cooldown_frames - 1)
                if self._frame_count - last_frame < self.cooldown_frames:
                    # Too soon — jitter protection
                    continue

                # Determine direction
                if (current_side == 1) != self.flip:
                    direction = CrossingDirection.IN
                    self.total_in += 1
                else:
                    direction = CrossingDirection.OUT
                    self.total_out += 1

                event = CrossingEvent(
                    track_id=tid,
                    direction=direction,
                    frame_number=self._frame_count,
                    position=(cx, cy),
                )
                self._events.append(event)
                new_events.append(event)
                self._last_crossing[tid] = self._frame_count

            self._track_sides[tid] = current_side

        return new_events

    @property
    def estimated_occupancy(self) -> int:
        """estimated = initial + entries - exits"""
        return max(0, self.initial_occupancy + self.total_in - self.total_out)

    def set_initial_occupancy(self, count: int):
        self.initial_occupancy = max(0, count)

    def get_events(self) -> list[CrossingEvent]:
        return list(self._events)

    def reset(self):
        self.total_in = 0
        self.total_out = 0
        self._track_sides.clear()
        self._last_crossing.clear()
        self._events.clear()
        self._frame_count = 0
