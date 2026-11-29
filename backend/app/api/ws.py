"""Publish monitoring updates to connected WebSocket clients."""
from __future__ import annotations

import asyncio
import logging
from typing import Any

from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from fastapi.encoders import jsonable_encoder

from app.api.cameras import camera_updates
from app.api.simulation import simulation_status
from app.config import WS_BROADCAST_INTERVAL

router = APIRouter()
logger = logging.getLogger(__name__)


def _updates() -> list[dict[str, Any]]:
    simulation = simulation_status()
    sources = [*camera_updates(), *simulation["carriages"].values()]
    messages = []
    for source in sources:
        context = {
            key: source[key]
            for key in ("camera_id", "train_id", "carriage_id", "source_type", "capacity")
            if key in source
        }
        context["timestamp"] = source.get("timestamp", source.get("last_frame_timestamp"))
        if "is_running" in source:
            context["stale"] = not source["is_running"]
        for name in ("occupancy", "movement", "prediction"):
            messages.append({
                "type": f"{name}_update",
                "payload": {**context, **source[name]},
            })
    return messages


class ConnectionManager:
    def __init__(self) -> None:
        self._connections: set[WebSocket] = set()
        self._publisher: asyncio.Task[None] | None = None

    async def connect(self, socket: WebSocket) -> None:
        await socket.accept()
        self._connections.add(socket)
        if self._publisher is None or self._publisher.done():
            self._publisher = asyncio.create_task(self._publish())

    def disconnect(self, socket: WebSocket) -> None:
        self._connections.discard(socket)
        if not self._connections and self._publisher is not None:
            publisher, self._publisher = self._publisher, None
            if publisher is not asyncio.current_task():
                publisher.cancel()

    async def broadcast(self, message: dict[str, Any]) -> None:
        encoded = jsonable_encoder(message)
        await asyncio.gather(
            *(self._send(socket, encoded) for socket in tuple(self._connections))
        )

    async def _send(self, socket: WebSocket, message: dict[str, Any]) -> None:
        try:
            await asyncio.wait_for(socket.send_json(message), timeout=WS_BROADCAST_INTERVAL)
        except (TimeoutError, OSError, RuntimeError, WebSocketDisconnect):
            # The endpoint's receive loop also removes closed connections.
            self._connections.discard(socket)

    async def _publish(self) -> None:
        loop = asyncio.get_running_loop()
        while self._connections:
            started = loop.time()
            try:
                for message in await asyncio.to_thread(_updates):
                    await self.broadcast(message)
            except Exception:
                logger.exception("Could not publish monitoring updates")
            await asyncio.sleep(max(0, WS_BROADCAST_INTERVAL - (loop.time() - started)))


manager = ConnectionManager()


@router.websocket("/ws")
async def websocket_updates(socket: WebSocket) -> None:
    await manager.connect(socket)
    try:
        while True:
            message = await socket.receive()
            if message["type"] == "websocket.disconnect":
                break
    finally:
        manager.disconnect(socket)
