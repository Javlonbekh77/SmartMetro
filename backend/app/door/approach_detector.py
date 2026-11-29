"""
Door approach detection module.
Monitors tracked persons' movement relative to a configured door zone.
Classifies movement states: STATIONARY, MOVING_TOWARD_DOOR, NEAR_DOOR, MOVING_AWAY, UNKNOWN.
"""
from __future__ import annotations

import math
from collections import deque
from dataclasses import dataclass, field
from enum import Enum

from app.tracking.tracker import TrackInfo


class MovementState(str, Enum):
    STATIONARY = "STATIONARY"
    MOVING_TOWARD_DOOR = "MOVING_TOWARD_DOOR"
    NEAR_DOOR = "NEAR_DOOR"
    MOVING_AWAY = "MOVING_AWAY"
    UNKNOWN = "UNKNOWN"


@dataclass
class DoorZone:
    """Door zone defined by polygon points [(x,y), ...]."""
    points: list[tuple[float, float]]

    @property
    def center(self) -> tuple[float, float]:
        if not self.points:
            return (0, 0)
        cx = sum(p[0] for p in self.points) / len(self.points)
        cy = sum(p[1] for p in self.points) / len(self.points)
        return (cx, cy)


@dataclass
class PersonMovement:
    """Movement analysis for a single tracked person."""
    track_id: int
    state: MovementState = MovementState.UNKNOWN
    distance_to_door: float = float("inf")
    speed: float = 0.0
    direction_degrees: float | None = None
    distance_decreasing: bool = False
    frames_moving_toward: int = 0
    frames_near_door: int = 0


class DoorApproachDetector:
    """
    Analyzes tracked person movements relative to the door zone.
    """

    def __init__(
        self,
        door_zone: DoorZone | None = None,
        near_distance_px: float = 80,
        approach_speed_min: float = 1.5,
        stationary_speed_max: float = 0.5,
        approach_persistence_frames: int = 5,
    ):
        self.door_zone = door_zone
        self.near_distance_px = near_distance_px
        self.approach_speed_min = approach_speed_min
        self.stationary_speed_max = stationary_speed_max
        self.approach_persistence_frames = approach_persistence_frames

        # track_id -> recent distances to door
        self._distance_history: dict[int, deque[float]] = {}
        # track_id -> PersonMovement
        self._movements: dict[int, PersonMovement] = {}
        # Set of track_ids that have been counted as "approaching" (unique count)
        self._counted_approaching: set[int] = set()

    def set_door_zone(self, door_zone: DoorZone):
        self.door_zone = door_zone

    def _distance_to_door(self, cx: float, cy: float) -> float:
        if self.door_zone is None:
            return float("inf")
        dx = cx - self.door_zone.center[0]
        dy = cy - self.door_zone.center[1]
        return math.sqrt(dx * dx + dy * dy)

    def _compute_speed(self, positions: deque) -> float:
        if len(positions) < 2:
            return 0.0
        p1 = positions[-2]
        p2 = positions[-1]
        dx = p2[0] - p1[0]
        dy = p2[1] - p1[1]
        return math.sqrt(dx * dx + dy * dy)

    def _compute_direction(self, positions: deque) -> float | None:
        if len(positions) < 2:
            return None
        p1 = positions[-2]
        p2 = positions[-1]
        dx = p2[0] - p1[0]
        dy = p2[1] - p1[1]
        if abs(dx) < 0.01 and abs(dy) < 0.01:
            return None
        return math.degrees(math.atan2(dy, dx))

    def _is_distance_decreasing(self, track_id: int) -> bool:
        hist = self._distance_history.get(track_id)
        if hist is None or len(hist) < 3:
            return False
        # Check if last 3 distances are generally decreasing
        recent = list(hist)[-3:]
        return recent[-1] < recent[0]

    def analyze(self, tracks: dict[int, TrackInfo]) -> list[PersonMovement]:
        """
        Analyze all active tracks and classify their movement states.
        Returns list of PersonMovement for active tracks.
        """
        if self.door_zone is None:
            return []

        results: list[PersonMovement] = []

        for tid, track in tracks.items():
            if not track.is_active:
                continue

            cx, cy = track.last_center
            dist = self._distance_to_door(cx, cy)
            speed = self._compute_speed(track.positions)
            direction = self._compute_direction(track.positions)

            # Update distance history
            if tid not in self._distance_history:
                self._distance_history[tid] = deque(maxlen=30)
            self._distance_history[tid].append(dist)

            dist_decreasing = self._is_distance_decreasing(tid)

            # Get or create movement record
            if tid not in self._movements:
                self._movements[tid] = PersonMovement(track_id=tid)
            mv = self._movements[tid]
            mv.distance_to_door = dist
            mv.speed = speed
            mv.direction_degrees = direction
            mv.distance_decreasing = dist_decreasing

            # Classify state
            if dist < self.near_distance_px:
                mv.state = MovementState.NEAR_DOOR
                mv.frames_near_door += 1
                # Count as approaching if not already counted
                if tid not in self._counted_approaching:
                    self._counted_approaching.add(tid)
            elif speed < self.stationary_speed_max:
                mv.state = MovementState.STATIONARY
                mv.frames_moving_toward = 0
            elif dist_decreasing and speed >= self.approach_speed_min:
                mv.frames_moving_toward += 1
                if mv.frames_moving_toward >= self.approach_persistence_frames:
                    mv.state = MovementState.MOVING_TOWARD_DOOR
                    if tid not in self._counted_approaching:
                        self._counted_approaching.add(tid)
                else:
                    mv.state = MovementState.UNKNOWN
            elif not dist_decreasing and speed >= self.approach_speed_min:
                mv.state = MovementState.MOVING_AWAY
                mv.frames_moving_toward = 0
            else:
                mv.state = MovementState.UNKNOWN
                mv.frames_moving_toward = 0

            results.append(mv)

        return results

    @property
    def unique_approach_count(self) -> int:
        """Number of UNIQUE persons who approached or reached the door."""
        return len(self._counted_approaching)

    def get_state_counts(self) -> dict[str, int]:
        """Current count per movement state."""
        counts: dict[str, int] = {s.value: 0 for s in MovementState}
        for mv in self._movements.values():
            if mv.track_id in {t for t, info in self._movements.items()}:
                counts[mv.state.value] += 1
        return counts

    def reset(self):
        self._distance_history.clear()
        self._movements.clear()
        self._counted_approaching.clear()
