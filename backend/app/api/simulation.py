"""Apply manual demo events to one active train session."""
from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime, timezone
from threading import Lock
from typing import Any

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from app.api.trains import get_train
from app.config import CROWD_LOW_THRESHOLD, CROWD_MODERATE_THRESHOLD
from app.prediction.alighting import AlightingPredictor
from shared.schemas.data_contracts import CrowdLevel, SourceType

router = APIRouter(prefix="/api/simulation", tags=["simulation"])


class SimulationStart(BaseModel):
    train_id: str
    initial_occupancy: int = Field(default=0, ge=0)


class SimulationEvent(BaseModel):
    carriage_id: str | None = None
    count: int = Field(default=1, gt=0)


@dataclass
class CarriageState:
    capacity: int
    initial_occupancy: int
    total_entries: int = 0
    total_exits: int = 0
    approach_count: int = 0
    approaching: int = 0

    @property
    def occupancy(self) -> int:
        return self.initial_occupancy + self.total_entries - self.total_exits


@dataclass
class SimulationSession:
    train_id: str
    carriages: dict[str, CarriageState]
    timestamp: datetime


_session: SimulationSession | None = None
_lock = Lock()
_predictor = AlightingPredictor()


def _snapshot() -> dict[str, Any]:
    if _session is None:
        return {"is_running": False, "train_id": None, "carriages": {}}
    carriages = {}
    for carriage_id, carriage in _session.carriages.items():
        occupancy = carriage.occupancy
        ratio = occupancy / carriage.capacity if carriage.capacity > 0 else 0
        crowd_level = CrowdLevel.HIGH
        if ratio < CROWD_LOW_THRESHOLD:
            crowd_level = CrowdLevel.LOW
        elif ratio < CROWD_MODERATE_THRESHOLD:
            crowd_level = CrowdLevel.MODERATE
        prediction = _predictor.predict(
            carriage.approach_count, 0, carriage.approaching, occupancy
        )
        prediction.timestamp = _session.timestamp
        carriages[carriage_id] = {
            "train_id": _session.train_id,
            "carriage_id": carriage_id,
            "source_type": SourceType.SIMULATION,
            "timestamp": _session.timestamp,
            "occupancy": {
                "visible_person_count": occupancy,
                "total_entries": carriage.total_entries,
                "total_exits": carriage.total_exits,
                "estimated_occupancy": occupancy,
                "capacity": carriage.capacity,
                "available_capacity": max(0, carriage.capacity - occupancy),
                "crowd_level": crowd_level,
                "data_quality": "simulated",
            },
            "movement": {
                "tracked_persons": [],
                "approach_count": carriage.approach_count,
                "moving_toward_count": carriage.approaching,
                "near_door_count": 0,
                "moving_away_count": 0,
                "unknown_count": 0,
            },
            "prediction": vars(prediction),
        }
    return {
        "is_running": True,
        "train_id": _session.train_id,
        "timestamp": _session.timestamp,
        "carriages": carriages,
    }


@router.post("/start")
def start_simulation(request: SimulationStart) -> dict[str, Any]:
    global _session
    train = get_train(request.train_id)
    with _lock:
        if _session is not None:
            if _session.train_id != train.train_id:
                raise HTTPException(409, "Another train simulation is already running")
            return _snapshot()
        if not train.carriages:
            raise HTTPException(409, "Train must have at least one configured carriage")
        _session = SimulationSession(
            train.train_id,
            {
                carriage.carriage_id: CarriageState(carriage.capacity, request.initial_occupancy)
                for carriage in train.carriages
            },
            datetime.now(timezone.utc),
        )
        return _snapshot()


def _event_carriage(event: SimulationEvent) -> tuple[SimulationSession, CarriageState]:
    session = _session
    if session is None:
        raise HTTPException(409, "Simulation is not running")
    carriage_id = event.carriage_id
    if carriage_id is None:
        if len(session.carriages) != 1:
            raise HTTPException(422, "Select a carriage for this event")
        carriage_id = next(iter(session.carriages))
    carriage = session.carriages.get(carriage_id)
    if carriage is None:
        raise HTTPException(404, "Carriage not found in this simulation")
    return session, carriage


@router.post("/entry")
def simulate_entry(event: SimulationEvent) -> dict[str, Any]:
    with _lock:
        session, carriage = _event_carriage(event)
        carriage.total_entries += event.count
        session.timestamp = datetime.now(timezone.utc)
        return _snapshot()


@router.post("/exit")
def simulate_exit(event: SimulationEvent) -> dict[str, Any]:
    with _lock:
        session, carriage = _event_carriage(event)
        if event.count > carriage.occupancy:
            raise HTTPException(409, "Exit count exceeds current occupancy")
        carriage.total_exits += event.count
        carriage.approaching = max(0, carriage.approaching - event.count)
        session.timestamp = datetime.now(timezone.utc)
        return _snapshot()


@router.post("/approach")
def simulate_approach(event: SimulationEvent) -> dict[str, Any]:
    with _lock:
        session, carriage = _event_carriage(event)
        if carriage.approaching + event.count > carriage.occupancy:
            raise HTTPException(409, "Approaching passenger count exceeds current occupancy")
        carriage.approach_count += event.count
        carriage.approaching += event.count
        session.timestamp = datetime.now(timezone.utc)
        return _snapshot()


@router.post("/stop")
def stop_simulation() -> dict[str, Any]:
    global _session
    with _lock:
        _session = None
        return _snapshot()


@router.get("/status")
def simulation_status() -> dict[str, Any]:
    with _lock:
        return _snapshot()
