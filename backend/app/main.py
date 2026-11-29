"""SMART METRO AI — FastAPI entry point."""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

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


# API routes will be added as modules are built
# from app.api import trains, cameras, occupancy, movement, simulation, ws
