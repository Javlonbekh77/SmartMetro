"""In-memory train and carriage configuration."""
from __future__ import annotations

import sys
from threading import Lock

from fastapi import APIRouter, HTTPException

from app.config import PROJECT_ROOT

if str(PROJECT_ROOT) not in sys.path:
    sys.path.append(str(PROJECT_ROOT))

from shared.schemas.data_contracts import CarriageConfig, TrainConfig

router = APIRouter(prefix="/api/trains", tags=["trains"])
_trains: dict[str, TrainConfig] = {}
_lock = Lock()


def _require_train(train_id: str) -> TrainConfig:
    train = _trains.get(train_id)
    if train is None:
        raise HTTPException(404, "Train not found")
    return train


def _validate_carriages(train: TrainConfig) -> None:
    ids = {carriage.carriage_id for carriage in train.carriages}
    if len(ids) != len(train.carriages):
        raise HTTPException(409, "Duplicate carriage ID")


@router.post("", status_code=201)
def create_train(train: TrainConfig) -> TrainConfig:
    _validate_carriages(train)
    with _lock:
        if train.train_id in _trains:
            raise HTTPException(409, "Train already exists")
        _trains[train.train_id] = train
        return train


@router.get("")
def list_trains() -> list[TrainConfig]:
    with _lock:
        return list(_trains.values())


@router.get("/{train_id}")
def get_train(train_id: str) -> TrainConfig:
    with _lock:
        return _require_train(train_id)


@router.put("/{train_id}")
def update_train(train_id: str, train: TrainConfig) -> TrainConfig:
    if train_id != train.train_id:
        raise HTTPException(422, "Body train ID must match the path")
    _validate_carriages(train)
    with _lock:
        _require_train(train_id)
        _trains[train_id] = train
        return train


@router.post("/{train_id}/carriages", status_code=201)
def add_carriage(train_id: str, carriage: CarriageConfig) -> CarriageConfig:
    with _lock:
        train = _require_train(train_id)
        if any(item.carriage_id == carriage.carriage_id for item in train.carriages):
            raise HTTPException(409, "Carriage already exists on this train")
        _trains[train_id] = train.model_copy(
            update={"carriages": [*train.carriages, carriage]}
        )
        return carriage
