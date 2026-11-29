"""Register camera sources and manage their video workers."""
from __future__ import annotations

from dataclasses import dataclass, field
from threading import Lock
from typing import Any, TYPE_CHECKING

from fastapi import APIRouter, HTTPException
from pydantic import Field

from app.api.trains import list_trains
from app.config import (
    DEFAULT_CONFIDENCE,
    DEFAULT_MODEL,
    DOOR_APPROACH_SPEED_MIN,
    DOOR_NEAR_DISTANCE_PX,
)
from shared.schemas.data_contracts import CameraConfig, SourceType

if TYPE_CHECKING:
    from app.cv.video_pipeline import VideoPipeline

router = APIRouter(prefix="/api/cameras", tags=["cameras"])


class CameraRegistration(CameraConfig):
    source: str = Field(min_length=1)
    resolution_w: int = Field(default=640, gt=0)
    resolution_h: int = Field(default=480, gt=0)
    fps_target: int = Field(default=30, gt=0)


@dataclass
class Camera:
    config: CameraConfig
    pipeline: VideoPipeline | None = None
    lock: Lock = field(default_factory=Lock)

    def status(self) -> dict[str, Any]:
        with self.lock:
            pipeline = self.pipeline
        state = pipeline.get_state() if pipeline is not None else {"is_running": False}
        return {
            **self.config.model_dump(),
            **state,
            "source": self.config.source,
            "is_active": state["is_running"],
        }


_cameras: dict[str, Camera] = {}
_lock = Lock()


def _camera(camera_id: str) -> Camera:
    with _lock:
        camera = _cameras.get(camera_id)
    if camera is None:
        raise HTTPException(404, "Camera not found")
    return camera


def _registered_cameras() -> list[Camera]:
    with _lock:
        return list(_cameras.values())


def _build_pipeline(config: CameraConfig) -> VideoPipeline:
    from app.counting.line_counter import LineCounter, LineDef
    from app.cv.detector import PersonDetector
    from app.cv.video_pipeline import VideoPipeline
    from app.door.approach_detector import DoorApproachDetector, DoorZone
    from app.prediction.alighting import AlightingPredictor
    from app.tracking.tracker import MultiObjectTracker

    source = config.source
    if source == "webcam":
        source = "0"
    width, height = config.resolution_w, config.resolution_h
    line = LineDef(0, height / 2, width, height / 2)
    door = DoorZone([(width / 2, height / 4)])
    detector = None if source == "simulation" else PersonDetector(
        model_path=DEFAULT_MODEL, confidence=DEFAULT_CONFIDENCE
    )
    if detector is not None and detector.model is None:
        raise RuntimeError("Could not load the person detection model")
    pipeline = VideoPipeline(
        source, detector, MultiObjectTracker(), LineCounter(line),
        DoorApproachDetector(
            door,
            near_distance_px=DOOR_NEAR_DISTANCE_PX,
            approach_speed_min=DOOR_APPROACH_SPEED_MIN,
        ),
        AlightingPredictor(),
    )
    pipeline.resolution = (width, height)
    pipeline.fps_target = config.fps_target
    return pipeline


@router.post("", status_code=201)
def register_camera(config: CameraRegistration) -> CameraConfig:
    if (config.source == "simulation") != (config.source_type == SourceType.SIMULATION):
        raise HTTPException(422, "Simulation cameras require source 'simulation' and source type SIMULATION")
    registered = config.model_copy(update={"is_active": False})
    with _lock:
        if config.camera_id in _cameras:
            raise HTTPException(409, "Camera already registered")
        _cameras[config.camera_id] = Camera(registered)
    return registered


@router.get("")
def list_cameras() -> list[CameraConfig]:
    return [
        camera.config.model_copy(update={"is_active": camera.status()["is_running"]})
        for camera in _registered_cameras()
    ]


@router.post("/{camera_id}/start")
def start_camera(camera_id: str) -> dict[str, Any]:
    camera = _camera(camera_id)
    with camera.lock:
        try:
            if camera.pipeline is None:
                camera.pipeline = _build_pipeline(camera.config)
            camera.pipeline.start()
        except (ImportError, RuntimeError, OSError, ValueError) as exc:
            raise HTTPException(503, str(exc)) from exc
    return camera.status()


@router.post("/{camera_id}/stop")
def stop_camera(camera_id: str) -> dict[str, Any]:
    camera = _camera(camera_id)
    with camera.lock:
        if camera.pipeline is not None:
            camera.pipeline.stop()
    return camera.status()


@router.get("/{camera_id}/status")
def camera_status(camera_id: str) -> dict[str, Any]:
    return _camera(camera_id).status()


def camera_updates() -> list[dict[str, Any]]:
    assignments: dict[str, list[dict[str, Any]]] = {}
    for train in list_trains():
        for carriage in train.carriages:
            for camera_id in set(carriage.camera_ids):
                assignments.setdefault(camera_id, []).append({
                    "train_id": train.train_id,
                    "carriage_id": carriage.carriage_id,
                    "capacity": carriage.capacity,
                })

    updates = []
    for camera in _registered_cameras():
        status = camera.status()
        if status.get("last_frame_timestamp") is None:
            continue
        for assignment in assignments.get(camera.config.camera_id, [{}]):
            updates.append({**status, **assignment})
    return updates
