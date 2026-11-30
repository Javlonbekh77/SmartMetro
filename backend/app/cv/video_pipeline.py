"""Run the passenger monitoring stages for one video source."""
from __future__ import annotations

from copy import deepcopy
from dataclasses import asdict
from datetime import datetime, timezone
import logging
import math
import random
from threading import Event, Lock, Thread
from time import perf_counter
from typing import Any

import cv2
import numpy as np

from app.config import DEFAULT_FPS_TARGET, DEFAULT_RESOLUTION
from app.counting.line_counter import LineCounter
from app.cv.detector import Detection, PersonDetector
from app.door.approach_detector import DoorApproachDetector, MovementState
from app.prediction.alighting import AlightingPredictor
from app.tracking.tracker import MultiObjectTracker

logger = logging.getLogger(__name__)


class VideoPipeline:
    def __init__(
        self,
        source: str,
        detector: PersonDetector | None,
        tracker: MultiObjectTracker,
        line_counter: LineCounter,
        door_detector: DoorApproachDetector,
        predictor: AlightingPredictor,
    ) -> None:
        self.source = source
        self.detector = detector
        self.tracker = tracker
        self.line_counter = line_counter
        self.door_detector = door_detector
        self.predictor = predictor
        self.resolution = DEFAULT_RESOLUTION
        self.fps_target = DEFAULT_FPS_TARGET
        self._lock = Lock()
        self._lifecycle = Lock()
        self._stop = Event()
        self._thread: Thread | None = None
        self._running = False
        self._previous_frame: float | None = None
        self._frame_number = 0
        self._people: list[tuple[float, float, float]] = []
        self._state = self._initial_state()

    def _initial_state(self) -> dict[str, Any]:
        return {
            "source": self.source,
            "last_frame_timestamp": None,
            "frame_number": 0,
            "fps_actual": 0.0,
            "frame_latency_ms": 0.0,
            "inference_latency_ms": 0.0,
            "active_tracks": 0,
            "error": None,
            "occupancy": {
                "visible_person_count": 0,
                "total_entries": 0,
                "total_exits": 0,
                "estimated_occupancy": self.line_counter.initial_occupancy,
            },
            "movement": {
                "tracked_persons": [],
                "approach_count": 0,
                "near_door_count": 0,
                "moving_away_count": 0,
                "unknown_count": 0,
            },
            "prediction": asdict(self.predictor.predict(0, 0, 0, 0)),
            "crossings": [],
        }

    @property
    def is_running(self) -> bool:
        with self._lock:
            return self._running

    def start(self) -> None:
        with self._lifecycle, self._lock:
            if self._running:
                return
            self._state = self._initial_state()
            self.tracker.reset()
            self.line_counter.reset()
            self.door_detector.reset()
            self._frame_number = 0
            self._previous_frame = None
            self._people.clear()
            self._stop.clear()

            capture: cv2.VideoCapture | None = None
            try:
                if self.source != "simulation":
                    if self.detector is None:
                        raise RuntimeError("A detector is required for video sources")
                    source = int(self.source) if self.source.isdecimal() else self.source
                    capture = cv2.VideoCapture(source)
                    if not capture.isOpened():
                        raise RuntimeError("Could not open video source")
                self._thread = Thread(target=self._run, args=(capture,), daemon=True)
                self._thread.start()
                self._running = True
            except Exception as exc:
                if capture is not None:
                    capture.release()
                self._thread = None
                self._state["error"] = str(exc)
                raise

    def stop(self) -> None:
        with self._lifecycle:
            self._stop.set()
            if self._thread is not None:
                self._thread.join()
                self._thread = None

    def _run(self, capture: cv2.VideoCapture | None) -> None:
        try:
            width, height = self.resolution
            frame = None
            if capture is None:
                frame = np.zeros((height, width, 3), dtype=np.uint8)
            interval = 1 / self.fps_target
            while not self._stop.is_set():
                started = perf_counter()
                if capture is not None:
                    ok, frame = capture.read()
                    if not ok:
                        # Loop video files (not webcams)
                        if isinstance(self.source, str) and not self.source.isdecimal():
                            capture.set(cv2.CAP_PROP_POS_FRAMES, 0)
                            ok, frame = capture.read()
                        if not ok:
                            break
                    if frame.shape[:2] != (height, width):
                        frame = cv2.resize(frame, (width, height))
                if self._stop.is_set():
                    break
                self.process_frame(frame)
                self._stop.wait(max(0.0, interval - (perf_counter() - started)))
        except Exception as exc:
            logger.exception("Video pipeline failed")
            with self._lock:
                self._state["error"] = str(exc)
        finally:
            try:
                if capture is not None:
                    capture.release()
            finally:
                with self._lock:
                    self._running = False

    def _simulation_detections(self, frame: np.ndarray) -> list[Detection]:
        height, width = frame.shape[:2]
        if not self._people:
            self._people = [
                (width * (index + random.uniform(0.35, 0.65)) / 5,
                 random.uniform(0.2, 0.8) * height,
                 random.choice((-1, 1)) * random.uniform(2, 4))
                for index in range(5)
            ]
        detections = []
        for index, (x, y, speed) in enumerate(self._people):
            y += speed
            if y < 0.15 * height or y > 0.85 * height:
                speed *= -1
            self._people[index] = (x, y, speed)
            half_w, half_h = width * 0.035, height * 0.09
            detections.append(
                Detection((x - half_w, y - half_h, x + half_w, y + half_h),
                          random.uniform(0.8, 0.99), 0, (x, y))
            )
        return detections

    def process_frame(self, frame: np.ndarray) -> dict[str, Any]:
        with self._lock:
            started = perf_counter()
            self._frame_number += 1
            if self.source == "simulation":
                detections, inference_ms = self._simulation_detections(frame), 0.0
            else:
                if self.detector is None:
                    raise RuntimeError("A detector is required for video sources")
                detections, inference_ms = self.detector.detect(frame)
            tracked = self.tracker.update(detections)
            active = {track_id: self.tracker.tracks[track_id] for _, track_id in tracked}
            crossings = self.line_counter.update(
                [(track, self._frame_number) for track in active.values()]
            )
            movements = {item.track_id: item for item in self.door_detector.analyze(active)}
            counts = dict.fromkeys(MovementState, 0)
            persons = []
            for track_id, track in active.items():
                movement = movements.get(track_id)
                state = movement.state if movement else MovementState.UNKNOWN
                counts[state] += 1
                x1, y1, x2, y2 = track.last_bbox
                distance = movement.distance_to_door if movement else math.inf
                persons.append({
                    "track_id": track_id,
                    "x": x1, "y": y1, "w": x2 - x1, "h": y2 - y1,
                    "movement_state": state.value,
                    "distance_to_door": distance if math.isfinite(distance) else None,
                    "speed": movement.speed if movement else 0.0,
                    "direction_degrees": movement.direction_degrees if movement else None,
                })

            approach_count = self.door_detector.unique_approach_count
            near_count = counts[MovementState.NEAR_DOOR]
            prediction = self.predictor.predict(
                approach_count, near_count, counts[MovementState.MOVING_TOWARD_DOOR],
                len(active),
            )
            fps = 0.0
            if self._previous_frame is not None and started > self._previous_frame:
                fps = 1 / (started - self._previous_frame)
            self._previous_frame = started
            self._state.update(
                last_frame_timestamp=datetime.now(timezone.utc),
                frame_number=self._frame_number,
                fps_actual=fps,
                frame_latency_ms=(perf_counter() - started) * 1000,
                inference_latency_ms=inference_ms,
                active_tracks=len(active),
                occupancy={
                    "visible_person_count": len(detections),
                    "total_entries": self.line_counter.total_in,
                    "total_exits": self.line_counter.total_out,
                    "estimated_occupancy": self.line_counter.estimated_occupancy,
                },
                movement={
                    "tracked_persons": persons,
                    "approach_count": approach_count,
                    "near_door_count": near_count,
                    "moving_away_count": counts[MovementState.MOVING_AWAY],
                    "unknown_count": counts[MovementState.UNKNOWN],
                },
                prediction=asdict(prediction),
                crossings=[
                    {**asdict(event), "position": tuple(map(float, event.position))}
                    for event in crossings
                ],
            )
            return self._snapshot()

    def _snapshot(self) -> dict[str, Any]:
        return {**deepcopy(self._state), "is_running": self._running}

    def get_state(self) -> dict[str, Any]:
        with self._lock:
            return self._snapshot()
