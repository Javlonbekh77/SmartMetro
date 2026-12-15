"""SMART METRO AI — FastAPI entry point."""
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

app = FastAPI(
    title="SMART METRO AI",
    version="0.1.0",
    description="AI-powered metro passenger monitoring — hackathon MVP",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
async def health():
    return {"status": "ok", "version": "0.1.0"}


from app.api.trains import router as trains_router
from app.api.cameras import router as cameras_router
from app.api.simulation import router as simulation_router
from app.api.ws import router as ws_router
from app.api.video_stream import router as video_router

app.include_router(trains_router)
app.include_router(cameras_router)
app.include_router(simulation_router)
app.include_router(ws_router)
app.include_router(video_router)


frontend_dist = Path(__file__).resolve().parents[2] / "frontend" / "dist"
frontend_index = frontend_dist / "index.html"
if frontend_index.is_file():
    @app.get("/camera", include_in_schema=False)
    @app.get("/map", include_in_schema=False)
    @app.get("/display", include_in_schema=False)
    def frontend_page():
        return FileResponse(frontend_index)

    app.mount("/", StaticFiles(directory=frontend_dist, html=True), name="frontend")
