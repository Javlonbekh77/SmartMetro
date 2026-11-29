"""
SMART METRO AI — Shared Data Contracts
Used by both backend (Pydantic) and frontend (TypeScript types generated from these).
"""
from __future__ import annotations

from datetime import datetime
from enum import Enum
from typing import Optional

from pydantic import BaseModel, Field


# --- Enums ---

class SourceType(str, Enum):
    LIVE_VIDEO = "LIVE_VIDEO"
    RECORDED_VIDEO = "RECORDED_VIDEO"
    SIMULATION = "SIMULATION"
    MANUAL = "MANUAL"


class CrowdLevel(str, Enum):
    LOW = "LOW"
    MODERATE = "MODERATE"
    HIGH = "HIGH"
    UNKNOWN = "UNKNOWN"


class MovementState(str, Enum):
    STATIONARY = "STATIONARY"
    MOVING_TOWARD_DOOR = "MOVING_TOWARD_DOOR"
    NEAR_DOOR = "NEAR_DOOR"
    MOVING_AWAY = "MOVING_AWAY"
    UNKNOWN = "UNKNOWN"


class PredictionStatus(str, Enum):
    UNAVAILABLE = "UNAVAILABLE"
    EXPERIMENTAL = "EXPERIMENTAL"
    VALIDATED = "VALIDATED"


class ConnectionHealth(str, Enum):
    CONNECTED = "CONNECTED"
    DEGRADED = "DEGRADED"
    DISCONNECTED = "DISCONNECTED"


# --- Core Models ---

class CameraConfig(BaseModel):
    camera_id: str
    source: str  # "webcam", file path, or RTSP URL
    source_type: SourceType
    resolution_w: int = 640
    resolution_h: int = 480
    fps_target: int = 30
    is_active: bool = False


class CarriageConfig(BaseModel):
    carriage_id: str
    carriage_number: int
    capacity: int = 180  # configurable example, NOT official
    camera_ids: list[str] = Field(default_factory=list)


class TrainConfig(BaseModel):
    train_id: str
    name: str = ""
    destination: str = ""
    current_station: str = ""
    next_station: str = ""
    carriages: list[CarriageConfig] = Field(default_factory=list)


# --- Snapshots ---

class OccupancySnapshot(BaseModel):
    train_id: str
    carriage_id: str
    timestamp: datetime
    source_type: SourceType
    visible_person_count: int
    total_entries: int
    total_exits: int
    estimated_occupancy: int
    occupancy_confidence: float = Field(ge=0.0, le=1.0, default=0.0)
    capacity: int
    available_capacity: int
    crowd_level: CrowdLevel = CrowdLevel.UNKNOWN
    stale: bool = False
    data_quality: str = "unknown"


class TrackedPerson(BaseModel):
    track_id: int
    x: float
    y: float
    w: float
    h: float
    movement_state: MovementState = MovementState.UNKNOWN
    distance_to_door: Optional[float] = None
    speed: float = 0.0
    direction_degrees: Optional[float] = None


class MovementSnapshot(BaseModel):
    train_id: str
    carriage_id: str
    timestamp: datetime
    tracked_persons: list[TrackedPerson] = Field(default_factory=list)
    approach_count: int = 0
    near_door_count: int = 0
    moving_away_count: int = 0
    unknown_count: int = 0


class AlightingPrediction(BaseModel):
    train_id: str
    carriage_id: str
    timestamp: datetime
    approach_count: int = 0
    experimental_estimated_alighting: int = 0
    prediction_method: str = "rule_based_v1"
    prediction_status: PredictionStatus = PredictionStatus.UNAVAILABLE
    supporting_observations: str = ""
    confidence_status: str = "low"


class SystemEvent(BaseModel):
    event_id: str
    timestamp: datetime
    event_type: str  # "entry", "exit", "approach", "prediction", "error"
    train_id: Optional[str] = None
    carriage_id: Optional[str] = None
    camera_id: Optional[str] = None
    data: dict = Field(default_factory=dict)
    message: str = ""


class ConnectionStatus(BaseModel):
    camera_id: str
    health: ConnectionHealth = ConnectionHealth.DISCONNECTED
    last_frame_timestamp: Optional[datetime] = None
    fps_actual: float = 0.0
    inference_latency_ms: float = 0.0
    active_tracks: int = 0


# --- WebSocket Messages ---

class WSMessage(BaseModel):
    type: str  # "occupancy_update", "movement_update", "prediction_update", "system_event"
    payload: dict = Field(default_factory=dict)


# --- Station Display ---

class CarriageDisplay(BaseModel):
    carriage_number: int
    estimated_occupancy: int
    capacity: int
    available_capacity: int
    occupancy_pct: float
    crowd_level: CrowdLevel
    predicted_exits: Optional[int] = None
    prediction_status: PredictionStatus = PredictionStatus.UNAVAILABLE
    stale: bool = False


class StationDisplayData(BaseModel):
    train_id: str
    train_name: str
    destination: str
    next_station: str
    carriages: list[CarriageDisplay]
    source_type: SourceType
    connection_health: ConnectionHealth
    last_update: datetime
    is_demo: bool = False
